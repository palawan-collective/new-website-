-- A daily note can carry several photographs, so a note that walks through a
-- build or a site visit can show the whole sequence instead of a single frame.
--
-- The extra photos live in their own table for a practical reason: the site's
-- database role owns the tables it creates, but it does not own
-- site_daily_notes, so it cannot add a column to it. Creating this table needs
-- no special rights, and `site_daily_notes.photo_id` still holds the first
-- photo, so older readers and older rows keep working.
--
-- The API creates this table by itself the first time a note is saved with more
-- than one photo, so running this file is optional.
CREATE TABLE IF NOT EXISTS public.site_note_photos (
  note_id text NOT NULL,
  position integer NOT NULL,
  media_id text NOT NULL,
  PRIMARY KEY (note_id, position)
);

CREATE INDEX IF NOT EXISTS site_note_photos_media
  ON public.site_note_photos (media_id);
