-- Cloudflare D1 schema for merqato.digital.
--
-- This replaces the Neon Postgres tables. Two deliberate differences:
--   * JSON columns are TEXT holding JSON, because SQLite has no jsonb.
--   * Photo bytes live in R2 (`merqato-media`, key prefix `m/`), not in the
--     database. `site_media` only records what belongs to whom, so an orphaned
--     photo can still be found and deleted.

CREATE TABLE IF NOT EXISTS site_configuration (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_stories (
  id TEXT PRIMARY KEY,
  draft TEXT NOT NULL,
  published TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_daily_notes (
  id TEXT PRIMARY KEY,
  note_date TEXT NOT NULL UNIQUE,
  body TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  -- Ordered media ids, comma separated. A single id is still a valid value.
  photo_id TEXT,
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_media (
  id TEXT PRIMARY KEY,
  -- 'story' | 'daily' | 'gallery' | 'gallery-thumb'
  owner TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_gallery_photos (
  id TEXT PRIMARY KEY,
  caption TEXT NOT NULL DEFAULT '',
  collection TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS site_inquiries (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  task TEXT NOT NULL,
  task_label TEXT NOT NULL,
  description TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL DEFAULT '',
  emailed INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS site_gallery_position ON site_gallery_photos (position, id);
CREATE INDEX IF NOT EXISTS site_daily_recent ON site_daily_notes (note_date DESC);
CREATE INDEX IF NOT EXISTS site_stories_updated ON site_stories (updated_at DESC);
CREATE INDEX IF NOT EXISTS site_inquiries_created ON site_inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS site_inquiries_ip ON site_inquiries (ip_hash, created_at);
