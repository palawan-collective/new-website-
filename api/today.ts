import { randomUUID, timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { Request, Response } from 'express';

const MAX_BODY = 4000;
const MAX_LOCATION = 120;
const MAX_PHOTOS = 6;
const PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' } as const;
const MEDIA_KEY = /^[a-f0-9-]{36}$/i;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

function photoIds(row: { photo_id?: string | null; photos?: unknown } | undefined): string[] {
  const stored = Array.isArray(row?.photos) ? row.photos.filter((id): id is string => typeof id === 'string' && MEDIA_KEY.test(id)) : [];
  if (stored.length) return stored;
  return row?.photo_id && MEDIA_KEY.test(row.photo_id) ? [row.photo_id] : [];
}

// db/003 adds the `photos` column. A note can hold several photos once that
// column exists; until then notes keep working on the older single `photo_id`.
// Only a positive result is cached, so enabling it takes effect immediately.
let photosColumn = false;

async function supportsPhotos(sql: any) {
  if (photosColumn) return true;
  const rows = (await sql`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'site_daily_notes' AND column_name = 'photos'
    ) AS ok`) as { ok?: boolean }[];
  photosColumn = Boolean(rows[0]?.ok);
  return photosColumn;
}

function authorized(req: Request) {
  const header = req.headers.authorization;
  if (!header) return false;
  const actual = Buffer.from(header);
  return [process.env.STORY_PUBLISH_TOKEN, process.env.STORY_ADMIN_PIN].some((secret, index) => {
    if (!secret || (index === 0 ? secret.length < 32 : !/^\d{4}$/.test(secret))) return false;
    const expected = Buffer.from(`Bearer ${secret}`);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}

function manilaToday() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());
}

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return res.status(503).json({ error: 'The notes database is not configured.' });

  const sql = neon(databaseUrl);
  try {
    if (req.method === 'GET') {
      const media = req.query.media;
      if (media !== undefined) {
        if (typeof media !== 'string' || !MEDIA_KEY.test(media)) return res.status(404).end();
        const [file] = await sql`
          SELECT mime_type, encode(content, 'base64') AS bytes
          FROM public.site_daily_media WHERE id = ${media}`;
        if (!file) return res.status(404).end();
        res.setHeader('Content-Type', file.mime_type);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.status(200).send(Buffer.from(file.bytes, 'base64'));
      }

      const requested = Number(req.query.limit);
      const limit = Number.isFinite(requested) && requested > 0 ? Math.min(Math.floor(requested), 60) : 14;
      const withPhotos = await supportsPhotos(sql);
      const rows = withPhotos
        ? await sql`
            SELECT id, to_char(note_date, 'YYYY-MM-DD') AS note_date, body, location,
                   photo_id, photos, published_at, updated_at
            FROM public.site_daily_notes
            ORDER BY note_date DESC
            LIMIT ${limit}`
        : await sql`
            SELECT id, to_char(note_date, 'YYYY-MM-DD') AS note_date, body, location,
                   photo_id, published_at, updated_at
            FROM public.site_daily_notes
            ORDER BY note_date DESC
            LIMIT ${limit}`;
      return res.status(200).json({
        notes: rows.map(row => {
          const ids = photoIds(row);
          return {
            id: row.id,
            date: row.note_date,
            body: row.body,
            location: row.location,
            photos: ids.map(id => `/api/today?media=${id}`),
            photoIds: ids,
            photoUrl: ids.length ? `/api/today?media=${ids[0]}` : null,
            publishedAt: row.published_at,
            updatedAt: row.updated_at,
          };
        }),
      });
    }

    if (!['POST', 'DELETE'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST, DELETE');
      return res.status(405).json({ error: 'Method not allowed.' });
    }
    if (!authorized(req)) return res.status(401).json({ error: 'Enter a valid publishing key.' });

    // One-time, idempotent setup so a note can hold several photos. Called from
    // the admin buttons, so the owner never has to open a SQL console.
    if (req.method === 'POST' && req.body?.action === 'enable-multi-photo') {
      await sql`ALTER TABLE public.site_daily_notes
        ADD COLUMN IF NOT EXISTS photos jsonb NOT NULL DEFAULT '[]'::jsonb`;
      await sql`UPDATE public.site_daily_notes
        SET photos = jsonb_build_array(photo_id)
        WHERE photo_id IS NOT NULL AND jsonb_array_length(photos) = 0`;
      photosColumn = true;
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      const id = typeof req.body?.id === 'string' ? req.body.id : req.query.id;
      if (typeof id !== 'string' || !id) return res.status(400).json({ error: 'Choose a note to delete.' });
      const withPhotos = await supportsPhotos(sql);
      const [removed] = withPhotos
        ? await sql`DELETE FROM public.site_daily_notes WHERE id = ${id} RETURNING photo_id, photos`
        : await sql`DELETE FROM public.site_daily_notes WHERE id = ${id} RETURNING photo_id`;
      const orphaned = photoIds(removed);
      for (const mediaId of orphaned) {
        await sql`DELETE FROM public.site_daily_media WHERE id = ${mediaId}`;
      }
      return res.status(200).json({ ok: true, id });
    }

    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!body.length || body.length > MAX_BODY) {
      return res.status(400).json({ error: `Write between 1 and ${MAX_BODY} characters.` });
    }
    const location = typeof req.body?.location === 'string'
      ? req.body.location.trim().slice(0, MAX_LOCATION)
      : '';
    const noteDate = typeof req.body?.date === 'string' && DATE_KEY.test(req.body.date)
      ? req.body.date
      : manilaToday();
    const removePhoto = req.body?.removePhoto === true;

    const storePhoto = async (upload: { mime?: unknown; bytes?: unknown }) => {
      const mime = upload?.mime;
      const bytes = upload?.bytes;
      if (typeof mime !== 'string' || !Object.hasOwn(PHOTO_TYPES, mime)) {
        return { error: 'Attach a JPG, PNG, WebP, or AVIF photo.' } as const;
      }
      if (typeof bytes !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(bytes) || bytes.length > 4_000_000) {
        return { error: 'Attach a photo up to 3 MB.' } as const;
      }
      if (!Buffer.from(bytes, 'base64').length) {
        return { error: 'That photo could not be read.' } as const;
      }
      const key = randomUUID();
      await sql`
        INSERT INTO public.site_daily_media (id, mime_type, content)
        VALUES (${key}, ${mime}, decode(${bytes}, 'base64'))`;
      return { key } as const;
    };

    let uploadedKey: string | null = null;
    const upload = req.body?.photo;
    if (upload) {
      const stored = await storePhoto(upload);
      if ('error' in stored) return res.status(400).json({ error: stored.error });
      uploadedKey = stored.key;
    }

    const withPhotosColumn = await supportsPhotos(sql);
    const [existing] = withPhotosColumn
      ? await sql`SELECT id, photo_id, photos FROM public.site_daily_notes WHERE note_date = ${noteDate}::date`
      : await sql`SELECT id, photo_id FROM public.site_daily_notes WHERE note_date = ${noteDate}::date`;
    const existingIds = photoIds(existing);

    // `photos` is the full desired list: existing ids to keep, plus new uploads.
    let finalIds: string[];
    const requested = Array.isArray(req.body?.photos) ? req.body.photos.slice(0, MAX_PHOTOS) : null;
    if (requested) {
      finalIds = [];
      for (const entry of requested) {
        if (entry && typeof entry.id === 'string' && MEDIA_KEY.test(entry.id)) {
          finalIds.push(entry.id);
          continue;
        }
        if (entry && (entry.mime || entry.bytes)) {
          const stored = await storePhoto(entry);
          if ('error' in stored) return res.status(400).json({ error: stored.error });
          finalIds.push(stored.key);
        }
      }
    } else if (uploadedKey) {
      finalIds = [uploadedKey];
    } else if (removePhoto) {
      finalIds = [];
    } else {
      finalIds = existingIds;
    }
    finalIds = finalIds.slice(0, MAX_PHOTOS);

    const id = existing?.id ?? randomUUID();
    const withPhotos = withPhotosColumn;

    if (!withPhotos && finalIds.length > 1) {
      return res.status(503).json({
        error: 'This site needs a one-time update before a note can hold more than one photo.',
        needsMultiPhotoSetup: true,
      });
    }

    const [row] = withPhotos
      ? await sql`
          INSERT INTO public.site_daily_notes (id, note_date, body, location, photo_id, photos)
          VALUES (${id}, ${noteDate}::date, ${body}, ${location}, ${finalIds[0] ?? null}, ${JSON.stringify(finalIds)}::jsonb)
          ON CONFLICT (note_date) DO UPDATE
            SET body = EXCLUDED.body,
                location = EXCLUDED.location,
                photo_id = EXCLUDED.photo_id,
                photos = EXCLUDED.photos,
                updated_at = now()
          RETURNING id, to_char(note_date, 'YYYY-MM-DD') AS note_date, body, location,
                    photo_id, photos, published_at, updated_at`
      : await sql`
          INSERT INTO public.site_daily_notes (id, note_date, body, location, photo_id)
          VALUES (${id}, ${noteDate}::date, ${body}, ${location}, ${finalIds[0] ?? null})
          ON CONFLICT (note_date) DO UPDATE
            SET body = EXCLUDED.body,
                location = EXCLUDED.location,
                photo_id = EXCLUDED.photo_id,
                updated_at = now()
          RETURNING id, to_char(note_date, 'YYYY-MM-DD') AS note_date, body, location,
                    photo_id, published_at, updated_at`;

    const kept = new Set(finalIds);
    for (const mediaId of existingIds) {
      if (!kept.has(mediaId)) {
        await sql`DELETE FROM public.site_daily_media WHERE id = ${mediaId}`;
      }
    }

    return res.status(200).json({
      note: {
        id: row.id,
        date: row.note_date,
        body: row.body,
        location: row.location,
        photos: finalIds.map(key => `/api/today?media=${key}`),
        photoIds: finalIds,
        photoUrl: finalIds.length ? `/api/today?media=${finalIds[0]}` : null,
        publishedAt: row.published_at,
        updatedAt: row.updated_at,
      },
    });
  } catch (error) {
    console.error('Daily notes failed', error instanceof Error ? error.message : String(error));
    return res.status(503).json({ error: 'The daily note could not be loaded or saved.' });
  }
}
