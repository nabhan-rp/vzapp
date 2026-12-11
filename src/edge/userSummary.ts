import type { D1Database, EdgeEnv } from './types';
import {
  buildUserIdentityCandidates,
  extractIdentityHeaders,
  verifyInternalRpcSecret,
} from './vzAuth';

export interface SummaryHighlight {
  labelId: string;
  labelEn: string;
  value: string;
}

export interface InternalUserSummaryResponse {
  ok: true;
  serviceId: 'app' | 'play';
  hasActivity: boolean;
  summaryId: string;
  summaryEn: string;
  highlights: SummaryHighlight[];
  lastActivityAt: string | null;
}

const FORBIDDEN_WRITE_SQL_PATTERN =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|TRUNCATE|PRAGMA|ATTACH|DETACH|VACUUM|REINDEX)\b/i;

/**
 * Strictly guards internal user-summary queries so ONLY parameterized,
 * user-scoped SELECT statements can ever execute (zero mutations).
 */
export function assertReadOnlyUserSelectSql(sql: string): { safe: boolean; reason?: string } {
  const trimmed = sql.trim();
  if (!trimmed) return { safe: false, reason: 'EMPTY_SQL' };
  if (trimmed.includes(';')) return { safe: false, reason: 'MULTI_STATEMENT_BLOCKED' };
  if (!/^SELECT\s+/i.test(trimmed)) return { safe: false, reason: 'ONLY_SELECT_ALLOWED' };
  if (FORBIDDEN_WRITE_SQL_PATTERN.test(trimmed)) {
    return { safe: false, reason: 'WRITE_KEYWORD_BLOCKED' };
  }
  if (!/\bWHERE\b/i.test(trimmed)) {
    return { safe: false, reason: 'USER_WHERE_SCOPE_REQUIRED' };
  }
  if (!trimmed.includes('?')) {
    return { safe: false, reason: 'PARAMETERIZED_BINDING_REQUIRED' };
  }
  return { safe: true };
}

async function safeReadOnlyFirst<T>(
  db: D1Database,
  sql: string,
  params: unknown[]
): Promise<T | null> {
  const guard = assertReadOnlyUserSelectSql(sql);
  if (!guard.safe) {
    throw new Error(`READ_ONLY_GUARD_BLOCKED:${guard.reason}`);
  }
  try {
    return await db.prepare(sql).bind(...params).first<T>();
  } catch {
    return null;
  }
}

function toIsoOrNull(values: Array<string | null | undefined>): string | null {
  let latestMs = -1;
  let latestIso: string | null = null;
  for (const raw of values) {
    if (!raw) continue;
    const ms = Date.parse(raw);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      latestIso = new Date(ms).toISOString();
    }
  }
  return latestIso;
}

