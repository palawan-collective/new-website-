import { randomUUID, timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { Request, Response } from 'express';
import type { StoryEntry } from '../src/types/site';
import { discoveryFiles } from '../src/data/discoveryFiles.js';
import { STORY_MEDIA_TYPES } from '../src/data/storyMedia.js';

const documents = {
  'rss.xml': 'application/rss+xml',
  'sitemap.xml': 'application/xml',
  'index.md': 'text/markdown',
} as const;

function serveDocument(res: Response, format: keyof typeof documents, entries?: StoryEntry[]) {
  res.setHeader('Content-Type', documents[format] + '; charset=utf-8');
  return res.status(200).send(discoveryFiles(entries)[format]);
}

const mediaKey = /^[a-f0-9-]{36}$/i;
const storyId = /^[A-Za-z0-9_-]{1,100}$/;
const categories = ['now-data-models', 'merqato-platform', 'solar-offgrid', 'permitting-lgu'];
const illustrations = [
  'sovereign-node', 'laptop-route', 'fingerprint-security', 'hospitality-ledger',
  'compliance-seal', 'ecc-coastal', 'community-compass', 'solar-microgrid',
];

function authorized(req: Request) {
  const header = req.headers.authorization;
  if (!header) return false;
  const actual = Buffer.from(header);
  const secrets = [process.env.STORY_PUBLISH_TOKEN, process.env.STORY_ADMIN_PIN];
  return secrets.some((secret, index) => {
    if (!secret || (index === 0 ? secret.length < 32 : !/^\d{4}$/.test(secret))) return false;
    const expected = Buffer.from(`Bearer ${secret}`);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}

function validMedia(media: StoryEntry['media']) {
  if (media === undefined) return true;
  if (!media || !['image', 'video'].includes(media.kind) || typeof media.alt !== 'string') return false;
  if (media.source?.kind === 'file') return /^[a-f0-9-]{36}\.[a-z0-9]+$/i.test(media.source.key);
  if (media.source?.kind !== 'url' || typeof media.source.url !== 'string') return false;
  return /^https:\/\/[^\s]+$/i.test(media.source.url) || /^\/(?![\/\\])[^\s\\]*$/.test(media.source.url);
}

function validGallery(gallery: StoryEntry['gallery']) {
  if (gallery === undefined) return true;
  if (!Array.isArray(gallery) || gallery.length > 8) return false;
  return gallery.every(item => item && item.kind === 'image' && validMedia(item));
}

function validate(story: StoryEntry, publishing: boolean) {
  return story && typeof story.id === 'string' && storyId.test(story.id) &&
    ['title', 'issueNumber', 'dateLabel', 'isoDate', 'location', 'summary', 'readTime', 'pullQuote']
      .every(key => typeof story[key] === 'string') &&
    /^\d{4}-\d{2}-\d{2}$/.test(story.isoDate) &&
    categories.includes(story.category) && illustrations.includes(story.illustration) &&
    ['Now', 'Platform', 'Field Build'].includes(story.era) &&
    [story.tags, story.paragraphs].every(value => Array.isArray(value) && value.every(item => typeof item === 'string')) &&
    Array.isArray(story.fieldNotes) && story.fieldNotes.every(item => item && typeof item.label === 'string' && typeof item.detail === 'string') &&
    (story.bodyMarkdown === undefined || typeof story.bodyMarkdown === 'string') &&
    (story.technicalMarkdown === undefined || typeof story.technicalMarkdown === 'string') &&
    (story.actionLinks === undefined || (Array.isArray(story.actionLinks) && story.actionLinks.length <= 12 && story.actionLinks.every(l => l && typeof l.label === 'string' && typeof l.url === 'string' && /^https?:\/\/[^\s]+$/i.test(l.url)))) &&
    validMedia(story.media) &&
    validGallery(story.gallery) &&
    (!publishing || Boolean(story.title.trim() && story.summary.trim() && story.paragraphs.some(p => p.trim())));
}

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const requestedFormat = req.query.format;
  const format = req.method === 'GET' && typeof requestedFormat === 'string' && Object.hasOwn(documents, requestedFormat)
    ? requestedFormat as keyof typeof documents
    : undefined;
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl && format) return serveDocument(res, format);
  if (!databaseUrl) return res.status(503).json({ error: 'The story database is not configured.' });
  if ((req.method === 'POST' || req.query.drafts === '1') && !authorized(req)) {
    return res.status(401).json({ error: 'Enter a valid publishing key.' });
  }

  const sql = neon(databaseUrl);
  try {
    if (req.method === 'GET') {
      const media = req.query.media;
      if (media !== undefined) {
        if (typeof media !== 'string' || !mediaKey.test(media)) return res.status(404).end();
        const url = `/api/stories?media=${media}`;
        const [file] = await sql`
          SELECT mime_type, encode(content, 'base64') AS bytes FROM public.site_story_media
          WHERE id = ${media} AND (${authorized(req)} OR EXISTS (
            SELECT 1 FROM public.site_stories WHERE published #>> '{media,source,url}' = ${url}
              OR published->'gallery' @> ${JSON.stringify([{ source: { url } }])}::jsonb
              OR strpos(COALESCE(published->>'bodyMarkdown',''), ${url} || ')') > 0
              OR strpos(COALESCE(published->>'technicalMarkdown',''), ${url} || ')') > 0
          ))`;
        if (!file) return res.status(404).end();
        res.setHeader('Content-Type', file.mime_type);
        return res.status(200).send(Buffer.from(file.bytes, 'base64'));
      }
      const rows = req.query.drafts === '1'
        ? await sql`SELECT draft AS story FROM public.site_stories ORDER BY updated_at DESC`
        : await sql`SELECT published AS story FROM public.site_stories WHERE published IS NOT NULL`;
      const stories = rows.map(row => row.story);
      return format ? serveDocument(res, format, stories) : res.status(200).json({ stories });
    }

    const { action, story, upload } = req.body ?? {};
    if (action === 'inline-image') {
      const bytes=upload?.bytes;
      const mime=upload?.mime;
      if(typeof bytes!=='string'||bytes.length>3600000||!/^[A-Za-z0-9+/]+={0,2}$/.test(bytes)||mime!=='image/webp')return res.status(400).json({error:'Invalid optimized image'});
      const binary=Buffer.from(bytes,'base64');
      if(binary.length<12||binary.toString('ascii',0,4)!=='RIFF'||binary.toString('ascii',8,12)!=='WEBP')return res.status(400).json({error:'Invalid WebP image'});
      const key=randomUUID();
      await sql`INSERT INTO public.site_story_media(id,mime_type,content) VALUES(${key},${mime},decode(${bytes},'base64'))`;
      return res.status(200).json({url:'/api/stories?media='+key});
    }
    if (!['draft', 'publish', 'unpublish'].includes(action) || !validate(story, action === 'publish') ||
        Buffer.byteLength(JSON.stringify(story)) > 1_500_000) {
      return res.status(400).json({ error: 'Check the story title, summary, content, and media.' });
    }
    const draft = { ...story, visible: action === 'unpublish' ? false : story.visible };
    if (action === 'draft') {
      await sql`INSERT INTO public.site_stories (id, draft) VALUES (${draft.id}, ${JSON.stringify(draft)}::jsonb)
        ON CONFLICT (id) DO UPDATE SET draft = EXCLUDED.draft, updated_at = now()`;
      return res.status(200).json({ story: draft });
    }

    if (action === 'publish' && draft.media?.source.kind === 'file') {
      const mime = upload?.mime;
      const bytes = upload?.bytes;
      if (typeof mime !== 'string' || !Object.hasOwn(STORY_MEDIA_TYPES, mime) ||
          !mime.startsWith(draft.media.kind + '/') || typeof bytes !== 'string' ||
          bytes.length > 4_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(bytes) ||
          Buffer.from(bytes, 'base64').length === 0) {
        return res.status(400).json({ error: 'Attach a supported image or video up to 3 MB, or use an HTTPS media URL.' });
      }
      const key = randomUUID();
      draft.media = { ...draft.media, source: { kind: 'url', url: `/api/stories?media=${key}` } };
      draft.visible = true;
      const body = JSON.stringify(draft);
      await sql.transaction([
        sql`INSERT INTO public.site_story_media (id, mime_type, content) VALUES (${key}, ${mime}, decode(${bytes}, 'base64'))`,
        sql`INSERT INTO public.site_stories (id, draft, published) VALUES (${draft.id}, ${body}::jsonb, ${body}::jsonb)
          ON CONFLICT (id) DO UPDATE SET draft = EXCLUDED.draft, published = EXCLUDED.published, updated_at = now()`,
      ]);
      return res.status(200).json({ story: draft });
    }

    draft.visible = action === 'publish';
    const body = JSON.stringify(draft);
    const published = draft.visible ? body : null;
    await sql`INSERT INTO public.site_stories (id, draft, published) VALUES (${draft.id}, ${body}::jsonb, ${published}::jsonb)
      ON CONFLICT (id) DO UPDATE SET draft = EXCLUDED.draft, published = EXCLUDED.published, updated_at = now()`;
    return res.status(200).json({ story: draft });
  } catch {
    if (format) return serveDocument(res, format);
    return res.status(503).json({ error: 'The story database is temporarily unavailable. Your browser copy is still available.' });
  }
}
