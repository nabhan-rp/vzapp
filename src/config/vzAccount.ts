import type { HubMode } from '../hooks/useHubMode';

export interface VzAccountConfig {
  issuer: string;
  accountsDomain: string;
  clientId: string;
  redirectUri: string;
  postLogoutRedirectUri: string;
  accountPortalUrl: string;
  scope: string;
}

const DEFAULT_ACCOUNTS_ISSUER = 'https://accounts.vz.gay';
const DEFAULT_CLIENT_ID = 'vzapp';
const DEFAULT_ACCOUNT_PORTAL_URL = 'https://myaccount.vz.gay';

export function getVzAccountConfig(mode: HubMode): VzAccountConfig {
  const rawIssuer = (
    import.meta.env.VITE_VZ_ACCOUNTS_ISSUER || DEFAULT_ACCOUNTS_ISSUER
  )
    .trim()
    .replace(/\/+$/, '');
  const issuer = isSafeHttpsUrl(rawIssuer) ? rawIssuer : DEFAULT_ACCOUNTS_ISSUER;

  let accountsDomain = 'accounts.vz.gay';
  try {
    accountsDomain = new URL(issuer).hostname;
  } catch {
    accountsDomain = 'accounts.vz.gay';
  }

  const clientId = (
    import.meta.env.VITE_VZ_OIDC_CLIENT_ID || DEFAULT_CLIENT_ID
  ).trim() || DEFAULT_CLIENT_ID;

  const rawPortal = (
    import.meta.env.VITE_ACCOUNT_PORTAL_URL || DEFAULT_ACCOUNT_PORTAL_URL
  ).trim();
  const accountPortalUrl = isSafeHttpsUrl(rawPortal) ? rawPortal : DEFAULT_ACCOUNT_PORTAL_URL;

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : mode === 'play'
        ? 'https://play.vz.gay'
        : 'https://app.vz.gay';

  return {
    issuer,
    accountsDomain,
    clientId,
    redirectUri: `${origin}/auth/callback`,
    postLogoutRedirectUri: `${origin}/`,
    accountPortalUrl,
    scope: 'openid profile email',
  };
}

export function isSafeReturnPath(path: unknown): path is string {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
}

export function isSafeHttpsUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
