export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface KVNamespace {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface R2ObjectBody {
  body: ReadableStream;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}

export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
}

export interface ServiceFetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

export interface EdgeEnv {
  DB?: D1Database;
  PORTAL_KV?: KVNamespace;
  ASSETS_BUCKET?: R2Bucket;
  VZACCOUNTS?: ServiceFetcher;
  INTERNAL_RPC_SECRET?: string;
  ACCOUNTS_ISSUER?: string;
  OIDC_CLIENT_ID?: string;
  APP_DOMAIN?: string;
  PLAY_DOMAIN?: string;
  GAME_DOMAIN?: string;
  ACCOUNT_DASHBOARD_URL?: string;
  SPONSOR_DOMAIN?: string;
}

export interface UserIdentityKeys {
  vzSub: string;
  legacyAuth0Sub: string | null;
  primaryEmail: string | null;
  vzMail: string | null;
}

export interface VerifiedVzUser extends UserIdentityKeys {
  username: string | null;
  name: string | null;
  emailVerified: boolean;
  vzMailActivated: boolean;
  picture: string | null;
  scope: string;
}
