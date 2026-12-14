-- Daily Notes: one short first-person entry per day, shown directly under the
-- site header. Separate from stories so the Field Notes timeline, RSS feed and
-- sitemap stay focused on long-form writing.
CREATE TABLE IF NOT EXISTS public.site_daily_notes (
  id text PRIMARY KEY,
  note_date date NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  location text NOT NULL DEFAULT '' CHECK (char_length(location) <= 120),
  photo_id text,
  published_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- One note per calendar day; publishing again the same day updates it in place.
CREATE UNIQUE INDEX IF NOT EXISTS site_daily_notes_date_key
  ON public.site_daily_notes (note_date);

CREATE INDEX IF NOT EXISTS site_daily_notes_recent
  ON public.site_daily_notes (note_date DESC);

CREATE TABLE IF NOT EXISTS public.site_daily_media (
  id text PRIMARY KEY,
  mime_type text NOT NULL,
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 3000000)
);
