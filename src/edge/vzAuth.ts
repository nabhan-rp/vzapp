import type { EdgeEnv, UserIdentityKeys, VerifiedVzUser } from './types';

const DEFAULT_ACCOUNTS_ISSUER = 'https://accounts.vz.gay';
const DEFAULT_OIDC_CLIENT_ID = 'vzapp';
const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 30;

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface JwksResponse {
  keys?: JwkKey[];
}

interface CachedJwks {
  fetchedAt: number;
  keys: JwkKey[];
}

const jwksMemoryCache = new Map<string, CachedJwks>();

export function getAccountsIssuer(env: EdgeEnv): string {
  const configured = (env.ACCOUNTS_ISSUER || DEFAULT_ACCOUNTS_ISSUER).trim().replace(/\/+$/, '');
  return configured || DEFAULT_ACCOUNTS_ISSUER;
}

export function getOidcClientId(env: EdgeEnv): string {
  return (env.OIDC_CLIENT_ID || DEFAULT_OIDC_CLIENT_ID).trim() || DEFAULT_OIDC_CLIENT_ID;
}

/**
 * Constant-time string comparison to prevent timing side-channel leaks
 * when verifying shared internal RPC secrets.
 */
export function constantTimeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;

  for (let i = 0; i < maxLen; i += 1) {
    const byteA = i < aBytes.length ? aBytes[i] : 0;
    const byteB = i < bBytes.length ? bBytes[i] : 0;
    diff |= byteA ^ byteB;
  }

  return diff === 0;
}

export function verifyInternalRpcSecret(request: Request, env: EdgeEnv): boolean {
  const expected = (env.INTERNAL_RPC_SECRET || '').trim();
  if (!expected) return false;

  const provided =
    request.headers.get('X-VZ-Internal-Secret') ??
    request.headers.get('X-VZ-Service-Secret') ??
    '';
  if (!provided) return false;

  return constantTimeEqualString(provided, expected);
}

/**
 * Builds deduplicated identity candidate lists for dual-identity lookup
 * across native Akun VZ (`vzSub`) and legacy Auth0 (`legacyAuth0Sub`) plus
 * primary email and `@vz.gay` email.
 */
export function buildUserIdentityCandidates(params: {
  vzSub?: string | null;
  legacyAuth0Sub?: string | null;
  primaryEmail?: string | null;
  vzMail?: string | null;
}): { subs: string[]; emails: string[] } {
  const subs = Array.from(
    new Set(
      [params.vzSub, params.legacyAuth0Sub]
        .map((v) => String(v ?? '').trim())
        .filter(Boolean)
    )
  );

  const emails = Array.from(
    new Set(
      [params.primaryEmail, params.vzMail]
        .map((v) => String(v ?? '').trim().toLowerCase())
        .filter(Boolean)
    )
  );

  return { subs, emails };
}

