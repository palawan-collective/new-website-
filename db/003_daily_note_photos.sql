-- Daily notes can carry more than one photograph, so a note that walks through
-- a build or a site visit can show the whole sequence instead of a single frame.
-- `photo_id` is kept for older clients and older notes; `photos` is the list.
ALTER TABLE public.site_daily_notes
  ADD COLUMN IF NOT EXISTS photos jsonb NOT NULL DEFAULT '[]'::jsonb;

UPDATE public.site_daily_notes
  SET photos = jsonb_build_array(photo_id)
  WHERE photo_id IS NOT NULL AND jsonb_array_length(photos) = 0;

ALTER TABLE public.site_daily_notes
  DROP CONSTRAINT IF EXISTS site_daily_notes_photos_is_array;

ALTER TABLE public.site_daily_notes
  ADD CONSTRAINT site_daily_notes_photos_is_array CHECK (jsonb_typeof(photos) = 'array');
