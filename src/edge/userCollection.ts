import { HUB_CATALOG } from '../data/hubCatalog';
import type { EdgeEnv, VerifiedVzUser } from './types';
import { authenticateRequest, buildUserIdentityCandidates } from './vzAuth';

const VALID_ITEM_MAP = new Map(HUB_CATALOG.map((item) => [item.id, item]));

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

function resolveItemScope(itemId: string, requestedScope?: string): 'app' | 'play' {
  if (requestedScope === 'play' || requestedScope === 'app') {
    return requestedScope;
  }
  const catalogItem = VALID_ITEM_MAP.get(itemId);
  if (catalogItem?.playOnly) {
    return 'play';
  }
  return 'app';
}

function buildDualIdentityArgs(user: VerifiedVzUser) {
  const { subs, emails } = buildUserIdentityCandidates(user);
  const sub0 = subs[0] || user.vzSub;
  const sub1 = subs[1] || sub0;
  const email0 = emails[0] || '__vz_none_email__';
  const email1 = emails[1] || email0;
  return [sub0, sub1, sub0, sub1, email0, email1, email0, email1];
}

const IDENTITY_WHERE =
  '(user_sub IN (?, ?) OR legacy_auth0_sub IN (?, ?) OR LOWER(user_email) IN (?, ?) OR LOWER(vz_mail) IN (?, ?))';

/**
 * GET /api/me/collection
 * Returns saved/installed apps & games and reviews for the signed-in user,
 * preserving legacy Auth0 records via dual-identity lookup.
 */
export async function handleGetUserCollection(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const user = await authenticateRequest(request, env);
  if (!user) {
    return json({ ok: false, error: 'UNAUTHORIZED' }, 401);
  }

  if (!env.DB) {
    return json({
      ok: true,
      savedItemIds: [],
      items: [],
      reviews: [],
      persisted: false,
    });
  }

  const params = buildDualIdentityArgs(user);

  try {
    const [savedRes, reviewsRes] = await Promise.all([
      env.DB.prepare(
        `SELECT item_id, hub_scope, status, updated_at
         FROM user_saved_items
         WHERE ${IDENTITY_WHERE}
         ORDER BY updated_at DESC`
      )
        .bind(...params)
        .all<{ item_id: string; hub_scope: string; status: string; updated_at: string }>(),
      env.DB.prepare(
        `SELECT item_id, hub_scope, rating, comment, updated_at
         FROM user_reviews
         WHERE ${IDENTITY_WHERE}
         ORDER BY updated_at DESC`
      )
        .bind(...params)
        .all<{
          item_id: string;
          hub_scope: string;
          rating: number;
          comment: string;
          updated_at: string;
        }>(),
    ]);

    const items = (savedRes.results || []).filter((row) => VALID_ITEM_MAP.has(row.item_id));
    const savedItemIds = Array.from(new Set(items.map((row) => row.item_id)));

    return json({
      ok: true,
      savedItemIds,
      items,
      reviews: reviewsRes.results || [],
      persisted: true,
    });
  } catch {
    return json({
      ok: true,
      savedItemIds: [],
      items: [],
      reviews: [],
      persisted: false,
    });
  }
}

/**
 * PUT /api/me/collection
 * Synchronizes a signed-in user's saved/favorite item list for the active hub scope.
 */
export async function handlePutUserCollection(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const user = await authenticateRequest(request, env);
  if (!user) {
    return json({ ok: false, error: 'UNAUTHORIZED' }, 401);
  }

  let body: { itemId?: unknown; pinned?: unknown; hubScope?: unknown; status?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ ok: false, error: 'INVALID_JSON' }, 400);
  }

  const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
  if (!itemId || !VALID_ITEM_MAP.has(itemId)) {
    return json({ ok: false, error: 'INVALID_ITEM_ID' }, 400);
  }

  const pinned = Boolean(body.pinned);
  const hubScope = resolveItemScope(
    itemId,
    typeof body.hubScope === 'string' ? body.hubScope : undefined
  );
  const status =
    body.status === 'installed' || body.status === 'published' ? body.status : 'saved';

  if (!env.DB) {
    return json({ ok: true, persisted: false });
  }

  const nowIso = new Date().toISOString();

  try {
    if (pinned) {
      const recordId = `${user.vzSub}:${hubScope}:${itemId}`;
      await env.DB.prepare(
        `INSERT INTO user_saved_items (
           id, user_sub, legacy_auth0_sub, user_email, vz_mail, item_id, hub_scope, status, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_sub, item_id, hub_scope) DO UPDATE SET
           legacy_auth0_sub = COALESCE(excluded.legacy_auth0_sub, user_saved_items.legacy_auth0_sub),
           user_email = COALESCE(excluded.user_email, user_saved_items.user_email),
           vz_mail = COALESCE(excluded.vz_mail, user_saved_items.vz_mail),
           status = excluded.status,
           updated_at = excluded.updated_at`
      )
        .bind(
          recordId,
          user.vzSub,
          user.legacyAuth0Sub,
          user.primaryEmail,
          user.vzMail,
          itemId,
          hubScope,
          status,
          nowIso,
          nowIso
        )
        .run();
    } else {
      const params = buildDualIdentityArgs(user);
      await env.DB.prepare(
        `DELETE FROM user_saved_items
         WHERE item_id = ? AND hub_scope = ? AND ${IDENTITY_WHERE}`
      )
        .bind(itemId, hubScope, ...params)
        .run();
    }

    return json({ ok: true, persisted: true });
  } catch {
    return json({ ok: false, error: 'STORAGE_UNAVAILABLE' }, 503);
  }
}

/**
 * GET /api/auth/me
 * Validates the Bearer token via JWKS / VZACCOUNTS Service Binding and returns
 * the verified Akun VZ profile.
 */
export async function handleGetAuthMe(request: Request, env: EdgeEnv): Promise<Response> {
  const user = await authenticateRequest(request, env);
  if (!user) {
    return json({ ok: false, error: 'UNAUTHORIZED' }, 401);
  }
  return json({ ok: true, user }, 200);
}