function base64UrlDecodeToBytes(input: string): Uint8Array<ArrayBuffer> {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtPart<T = Record<string, unknown>>(part: string): T | null {
  try {
    const bytes = base64UrlDecodeToBytes(part);
    const jsonText = new TextDecoder().decode(bytes);
    return JSON.parse(jsonText) as T;
  } catch {
    return null;
  }
}

async function fetchAccountsResource(
  env: EdgeEnv,
  path: string,
  init?: RequestInit
): Promise<Response> {
  if (env.VZACCOUNTS) {
    return env.VZACCOUNTS.fetch(`https://vzaccounts.internal${path}`, init);
  }
  const issuer = getAccountsIssuer(env);
  return fetch(`${issuer}${path}`, init);
}

async function loadJwksKeys(env: EdgeEnv, forceRefresh = false): Promise<JwkKey[]> {
  const issuer = getAccountsIssuer(env);
  const cacheKey = env.VZACCOUNTS ? `binding:${issuer}` : issuer;
  const now = Date.now();

  if (!forceRefresh) {
    const mem = jwksMemoryCache.get(cacheKey);
    if (mem && now - mem.fetchedAt < JWKS_CACHE_TTL_MS) {
      return mem.keys;
    }

    if (env.PORTAL_KV) {
      try {
        const kvKeys = (await env.PORTAL_KV.get(`jwks:${issuer}`, 'json')) as JwkKey[] | null;
        if (Array.isArray(kvKeys) && kvKeys.length > 0) {
          jwksMemoryCache.set(cacheKey, { fetchedAt: now, keys: kvKeys });
          return kvKeys;
        }
      } catch {
        // Ignore KV cache read error
      }
    }
  }

  const resp = await fetchAccountsResource(env, '/.well-known/jwks.json', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) {
    return [];
  }

  const body = (await resp.json()) as JwksResponse;
  const keys = Array.isArray(body.keys) ? body.keys : [];
  if (keys.length > 0) {
    jwksMemoryCache.set(cacheKey, { fetchedAt: now, keys });
    if (env.PORTAL_KV) {
      try {
        await env.PORTAL_KV.put(`jwks:${issuer}`, JSON.stringify(keys), {
          expirationTtl: 300,
        });
      } catch {
        // Ignore KV cache write error
      }
    }
  }

  return keys;
}

async function verifyJwtSignature(
  signingInput: string,
  signatureB64Url: string,
  alg: string,
  jwk: JwkKey
): Promise<boolean> {
  try {
    const signature = base64UrlDecodeToBytes(signatureB64Url);
    const data = new TextEncoder().encode(signingInput);

    if (alg === 'ES256' && jwk.kty === 'EC') {
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'ECDSA', namedCurve: jwk.crv || 'P-256' },
        false,
        ['verify']
      );
      return await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        cryptoKey,
        signature,
        data
      );
    }

    if (alg === 'RS256' && jwk.kty === 'RSA') {
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      return await crypto.subtle.verify(
        { name: 'RSASSA-PKCS1-v1_5' },
        cryptoKey,
        signature,
        data
      );
    }

    return false;
  } catch {
    return false;
  }
}

export interface VerifiedJwtClaims {
  iss: string;
  sub: string;
  aud?: string | string[];
  exp: number;
  iat?: number;
  nbf?: number;
  scope?: string;
  preferred_username?: string;
  name?: string;
  email?: string;
  email_verified?: boolean;
  vz_mail?: string;
  vz_mail_activated?: boolean;
  legacy_auth0_sub?: string;
  picture?: string;
}

/**
 * Cryptographically verifies a JWT against accounts.vz.gay JWKS (via VZACCOUNTS
 * Service Binding or HTTPS /.well-known/jwks.json) and validates standard claims.
 */
export async function verifyVzJwt(
  token: string,
  env: EdgeEnv
): Promise<VerifiedJwtClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  const header = decodeJwtPart<{ alg?: string; kid?: string }>(headerPart);
  const payload = decodeJwtPart<VerifiedJwtClaims>(payloadPart);
  if (!header || !payload) return null;

  const alg = header.alg || '';
  if (alg !== 'ES256' && alg !== 'RS256') return null;

  // Validate issuer & timestamps before crypto work
  const expectedIssuer = getAccountsIssuer(env);
  const tokenIssuer = typeof payload.iss === 'string' ? payload.iss.replace(/\/+$/, '') : '';
  if (tokenIssuer !== expectedIssuer) return null;

  if (typeof payload.sub !== 'string' || !payload.sub.trim()) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp + CLOCK_SKEW_SECONDS < nowSec) {
    return null;
  }
  if (typeof payload.nbf === 'number' && payload.nbf - CLOCK_SKEW_SECONDS > nowSec) {
    return null;
  }

  // Validate audience when present
  const expectedClientId = getOidcClientId(env);
  if (payload.aud !== undefined) {
    const audList = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!audList.includes(expectedClientId)) {
      return null;
    }
  }

  // Load JWKS & verify signature (retry once with forced refresh if kid rotated)
  let keys = await loadJwksKeys(env, false);
  let candidates = header.kid ? keys.filter((k) => k.kid === header.kid) : keys;

  if (candidates.length === 0) {
    keys = await loadJwksKeys(env, true);
    candidates = header.kid ? keys.filter((k) => k.kid === header.kid) : keys;
  }

  const signingInput = `${headerPart}.${payloadPart}`;
  for (const key of candidates) {
    const valid = await verifyJwtSignature(signingInput, signaturePart, alg, key);
    if (valid) {
      return payload;
    }
  }

  return null;
}

