-- Cloudflare D1 Schema for vzapp (app.vz.gay & play.vz.gay)

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  primary_domain TEXT NOT NULL,
  alt_domains TEXT DEFAULT '[]',
  category TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('live', 'development', 'coming_soon')),
  name_id TEXT NOT NULL,
  name_en TEXT NOT NULL,
  tagline_id TEXT NOT NULL,
  tagline_en TEXT NOT NULL,
  description_id TEXT NOT NULL,
  description_en TEXT NOT NULL,
  client_domain_patterns TEXT DEFAULT '[]',
  redirect_rules TEXT DEFAULT '[]',
  live_children TEXT DEFAULT '[]',
  architecture_notes_id TEXT DEFAULT '',
  architecture_notes_en TEXT DEFAULT '',
  sponsor TEXT DEFAULT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS redirect_rules (
  id TEXT PRIMARY KEY,
  source_host TEXT NOT NULL UNIQUE,
  target_url TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301,
  service_id TEXT NOT NULL
);

INSERT OR REPLACE INTO redirect_rules (id, source_host, target_url, status_code, service_id) VALUES
  ('redir-app-play', 'app.vz.gay/play', 'https://play.vz.gay/', 302, 'play-hub'),
  ('redir-play-apps', 'play.vz.gay/apps', 'https://app.vz.gay/', 302, 'app-hub');

-- User Saved / Installed / Published Apps & Games (Dual-Identity Compatible)
CREATE TABLE IF NOT EXISTS user_saved_items (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  legacy_auth0_sub TEXT DEFAULT NULL,
  user_email TEXT DEFAULT NULL COLLATE NOCASE,
  vz_mail TEXT DEFAULT NULL COLLATE NOCASE,
  item_id TEXT NOT NULL,
  hub_scope TEXT NOT NULL DEFAULT 'app' CHECK (hub_scope IN ('app', 'play')),
  status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'installed', 'published')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_sub, item_id, hub_scope)
);

CREATE INDEX IF NOT EXISTS idx_saved_items_sub ON user_saved_items (user_sub, hub_scope);
CREATE INDEX IF NOT EXISTS idx_saved_items_legacy ON user_saved_items (legacy_auth0_sub, hub_scope);
CREATE INDEX IF NOT EXISTS idx_saved_items_email ON user_saved_items (user_email, hub_scope);
CREATE INDEX IF NOT EXISTS idx_saved_items_vzmail ON user_saved_items (vz_mail, hub_scope);

-- User Reviews & Ratings for Apps / Games (Dual-Identity Compatible)
CREATE TABLE IF NOT EXISTS user_reviews (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  legacy_auth0_sub TEXT DEFAULT NULL,
  user_email TEXT DEFAULT NULL COLLATE NOCASE,
  vz_mail TEXT DEFAULT NULL COLLATE NOCASE,
  item_id TEXT NOT NULL,
  hub_scope TEXT NOT NULL DEFAULT 'app' CHECK (hub_scope IN ('app', 'play')),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_sub, item_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_sub ON user_reviews (user_sub, hub_scope);
CREATE INDEX IF NOT EXISTS idx_reviews_legacy ON user_reviews (legacy_auth0_sub, hub_scope);
CREATE INDEX IF NOT EXISTS idx_reviews_email ON user_reviews (user_email, hub_scope);
CREATE INDEX IF NOT EXISTS idx_reviews_vzmail ON user_reviews (vz_mail, hub_scope);

-- Play Hub Achievements (play.vz.gay)
CREATE TABLE IF NOT EXISTS user_play_achievements (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  legacy_auth0_sub TEXT DEFAULT NULL,
  user_email TEXT DEFAULT NULL COLLATE NOCASE,
  vz_mail TEXT DEFAULT NULL COLLATE NOCASE,
  item_id TEXT NOT NULL,
  achievement_key TEXT NOT NULL,
  title TEXT NOT NULL,
  unlocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_sub, item_id, achievement_key)
);

CREATE INDEX IF NOT EXISTS idx_play_ach_sub ON user_play_achievements (user_sub);
CREATE INDEX IF NOT EXISTS idx_play_ach_legacy ON user_play_achievements (legacy_auth0_sub);
CREATE INDEX IF NOT EXISTS idx_play_ach_email ON user_play_achievements (user_email);
CREATE INDEX IF NOT EXISTS idx_play_ach_vzmail ON user_play_achievements (vz_mail);
