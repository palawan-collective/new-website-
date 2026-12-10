CREATE TABLE IF NOT EXISTS public.site_stories (
  id text PRIMARY KEY,
  draft jsonb NOT NULL CHECK (jsonb_typeof(draft) = 'object' AND draft->>'id' = id),
  published jsonb CHECK (jsonb_typeof(published) = 'object' AND published->>'id' = id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.site_story_media (
  id text PRIMARY KEY,
  mime_type text NOT NULL,
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 3000000)
);
