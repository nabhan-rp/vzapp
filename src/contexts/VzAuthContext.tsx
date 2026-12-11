import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  isSafeReturnPath,
  type VzAccountConfig,
} from '../config/vzAccount';

export interface VzAccountUser {
  vzSub: string;
  legacyAuth0Sub: string | null;
  primaryEmail: string | null;
  vzMail: string | null;
  username: string | null;
  name: string | null;
  emailVerified: boolean;
  vzMailActivated: boolean;
  picture: string | null;
}

interface PkceTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
  redirectUri: string;
  returnTo: string;
  createdAt: number;
}

interface VzAuthContextValue {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: VzAccountUser | null;
  accessToken: string | null;
  error: string | null;
  clearError: () => void;
  login: (options?: { returnTo?: string }) => Promise<void>;
  signup: (options?: { returnTo?: string }) => Promise<void>;
  logout: () => void;
  config: VzAccountConfig;
}

const PKCE_TX_STORAGE_KEY = 'vz_account_pkce_tx';
const PKCE_TX_MAX_AGE_MS = 10 * 60 * 1000;

const VzAuthContext = createContext<VzAuthContextValue | null>(null);

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateRandomUrlSafe(byteLength = 48): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function computePkceChallengeS256(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return base64UrlEncode(new Uint8Array(digest));
}

function savePkceTransaction(tx: PkceTransaction): void {
  try {
    sessionStorage.setItem(PKCE_TX_STORAGE_KEY, JSON.stringify(tx));
  } catch {
    // Ignore restricted storage environments
  }
}

