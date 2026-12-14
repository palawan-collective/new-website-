import { randomUUID, timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { Request, Response } from 'express';

const MAX_BODY = 4000;
const MAX_LOCATION = 120;
const PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' } as const;
const MEDIA_KEY = /^[a-f0-9-]{36}$/i;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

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
      const rows = await sql`
        SELECT id, to_char(note_date, 'YYYY-MM-DD') AS note_date, body, location,
               photo_id, published_at, updated_at
        FROM public.site_daily_notes
        ORDER BY note_date DESC
        LIMIT ${limit}`;
      return res.status(200).json({
        notes: rows.map(row => ({
          id: row.id,
          date: row.note_date,
          body: row.body,
          location: row.location,
          photoUrl: row.photo_id ? `/api/today?media=${row.photo_id}` : null,
          publishedAt: row.published_at,
          updatedAt: row.updated_at,
        })),
      });
    }

    if (!['POST', 'DELETE'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST, DELETE');
      return res.status(405).json({ error: 'Method not allowed.' });
    }
    if (!authorized(req)) return res.status(401).json({ error: 'Enter a valid publishing key.' });

    if (req.method === 'DELETE') {
      const id = typeof req.body?.id === 'string' ? req.body.id : req.query.id;
      if (typeof id !== 'string' || !id) return res.status(400).json({ error: 'Choose a note to delete.' });
      const [removed] = await sql`
        DELETE FROM public.site_daily_notes WHERE id = ${id} RETURNING photo_id`;
      if (removed?.photo_id) {
        await sql`DELETE FROM public.site_daily_media WHERE id = ${removed.photo_id}`;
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

    let uploadedKey: string | null = null;
    const upload = req.body?.photo;
    if (upload) {
      const mime = upload.mime;
      const bytes = upload.bytes;
      if (typeof mime !== 'string' || !Object.hasOwn(PHOTO_TYPES, mime)) {
        return res.status(400).json({ error: 'Attach a JPG, PNG, WebP, or AVIF photo.' });
      }
      if (typeof bytes !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(bytes) || bytes.length > 4_000_000) {
        return res.status(400).json({ error: 'Attach a photo up to 3 MB.' });
      }
      if (!Buffer.from(bytes, 'base64').length) {
        return res.status(400).json({ error: 'That photo could not be read.' });
      }
      uploadedKey = randomUUID();
      await sql`
        INSERT INTO public.site_daily_media (id, mime_type, content)
        VALUES (${uploadedKey}, ${mime}, decode(${bytes}, 'base64'))`;
    }

    const [existing] = await sql`
      SELECT id, photo_id FROM public.site_daily_notes WHERE note_date = ${noteDate}::date`;
    const finalPhoto = uploadedKey ?? (removePhoto ? null : existing?.photo_id ?? null);
    const id = existing?.id ?? randomUUID();

    const [row] = await sql`
      INSERT INTO public.site_daily_notes (id, note_date, body, location, photo_id)
      VALUES (${id}, ${noteDate}::date, ${body}, ${location}, ${finalPhoto})
      ON CONFLICT (note_date) DO UPDATE
        SET body = EXCLUDED.body,
            location = EXCLUDED.location,
            photo_id = EXCLUDED.photo_id,
            updated_at = now()
      RETURNING id, to_char(note_date, 'YYYY-MM-DD') AS note_date, body, location,
                photo_id, published_at, updated_at`;

    if (existing?.photo_id && existing.photo_id !== finalPhoto) {
      await sql`DELETE FROM public.site_daily_media WHERE id = ${existing.photo_id}`;
    }

    return res.status(200).json({
      note: {
        id: row.id,
        date: row.note_date,
        body: row.body,
        location: row.location,
        photoUrl: row.photo_id ? `/api/today?media=${row.photo_id}` : null,
        publishedAt: row.published_at,
        updatedAt: row.updated_at,
      },
    });
  } catch (error) {
    console.error('Daily notes failed', error instanceof Error ? error.message : String(error));
    return res.status(503).json({ error: 'The daily note could not be loaded or saved.' });
  }
}