function resolveServiceId(rawServiceId: string | null, rawDomain: string | null): 'app' | 'play' {
  const normalizedId = (rawServiceId || '').trim().toLowerCase();
  if (normalizedId === 'play') return 'play';
  if (normalizedId === 'app') return 'app';

  const domain = (rawDomain || '').trim().toLowerCase();
  if (domain === 'play.vz.gay' || domain.endsWith('.play.vz.gay')) {
    return 'play';
  }
  return 'app';
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

/**
 * Shared handler for `GET /internal/v1/user-summary?serviceId=<app|play>&domain=<domain>`.
 * Runs identically under both Cloudflare Worker (`src/worker.ts`) and
 * Cloudflare Pages Functions (`functions/internal/v1/user-summary.ts`).
 */
export async function handleInternalUserSummary(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  if (request.method !== 'GET') {
    return jsonResponse({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  }

  if (!verifyInternalRpcSecret(request, env)) {
    return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401);
  }

  const url = new URL(request.url);
  const serviceId = resolveServiceId(
    url.searchParams.get('serviceId'),
    url.searchParams.get('domain')
  );

  const identity = extractIdentityHeaders(request);
  const { subs, emails } = buildUserIdentityCandidates(identity);

  if (subs.length === 0 && emails.length === 0) {
    return jsonResponse({ ok: false, error: 'MISSING_USER_IDENTITY' }, 400);
  }

  const sub0 = subs[0] || '__vz_none_sub__';
  const sub1 = subs[1] || sub0;
  const email0 = emails[0] || '__vz_none_email__';
  const email1 = emails[1] || email0;
  const dualIdentityParams = [sub0, sub1, sub0, sub1, email0, email1, email0, email1];

  const identityWhereClause =
    '(user_sub IN (?, ?) OR legacy_auth0_sub IN (?, ?) OR LOWER(user_email) IN (?, ?) OR LOWER(vz_mail) IN (?, ?))';

  if (serviceId === 'play') {
    let savedPlayCount = 0;
    let achievementCount = 0;
    let reviewCount = 0;
    let lastSavedAt: string | null = null;
    let lastAchievementAt: string | null = null;
    let lastReviewAt: string | null = null;

    if (env.DB) {
      const [savedRow, achievementRow, reviewRow] = await Promise.all([
        safeReadOnlyFirst<{ total: number; last_at: string | null }>(
          env.DB,
          `SELECT COUNT(DISTINCT item_id) AS total, MAX(updated_at) AS last_at FROM user_saved_items WHERE hub_scope = ? AND ${identityWhereClause}`,
          ['play', ...dualIdentityParams]
        ),
        safeReadOnlyFirst<{ total: number; last_at: string | null }>(
          env.DB,
          `SELECT COUNT(DISTINCT achievement_key || ':' || item_id) AS total, MAX(unlocked_at) AS last_at FROM user_play_achievements WHERE ${identityWhereClause}`,
          dualIdentityParams
        ),
        safeReadOnlyFirst<{ total: number; last_at: string | null }>(
          env.DB,
          `SELECT COUNT(DISTINCT item_id) AS total, MAX(updated_at) AS last_at FROM user_reviews WHERE hub_scope = ? AND ${identityWhereClause}`,
          ['play', ...dualIdentityParams]
        ),
      ]);

      savedPlayCount = Number(savedRow?.total || 0);
      lastSavedAt = savedRow?.last_at ?? null;
      achievementCount = Number(achievementRow?.total || 0);
      lastAchievementAt = achievementRow?.last_at ?? null;
      reviewCount = Number(reviewRow?.total || 0);
      lastReviewAt = reviewRow?.last_at ?? null;
    }

    const hasActivity = savedPlayCount > 0 || achievementCount > 0 || reviewCount > 0;
    const lastActivityAt = toIsoOrNull([lastSavedAt, lastAchievementAt, lastReviewAt]);

    const highlights: SummaryHighlight[] = [
      { labelId: 'Item tersimpan', labelEn: 'Saved items', value: String(savedPlayCount) },
      { labelId: 'Pencapaian', labelEn: 'Achievements', value: String(achievementCount) },
    ];
    if (reviewCount > 0) {
      highlights.push({
        labelId: 'Ulasan',
        labelEn: 'Reviews',
        value: String(reviewCount),
      });
    }

    let summaryId: string;
    let summaryEn: string;
    if (!hasActivity) {
      summaryId = 'Belum ada game atau hiburan tersimpan di VZ Play';
      summaryEn = 'No saved games or entertainment yet on VZ Play';
    } else if (savedPlayCount > 0 && achievementCount > 0) {
      summaryId = `${savedPlayCount} game tersimpan · ${achievementCount} pencapaian terbuka`;
      summaryEn = `${savedPlayCount} saved games · ${achievementCount} achievements unlocked`;
    } else if (savedPlayCount > 0) {
      summaryId = `${savedPlayCount} game & hiburan tersimpan di koleksi Anda`;
      summaryEn = `${savedPlayCount} games & titles saved in your collection`;
    } else if (achievementCount > 0) {
      summaryId = `${achievementCount} pencapaian terbuka di VZ Play`;
      summaryEn = `${achievementCount} achievements unlocked on VZ Play`;
    } else {
      summaryId = `${reviewCount} ulasan tertulis di VZ Play`;
      summaryEn = `${reviewCount} reviews written on VZ Play`;
    }

    const payload: InternalUserSummaryResponse = {
      ok: true,
      serviceId: 'play',
      hasActivity,
      summaryId,
      summaryEn,
      highlights,
      lastActivityAt,
    };

    return jsonResponse(payload, 200);
  }

  // Default: serviceId === 'app' (app.vz.gay)
  let savedAppCount = 0;
  let publishedAppCount = 0;
  let reviewCount = 0;
  let lastSavedAt: string | null = null;
  let lastReviewAt: string | null = null;

  if (env.DB) {
    const [savedRow, publishedRow, reviewRow] = await Promise.all([
      safeReadOnlyFirst<{ total: number; last_at: string | null }>(
        env.DB,
        `SELECT COUNT(DISTINCT item_id) AS total, MAX(updated_at) AS last_at FROM user_saved_items WHERE hub_scope = ? AND ${identityWhereClause}`,
        ['app', ...dualIdentityParams]
      ),
      safeReadOnlyFirst<{ total: number }>(
        env.DB,
        `SELECT COUNT(DISTINCT item_id) AS total FROM user_saved_items WHERE hub_scope = ? AND status = ? AND ${identityWhereClause}`,
        ['app', 'published', ...dualIdentityParams]
      ),
      safeReadOnlyFirst<{ total: number; last_at: string | null }>(
        env.DB,
        `SELECT COUNT(DISTINCT item_id) AS total, MAX(updated_at) AS last_at FROM user_reviews WHERE hub_scope = ? AND ${identityWhereClause}`,
        ['app', ...dualIdentityParams]
      ),
    ]);

    savedAppCount = Number(savedRow?.total || 0);
    lastSavedAt = savedRow?.last_at ?? null;
    publishedAppCount = Number(publishedRow?.total || 0);
    reviewCount = Number(reviewRow?.total || 0);
    lastReviewAt = reviewRow?.last_at ?? null;
  }

  const hasActivity = savedAppCount > 0 || publishedAppCount > 0 || reviewCount > 0;
  const lastActivityAt = toIsoOrNull([lastSavedAt, lastReviewAt]);

  const highlights: SummaryHighlight[] = [
    { labelId: 'Item tersimpan', labelEn: 'Saved items', value: String(savedAppCount) },
  ];
  if (publishedAppCount > 0) {
    highlights.push({
      labelId: 'Aplikasi dirilis',
      labelEn: 'Published apps',
      value: String(publishedAppCount),
    });
  }
  if (reviewCount > 0) {
    highlights.push({
      labelId: 'Ulasan',
      labelEn: 'Reviews',
      value: String(reviewCount),
    });
  }

  let summaryId: string;
  let summaryEn: string;
  if (!hasActivity) {
    summaryId = 'Belum ada aplikasi tersimpan di koleksi Anda';
    summaryEn = 'No saved apps in your collection yet';
  } else if (savedAppCount > 0 && publishedAppCount > 0) {
    summaryId = `${savedAppCount} aplikasi tersimpan · ${publishedAppCount} dirilis`;
    summaryEn = `${savedAppCount} apps saved · ${publishedAppCount} published`;
  } else if (savedAppCount > 0) {
    summaryId = `${savedAppCount} aplikasi tersimpan di koleksi Anda`;
    summaryEn = `${savedAppCount} apps saved in your collection`;
  } else {
    summaryId = `${reviewCount} ulasan aplikasi di VZ App Hub`;
    summaryEn = `${reviewCount} app reviews on VZ App Hub`;
  }

  const payload: InternalUserSummaryResponse = {
    ok: true,
    serviceId: 'app',
    hasActivity,
    summaryId,
    summaryEn,
    highlights,
    lastActivityAt,
  };

  return jsonResponse(payload, 200);
}