async function fetchUserInfo(
  accessToken: string,
  env: EdgeEnv
): Promise<Record<string, unknown> | null> {
  try {
    const resp = await fetchAccountsResource(env, '/oauth/userinfo', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });
    if (!resp.ok) return null;
    return (await resp.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

/**
 * Authenticates an incoming API request via Bearer access token verified against
 * accounts.vz.gay JWKS (or VZACCOUNTS Service Binding) and enriches profile claims.
 */
export async function authenticateRequest(
  request: Request,
  env: EdgeEnv
): Promise<VerifiedVzUser | null> {
  const token = extractBearerToken(request);
  if (!token) return null;

  const claims = await verifyVzJwt(token, env);
  if (!claims) return null;

  // Access tokens from vzaccounts carry { iss, sub, aud, scope, iat, exp },
  // while user profile fields live in /oauth/userinfo or id_token.
  let userinfo: Record<string, unknown> | null = null;
  if (!claims.email && !claims.vz_mail) {
    userinfo = await fetchUserInfo(token, env);
  }

  const pickString = (a: unknown, b: unknown): string | null => {
    if (typeof a === 'string' && a.trim()) return a.trim();
    if (typeof b === 'string' && b.trim()) return b.trim();
    return null;
  };

  const legacyHeader = request.headers.get('X-VZ-Legacy-Sub');
  const vzSub = claims.sub;
  const legacyAuth0Sub = pickString(
    claims.legacy_auth0_sub,
    userinfo?.legacy_auth0_sub ?? (legacyHeader && legacyHeader.startsWith('auth0|') ? legacyHeader : null)
  );
  const primaryEmail = pickString(claims.email, userinfo?.email);
  const vzMail = pickString(claims.vz_mail, userinfo?.vz_mail);
  const username = pickString(claims.preferred_username, userinfo?.preferred_username);
  const name = pickString(claims.name, userinfo?.name);
  const picture = pickString(claims.picture, userinfo?.picture);

  return {
    vzSub,
    legacyAuth0Sub,
    primaryEmail,
    vzMail,
    username,
    name,
    emailVerified: Boolean(claims.email_verified ?? userinfo?.email_verified ?? false),
    vzMailActivated: Boolean(claims.vz_mail_activated ?? userinfo?.vz_mail_activated ?? false),
    picture,
    scope: typeof claims.scope === 'string' ? claims.scope : 'openid profile email',
  };
}

function isAllowedRedirectUri(redirectUri: string, request: Request, env: EdgeEnv): boolean {
  try {
    const parsed = new URL(redirectUri);
    if (!parsed.pathname.endsWith('/auth/callback')) return false;

    const reqOrigin = new URL(request.url).origin;
    if (parsed.origin === reqOrigin) return true;

    const appDomain = (env.APP_DOMAIN || 'app.vz.gay').toLowerCase();
    const playDomain = (env.PLAY_DOMAIN || 'play.vz.gay').toLowerCase();
    const host = parsed.hostname.toLowerCase();

    if (parsed.protocol === 'https:' && (host === appDomain || host === playDomain)) {
      return true;
    }
    if (parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Exchanges an OIDC PKCE (S256) authorization code for tokens via VZACCOUNTS
 * Service Binding or https://accounts.vz.gay/oauth/token, verifies the issued
 * JWT via JWKS, and returns the verified session payload.
 */
export async function handleOidcTokenExchange(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  let body: {
    code?: unknown;
    code_verifier?: unknown;
    redirect_uri?: unknown;
    client_id?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'INVALID_JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const codeVerifier = typeof body.code_verifier === 'string' ? body.code_verifier.trim() : '';
  const redirectUri = typeof body.redirect_uri === 'string' ? body.redirect_uri.trim() : '';
  const clientId = getOidcClientId(env);

  if (!code || !codeVerifier || !redirectUri) {
    return new Response(JSON.stringify({ ok: false, error: 'MISSING_PKCE_PARAMS' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  if (!isAllowedRedirectUri(redirectUri, request, env)) {
    return new Response(JSON.stringify({ ok: false, error: 'INVALID_REDIRECT_URI' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: clientId,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });

  let tokenResp: Response;
  try {
    tokenResp = await fetchAccountsResource(env, '/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: form.toString(),
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'IDENTITY_PROVIDER_UNREACHABLE' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  if (!tokenResp.ok) {
    return new Response(JSON.stringify({ ok: false, error: 'TOKEN_EXCHANGE_FAILED' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const tokenData = (await tokenResp.json()) as {
    access_token?: string;
    id_token?: string;
    expires_in?: number;
    token_type?: string;
    scope?: string;
  };

  if (!tokenData.access_token) {
    return new Response(JSON.stringify({ ok: false, error: 'INVALID_TOKEN_RESPONSE' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  // Verify the issued JWT cryptographically against JWKS
  const verifiedClaims =
    (tokenData.id_token ? await verifyVzJwt(tokenData.id_token, env) : null) ||
    (await verifyVzJwt(tokenData.access_token, env));

  if (!verifiedClaims) {
    return new Response(JSON.stringify({ ok: false, error: 'TOKEN_VERIFICATION_FAILED' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const userinfo = await fetchUserInfo(tokenData.access_token, env);
  const pickStr = (a: unknown, b: unknown): string | null => {
    if (typeof a === 'string' && a.trim()) return a.trim();
    if (typeof b === 'string' && b.trim()) return b.trim();
    return null;
  };

  const user: VerifiedVzUser = {
    vzSub: verifiedClaims.sub,
    legacyAuth0Sub: pickStr(verifiedClaims.legacy_auth0_sub, userinfo?.legacy_auth0_sub),
    primaryEmail: pickStr(verifiedClaims.email, userinfo?.email),
    vzMail: pickStr(verifiedClaims.vz_mail, userinfo?.vz_mail),
    username: pickStr(verifiedClaims.preferred_username, userinfo?.preferred_username),
    name: pickStr(verifiedClaims.name, userinfo?.name),
    emailVerified: Boolean(verifiedClaims.email_verified ?? userinfo?.email_verified ?? false),
    vzMailActivated: Boolean(verifiedClaims.vz_mail_activated ?? userinfo?.vz_mail_activated ?? false),
    picture: pickStr(verifiedClaims.picture, userinfo?.picture),
    scope: tokenData.scope || verifiedClaims.scope || 'openid profile email',
  };

  return new Response(
    JSON.stringify({
      ok: true,
      accessToken: tokenData.access_token,
      expiresIn: typeof tokenData.expires_in === 'number' ? tokenData.expires_in : 3600,
      user,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    }
  );
}

export function extractIdentityHeaders(request: Request): UserIdentityKeys {
  const vzSub = (request.headers.get('X-VZ-User-Sub') || '').trim();
  const legacyRaw = (request.headers.get('X-VZ-Legacy-Sub') || '').trim();
  const emailRaw = (request.headers.get('X-VZ-User-Email') || '').trim().toLowerCase();
  const vzMailRaw = (
    request.headers.get('X-VZ-Mail') ||
    request.headers.get('X-VZ-User-VzMail') ||
    ''
  )
    .trim()
    .toLowerCase();

  return {
    vzSub,
    legacyAuth0Sub: legacyRaw || null,
    primaryEmail: emailRaw || null,
    vzMail: vzMailRaw || null,
  };
}