function consumePkceTransaction(): PkceTransaction | null {
  try {
    const raw = sessionStorage.getItem(PKCE_TX_STORAGE_KEY);
    sessionStorage.removeItem(PKCE_TX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PkceTransaction;
    if (
      !parsed ||
      typeof parsed.state !== 'string' ||
      typeof parsed.codeVerifier !== 'string' ||
      typeof parsed.redirectUri !== 'string' ||
      typeof parsed.createdAt !== 'number'
    ) {
      return null;
    }
    if (Date.now() - parsed.createdAt > PKCE_TX_MAX_AGE_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizeUserPayload(raw: Record<string, unknown>): VzAccountUser | null {
  const sub =
    (typeof raw.vzSub === 'string' && raw.vzSub) ||
    (typeof raw.sub === 'string' && raw.sub) ||
    '';
  if (!sub) return null;

  const strOrNull = (val: unknown): string | null =>
    typeof val === 'string' && val.trim() ? val.trim() : null;

  return {
    vzSub: sub,
    legacyAuth0Sub: strOrNull(raw.legacyAuth0Sub ?? raw.legacy_auth0_sub),
    primaryEmail: strOrNull(raw.primaryEmail ?? raw.email),
    vzMail: strOrNull(raw.vzMail ?? raw.vz_mail),
    username: strOrNull(raw.username ?? raw.preferred_username),
    name: strOrNull(raw.name),
    emailVerified: Boolean(raw.emailVerified ?? raw.email_verified ?? false),
    vzMailActivated: Boolean(raw.vzMailActivated ?? raw.vz_mail_activated ?? false),
    picture: strOrNull(raw.picture),
  };
}

interface VzAuthProviderProps {
  config: VzAccountConfig;
  children: ReactNode;
}

export function VzAuthProvider({ config, children }: VzAuthProviderProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<VzAccountUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const callbackHandledRef = useRef(false);

  const clearError = useCallback(() => setError(null), []);

  // Process /auth/callback?code=...&state=... once on mount
  useEffect(() => {
    if (typeof window === 'undefined' || callbackHandledRef.current) return;

    const url = new URL(window.location.href);
    const isCallbackPath = url.pathname === '/auth/callback' || url.pathname === '/auth/callback/';
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const authErr = url.searchParams.get('error');
    const authErrDesc = url.searchParams.get('error_description');

    if (!isCallbackPath && !code && !authErr) {
      return;
    }

    callbackHandledRef.current = true;

    const cleanUrl = (returnTo = '/') => {
      const safePath = isSafeReturnPath(returnTo) ? returnTo : '/';
      window.history.replaceState({}, document.title, safePath);
    };

    if (authErr) {
      consumePkceTransaction();
      setError(authErrDesc || 'Sesi masuk dibatalkan atau belum dapat diselesaikan.');
      cleanUrl('/');
      return;
    }

    if (!code || !state) {
      cleanUrl('/');
      return;
    }

    const tx = consumePkceTransaction();
    if (!tx || tx.state !== state) {
      setError('Sesi masuk kedaluwarsa atau tidak valid. Silakan coba masuk kembali.');
      cleanUrl('/');
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const exchangeCode = async () => {
      try {
        // Primary path: exchange & verify JWT via Edge backend (/api/auth/token)
        const edgeResp = await fetch('/api/auth/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            code,
            code_verifier: tx.codeVerifier,
            redirect_uri: tx.redirectUri,
            client_id: config.clientId,
          }),
        });

        if (edgeResp.ok) {
          const data = (await edgeResp.json()) as {
            ok?: boolean;
            accessToken?: string;
            user?: Record<string, unknown>;
          };
          const normalized = data.user ? normalizeUserPayload(data.user) : null;
          if (!cancelled && data.ok && data.accessToken && normalized) {
            setAccessToken(data.accessToken);
            setUser(normalized);
            cleanUrl(tx.returnTo);
            return;
          }
        }

        // Fallback for local Vite dev without Worker/Pages Functions runtime
        if (edgeResp.status === 404 || edgeResp.status === 405) {
          const form = new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            client_id: config.clientId,
            redirect_uri: tx.redirectUri,
            code_verifier: tx.codeVerifier,
          });
          const directTokenResp = await fetch(`${config.issuer}/oauth/token`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              Accept: 'application/json',
            },
            body: form.toString(),
          });

          if (directTokenResp.ok) {
            const tokenData = (await directTokenResp.json()) as {
              access_token?: string;
            };
            if (tokenData.access_token) {
              const uiResp = await fetch(`${config.issuer}/oauth/userinfo`, {
                headers: {
                  Authorization: `Bearer ${tokenData.access_token}`,
                  Accept: 'application/json',
                },
              });
              if (uiResp.ok) {
                const uiJson = (await uiResp.json()) as Record<string, unknown>;
                const normalized = normalizeUserPayload(uiJson);
                if (!cancelled && normalized) {
                  setAccessToken(tokenData.access_token);
                  setUser(normalized);
                  cleanUrl(tx.returnTo);
                  return;
                }
              }
            }
          }
        }

        if (!cancelled) {
          setError('Verifikasi sesi Akun VZ gagal. Silakan coba masuk kembali.');
          cleanUrl('/');
        }
      } catch {
        if (!cancelled) {
          setError('Layanan akun sedang tidak dapat dijangkau. Coba beberapa saat lagi.');
          cleanUrl('/');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void exchangeCode();

    return () => {
      cancelled = true;
    };
  }, [config.clientId, config.issuer]);

  const startAuthorization = useCallback(
    async (mode: 'login' | 'signup', returnTo = '/') => {
      setError(null);
      const state = generateRandomUrlSafe(32);
      const nonce = generateRandomUrlSafe(32);
      const codeVerifier = generateRandomUrlSafe(64);
      const codeChallenge = await computePkceChallengeS256(codeVerifier);

      const safeReturnTo = isSafeReturnPath(returnTo) ? returnTo : '/';

      savePkceTransaction({
        state,
        nonce,
        codeVerifier,
        redirectUri: config.redirectUri,
        returnTo: safeReturnTo,
        createdAt: Date.now(),
      });

      const authorizeUrl = new URL(`${config.issuer}/oauth/authorize`);
      authorizeUrl.searchParams.set('response_type', 'code');
      authorizeUrl.searchParams.set('client_id', config.clientId);
      authorizeUrl.searchParams.set('redirect_uri', config.redirectUri);
      authorizeUrl.searchParams.set('scope', config.scope);
      authorizeUrl.searchParams.set('state', state);
      authorizeUrl.searchParams.set('nonce', nonce);
      authorizeUrl.searchParams.set('code_challenge', codeChallenge);
      authorizeUrl.searchParams.set('code_challenge_method', 'S256');
      if (mode === 'signup') {
        authorizeUrl.searchParams.set('mode', 'register');
        authorizeUrl.searchParams.set('prompt', 'create');
      }

      window.location.assign(authorizeUrl.toString());
    },
    [config]
  );

  const login = useCallback(
    async (options?: { returnTo?: string }) => {
      await startAuthorization('login', options?.returnTo);
    },
    [startAuthorization]
  );

  const signup = useCallback(
    async (options?: { returnTo?: string }) => {
      await startAuthorization('signup', options?.returnTo);
    },
    [startAuthorization]
  );

  const logout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setError(null);

    if (typeof window === 'undefined') return;
    const host = window.location.hostname.toLowerCase();
    const isProductionVzHost = host === 'app.vz.gay' || host === 'play.vz.gay';

    if (isProductionVzHost) {
      const logoutUrl = new URL(`${config.issuer}/oauth/logout`);
      logoutUrl.searchParams.set('client_id', config.clientId);
      logoutUrl.searchParams.set('post_logout_redirect_uri', config.postLogoutRedirectUri);
      window.location.assign(logoutUrl.toString());
    }
  }, [config.clientId, config.issuer, config.postLogoutRedirectUri]);

  const value = useMemo<VzAuthContextValue>(
    () => ({
      isLoading,
      isAuthenticated: Boolean(user && accessToken),
      user,
      accessToken,
      error,
      clearError,
      login,
      signup,
      logout,
      config,
    }),
    [isLoading, user, accessToken, error, clearError, login, signup, logout, config]
  );

  return <VzAuthContext.Provider value={value}>{children}</VzAuthContext.Provider>;
}

export function useVzAuth(): VzAuthContextValue {
  const ctx = useContext(VzAuthContext);
  if (!ctx) {
    throw new Error('useVzAuth must be used inside VzAuthProvider');
  }
  return ctx;
}
