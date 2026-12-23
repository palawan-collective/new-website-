// Cloudflare Worker that serves merqato.digital: the static site from ./dist,
// and the four small APIs from D1 (text) and R2 (photo bytes).
//
// It replaces the Vercel functions and the Neon database with the same
// behaviour, so the frontend needs no changes.

import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { discoveryFiles } from '../src/data/discoveryFiles';
import { STORY_MEDIA_TYPES } from '../src/data/storyMedia';
import { workflowTasks } from '../src/data/workflowInquiry';
import {
  DISCOVERY_TYPES,
  jwksJson,
  publicOrigin,
  securityTxt,
  serveDiscovery,
  toolsJson,
} from './agentFiles';
import { adminTools, listLiveTools, publicTools } from './registry';
import { previewTool, toolsPage } from './toolsPages';

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  DB: any;
  MEDIA: any;
  INQUIRY_EMAIL?: {
    send: (message: {
      to: string | { email: string; name?: string };
      from: string | { email: string; name?: string };
      replyTo?: string | { email: string; name?: string };
      subject: string;
      text?: string;
      html?: string;
    }) => Promise<{ messageId: string }>;
  };
  STORY_PUBLISH_TOKEN?: string;
  STORY_ADMIN_PIN?: string;
  /** Base64url (or raw JSON) P-256 private JWK used to sign /tools.json. */
  TOOLS_SIGNING_JWK?: string;
  /** Optional stable key id published in JWKS and the JWS header. */
  TOOLS_SIGNING_KID?: string;
}

const MAX_BODY = 4000;
const MAX_LOCATION = 120;
const MAX_PHOTOS = 6;
const photoId = /^[a-f0-9-]{36}$/i;
const dateKey = /^\d{4}-\d{2}-\d{2}$/;
const storyIdPattern = /^[A-Za-z0-9_-]{1,100}$/;
const categories = ['now-data-models', 'merqato-platform', 'solar-offgrid', 'permitting-lgu'];
const illustrations = [
  'sovereign-node', 'laptop-route', 'fingerprint-security', 'hospitality-ledger',
  'compliance-seal', 'ecc-coastal', 'community-compass', 'solar-microgrid',
];
const documents = {
  'rss.xml': 'application/rss+xml',
  'sitemap.xml': 'application/xml',
  'index.md': 'text/markdown',
} as const;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const empty = (status: number) => new Response(null, { status });

function authorized(request: Request, env: Env) {
  const header = request.headers.get('authorization');
  if (!header) return false;
  const actual = Buffer.from(header);
  return [env.STORY_PUBLISH_TOKEN, env.STORY_ADMIN_PIN].some((secret, index) => {
    if (!secret || (index === 0 ? secret.length < 32 : !/^\d{4}$/.test(secret))) return false;
    const expected = Buffer.from(`Bearer ${secret}`);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}

function manilaToday() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());
}

async function readJson(request: Request): Promise<any> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function base64ToBytes(value: unknown, limit: number) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length > limit) return null;
  const binary = Buffer.from(value, 'base64');
  return binary.length ? new Uint8Array(binary) : null;
}

async function putMedia(env: Env, id: string, owner: string, mime: string, bytes: Uint8Array) {
  await env.MEDIA.put(`m/${id}`, bytes, { httpMetadata: { contentType: mime } });
  await env.DB.prepare('INSERT OR REPLACE INTO site_media (id, owner, mime_type, bytes) VALUES (?, ?, ?, ?)')
    .bind(id, owner, mime, bytes.length)
    .run();
  return `/api/${owner === 'gallery' ? 'gallery?photo=' : owner === 'story' ? 'stories?media=' : 'today?media='}${id}`;
}

async function getMedia(env: Env, id: string) {
  const object = await env.MEDIA.get(`m/${id}`);
  if (!object) return null;
  const mime = (object.httpMetadata?.contentType as string) ?? 'application/octet-stream';
  return new Response(object.body, {
    headers: {
      'Content-Type': mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function dropMedia(env: Env, ids: string[]) {
  for (const id of ids) {
    if (!id) continue;
    await env.MEDIA.delete(`m/${id}`);
    await env.DB.prepare('DELETE FROM site_media WHERE id = ?').bind(id).run();
  }
}

function idsOf(stored: unknown): string[] {
  if (typeof stored !== 'string' || !stored.length) return [];
  return stored.split(',').map((id) => id.trim()).filter((id) => photoId.test(id));
}

/* ---------------------------------------------------------------- daily notes */

async function today(request: Request, env: Env, url: URL) {
  const method = request.method;
  if (method === 'GET') {
    const media = url.searchParams.get('media');
    if (media !== null) {
      if (!photoId.test(media)) return empty(404);
      return (await getMedia(env, media)) ?? empty(404);
    }
    const requested = Number(url.searchParams.get('limit'));
    const limit = Number.isFinite(requested) && requested > 0 ? Math.min(Math.floor(requested), 60) : 14;
    const { results } = await env.DB.prepare(
      `SELECT id, note_date, body, location, photo_id, published_at, updated_at
       FROM site_daily_notes ORDER BY note_date DESC LIMIT ?`,
    ).bind(limit).all();
    return json({
      notes: (results ?? []).map((row: any) => {
        const ids = idsOf(row.photo_id);
        return {
          id: row.id,
          date: row.note_date,
          body: row.body,
          location: row.location,
          photos: ids.map((id) => `/api/today?media=${id}`),
          photoIds: ids,
          photoUrl: ids.length ? `/api/today?media=${ids[0]}` : null,
          publishedAt: row.published_at,
          updatedAt: row.updated_at,
        };
      }),
    });
  }

  if (!['POST', 'DELETE'].includes(method)) return json({ error: 'Method not allowed.' }, 405);
  if (!authorized(request, env)) return json({ error: 'Enter a valid publishing key.' }, 401);

  if (method === 'DELETE') {
    const body = await readJson(request);
    const id = typeof body?.id === 'string' ? body.id : url.searchParams.get('id');
    if (!id) return json({ error: 'Choose a note to delete.' }, 400);
    const row = await env.DB.prepare('SELECT photo_id FROM site_daily_notes WHERE id = ?').bind(id).first();
    await env.DB.prepare('DELETE FROM site_daily_notes WHERE id = ?').bind(id).run();
    await dropMedia(env, idsOf(row?.photo_id));
    return json({ ok: true, id });
  }

  const body = await readJson(request);
  const text = typeof body?.body === 'string' ? body.body.trim() : '';
  if (!text.length || text.length > MAX_BODY) {
    return json({ error: `Write between 1 and ${MAX_BODY} characters.` }, 400);
  }
  const location = typeof body?.location === 'string' ? body.location.trim().slice(0, MAX_LOCATION) : '';
  const noteDate = typeof body?.date === 'string' && dateKey.test(body.date) ? body.date : manilaToday();

  const storePhoto = async (upload: any) => {
    if (typeof upload?.mime !== 'string' || !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(upload.mime)) {
      return { error: 'Attach a JPG, PNG, WebP, or AVIF photo.' } as const;
    }
    const bytes = base64ToBytes(upload?.bytes, 4_000_000);
    if (!bytes) return { error: 'Attach a photo up to 3 MB.' } as const;
    const key = randomUUID();
    await putMedia(env, key, 'daily', upload.mime, bytes);
    return { key } as const;
  };

  let uploadedKey: string | null = null;
  if (body?.photo) {
    const stored = await storePhoto(body.photo);
    if ('error' in stored) return json({ error: stored.error }, 400);
    uploadedKey = stored.key;
  }

  const existing = await env.DB.prepare('SELECT id, note_date, body, location, photo_id, published_at, updated_at FROM site_daily_notes WHERE note_date = ?')
    .bind(noteDate)
    .first();
  const existingIds = idsOf(existing?.photo_id);

  let finalIds: string[];
  if (Array.isArray(body?.photos)) {
    finalIds = [];
    for (const entry of body.photos.slice(0, MAX_PHOTOS)) {
      if (entry && typeof entry.id === 'string' && photoId.test(entry.id)) {
        finalIds.push(entry.id);
        continue;
      }
      if (entry && (entry.mime || entry.bytes)) {
        const stored = await storePhoto(entry);
        if ('error' in stored) return json({ error: stored.error }, 400);
        finalIds.push(stored.key);
      }
    }
  } else if (uploadedKey) {
    finalIds = [uploadedKey];
  } else if (body?.removePhoto === true) {
    finalIds = [];
  } else {
    finalIds = existingIds;
  }
  finalIds = [...new Set(finalIds)].slice(0, MAX_PHOTOS);

  const id = existing?.id ?? randomUUID();
  const stored = finalIds.length ? finalIds.join(',') : null;
  await env.DB.prepare(
    `INSERT INTO site_daily_notes (id, note_date, body, location, photo_id)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (note_date) DO UPDATE SET
       body = excluded.body, location = excluded.location,
       photo_id = excluded.photo_id, updated_at = datetime('now')`,
  ).bind(id, noteDate, text, location, stored).run();

  const row = await env.DB.prepare('SELECT id, note_date, body, location, photo_id, published_at, updated_at FROM site_daily_notes WHERE note_date = ?')
    .bind(noteDate)
    .first();

  const kept = new Set(finalIds);
  await dropMedia(env, existingIds.filter((mediaId) => !kept.has(mediaId)));

  return json({
    note: {
      id: row.id,
      date: row.note_date,
      body: row.body,
      location: row.location,
      photos: finalIds.map((mediaId) => `/api/today?media=${mediaId}`),
      photoIds: finalIds,
      photoUrl: finalIds.length ? `/api/today?media=${finalIds[0]}` : null,
      publishedAt: row.published_at,
      updatedAt: row.updated_at,
    },
  });
}

/* ------------------------------------------------------------------- gallery */

async function gallery(request: Request, env: Env, url: URL) {
  const method = request.method;
  const admin = authorized(request, env);
  const wantsAdmin = url.searchParams.get('admin') === '1';

  if (method === 'GET') {
    const photo = url.searchParams.get('photo');
    if (photo !== null) {
      if (!photoId.test(photo)) return empty(404);
      if (!admin && !wantsAdmin) {
        const row = await env.DB.prepare('SELECT id FROM site_gallery_photos WHERE id = ? AND enabled = 1').bind(photo).first();
        if (!row) return empty(404);
      }
      return (await getMedia(env, photo)) ?? empty(404);
    }
    const { results } = await env.DB.prepare(
      `SELECT id, caption, collection, enabled, featured, position FROM site_gallery_photos
       ${admin && wantsAdmin ? '' : 'WHERE enabled = 1'} ORDER BY position, id`,
    ).all();
    return json({
      images: (results ?? []).map((row: any) => ({
        ...row,
        enabled: Boolean(row.enabled),
        featured: Boolean(row.featured),
        src: '/api/gallery?photo=' + row.id,
        fullSrc: '/api/gallery?photo=' + row.id + '&full=1',
      })),
    });
  }

  if (!admin && method !== 'GET') return json({ error: 'Admin authorization required.' }, 401);
  const body = await readJson(request);

  if (method === 'DELETE') {
    const id = typeof body?.id === 'string' ? body.id : url.searchParams.get('id');
    if (!id || !photoId.test(id)) return json({ error: 'Invalid photo ID.' }, 400);
    await env.DB.prepare('DELETE FROM site_gallery_photos WHERE id = ?').bind(id).run();
    await dropMedia(env, [id]);
    return json({ ok: true });
  }

  if (method === 'POST' && body?.action === 'update') {
    const id = body?.id;
    if (typeof id !== 'string' || !photoId.test(id)) return json({ error: 'Invalid photo ID.' }, 400);
    await env.DB.prepare(
      'UPDATE site_gallery_photos SET caption = ?, collection = ?, enabled = ?, featured = ?, position = ? WHERE id = ?',
    )
      .bind(
        String(body?.caption ?? '').slice(0, 500),
        String(body?.collection ?? '').slice(0, 100),
        body?.enabled === false ? 0 : 1,
        body?.featured ? 1 : 0,
        Number(body?.position) || 0,
        id,
      )
      .run();
    return json({ ok: true });
  }

  const id = randomUUID();
  const photo = base64ToBytes(body?.photo, 3_000_000);
  if (!photo) return json({ error: 'Invalid or oversized WebP photo.' }, 400);
  await putMedia(env, id, 'gallery', 'image/webp', photo);
  const position = await env.DB.prepare('SELECT COALESCE(MAX(position), 0) + 1 AS next FROM site_gallery_photos').first();
  await env.DB.prepare(
    'INSERT INTO site_gallery_photos (id, caption, collection, position) VALUES (?, ?, ?, ?)',
  )
    .bind(id, String(body?.caption ?? '').slice(0, 500), String(body?.collection ?? '').slice(0, 100), Number(position?.next) || 1)
    .run();
  return json({ ok: true, id });
}

/* ------------------------------------------------------------------- stories */

function validMedia(media: any) {
  if (media === undefined) return true;
  if (!media || !['image', 'video'].includes(media.kind) || typeof media.alt !== 'string') return false;
  if (media.source?.kind === 'file') return /^[a-f0-9-]{36}\.[a-z0-9]+$/i.test(media.source.key);
  if (media.source?.kind !== 'url' || typeof media.source.url !== 'string') return false;
  return /^https:\/\/[^\s]+$/i.test(media.source.url) || /^\/(?![\/\\])[^\s\\]*$/.test(media.source.url);
}

function validGallery(gallery: any) {
  if (gallery === undefined) return true;
  if (!Array.isArray(gallery) || gallery.length > 8) return false;
  return gallery.every((item) => item && item.kind === 'image' && validMedia(item));
}

function validStory(story: any, publishing: boolean) {
  const problems: string[] = [];
  if (!story || typeof story !== 'object') return ['story'];
  if (typeof story.id !== 'string' || !storyIdPattern.test(story.id)) problems.push('id');
  for (const key of ['title', 'issueNumber', 'dateLabel', 'isoDate', 'location', 'summary', 'readTime', 'pullQuote']) {
    if (typeof story[key] !== 'string') problems.push(key);
  }
  if (typeof story.isoDate === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(story.isoDate)) problems.push('isoDate');
  if (!categories.includes(story.category)) problems.push('category');
  if (!illustrations.includes(story.illustration)) problems.push('illustration');
  if (!['Now', 'Platform', 'Field Build'].includes(story.era)) problems.push('era');
  for (const key of ['tags', 'paragraphs']) {
    if (!Array.isArray(story[key]) || !story[key].every((item: unknown) => typeof item === 'string')) problems.push(key);
  }
  if (!Array.isArray(story.fieldNotes) || !story.fieldNotes.every((item: any) => item && typeof item.label === 'string' && typeof item.detail === 'string')) {
    problems.push('fieldNotes');
  }
  if (story.bodyMarkdown !== undefined && typeof story.bodyMarkdown !== 'string') problems.push('bodyMarkdown');
  if (story.technicalMarkdown !== undefined && typeof story.technicalMarkdown !== 'string') problems.push('technicalMarkdown');
  if (story.actionLinks !== undefined && (!Array.isArray(story.actionLinks) || story.actionLinks.length > 12 ||
      !story.actionLinks.every((link: any) => link && typeof link.label === 'string' && typeof link.url === 'string' && /^https?:\/\/[^\s]+$/i.test(link.url)))) {
    problems.push('actionLinks');
  }
  if (!validMedia(story.media)) problems.push('media');
  if (!validGallery(story.gallery)) problems.push('gallery');
  if (publishing && !(story.title?.trim() && story.summary?.trim() && story.paragraphs?.some((p: string) => p.trim()))) {
    problems.push('content');
  }
  return problems;
}

async function serveDocument(format: keyof typeof documents, entries?: any[], env?: Env) {
  const tools = env ? await listLiveTools(env) : [];
  return new Response(discoveryFiles(entries as any, tools)[format], {
    status: 200,
    headers: { 'Content-Type': documents[format] + '; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

async function stories(request: Request, env: Env, url: URL) {
  if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
  const requestedFormat = url.searchParams.get('format');
  const format = request.method === 'GET' && requestedFormat && Object.hasOwn(documents, requestedFormat)
    ? (requestedFormat as keyof typeof documents)
    : undefined;
  const admin = authorized(request, env);
  if ((request.method === 'POST' || url.searchParams.get('drafts') === '1') && !admin) {
    return json({ error: 'Enter a valid publishing key.' }, 401);
  }

  if (request.method === 'GET') {
    const media = url.searchParams.get('media');
    if (media !== null) {
      if (!photoId.test(media)) return empty(404);
      if (!admin) {
        const url_ = `/api/stories?media=${media}`;
        const rows = await env.DB.prepare('SELECT published FROM site_stories WHERE published IS NOT NULL').all();
        const referenced = (rows.results ?? []).some((row: any) => {
          const story = JSON.parse(row.published);
          return story?.media?.source?.url === url_ ||
            (Array.isArray(story?.gallery) && story.gallery.some((item: any) => item?.source?.url === url_)) ||
            String(story?.bodyMarkdown ?? '').includes(url_ + ')') ||
            String(story?.technicalMarkdown ?? '').includes(url_ + ')');
        });
        if (!referenced) return empty(404);
      }
      return (await getMedia(env, media)) ?? empty(404);
    }

    const drafts = url.searchParams.get('drafts') === '1';
    const { results } = await env.DB.prepare(
      drafts
        ? 'SELECT draft AS story FROM site_stories ORDER BY updated_at DESC'
        : 'SELECT published AS story FROM site_stories WHERE published IS NOT NULL ORDER BY updated_at DESC',
    ).all();
    const list = (results ?? []).map((row: any) => JSON.parse(row.story));
    if (format) return serveDocument(format, list, env);
    return json({ stories: list });
  }

  const body = await readJson(request);
  const { action, story, upload } = body ?? {};

  if (action === 'inline-image') {
    if (upload?.mime !== 'image/webp') return json({ error: 'Invalid optimized image' }, 400);
    const bytes = base64ToBytes(upload?.bytes, 3_600_000);
    if (!bytes) return json({ error: 'Invalid optimized image' }, 400);
    if (bytes.length < 12 || Buffer.from(bytes.slice(0, 4)).toString('ascii') !== 'RIFF') {
      return json({ error: 'Invalid WebP image' }, 400);
    }
    const key = randomUUID();
    await putMedia(env, key, 'story', 'image/webp', bytes);
    return json({ url: '/api/stories?media=' + key });
  }

  // Any story media type, kept in its original format. Used when moving an
  // existing story in from another host without re-encoding its pictures.
  if (action === 'import-media') {
    const mime = upload?.mime;
    if (typeof mime !== 'string' || !Object.hasOwn(STORY_MEDIA_TYPES, mime)) {
      return json({ error: 'Unsupported media type.' }, 400);
    }
    const bytes = base64ToBytes(upload?.bytes, 4_000_000);
    if (!bytes) return json({ error: 'Media is empty or larger than 3 MB.' }, 400);
    const key = randomUUID();
    await putMedia(env, key, 'story', mime, bytes);
    return json({ url: '/api/stories?media=' + key });
  }

  // Move a daily note into Field Notes as a published story. Its photos are
  // copied into story-owned media so the story keeps working after the note is
  // removed; the note row is deleted unless removeNote is explicitly false.
  if (action === 'promote-note') {
    const noteId = typeof body?.noteId === 'string' ? body.noteId : '';
    const note = noteId
      ? await env.DB.prepare('SELECT id, note_date, body, location, photo_id FROM site_daily_notes WHERE id = ?').bind(noteId).first()
      : null;
    if (!note) return json({ error: 'That daily note was not found.' }, 404);

    const incoming = body?.story && typeof body.story === 'object' ? body.story : {};
    const isoDate = dateKey.test(String(incoming.isoDate ?? '')) ? incoming.isoDate : manilaToday();
    const photoIds = idsOf(note.photo_id);
    const alt = typeof incoming.mediaAlt === 'string' && incoming.mediaAlt.trim()
      ? incoming.mediaAlt.trim()
      : `Photograph from the daily note, ${note.location || 'Palawan'}`;
    const photo = (id: string) => ({ kind: 'image', alt, source: { kind: 'url', url: `/api/stories?media=${id}` } });
    const candidate = {
      ...incoming,
      isoDate,
      visible: true,
      media: photoIds.length ? photo(photoIds[0]) : undefined,
      gallery: photoIds.length > 1 ? photoIds.slice(1).map(photo) : undefined,
    };
    const problems = validStory(candidate, true);
    if (problems.length || JSON.stringify(candidate).length > 1_500_000) {
      return json({
        error: 'Check the story title, summary, content, and media.',
        problems: problems.length ? problems : ['size'],
      }, 400);
    }

    const copied: string[] = [];
    for (const sourceId of photoIds) {
      const object = await env.MEDIA.get(`m/${sourceId}`);
      if (!object) continue;
      const mime = (object.httpMetadata?.contentType as string) ?? 'image/webp';
      const bytes = new Uint8Array(await object.arrayBuffer());
      copied.push(await putMedia(env, randomUUID(), 'story', mime, bytes));
    }
    const story = {
      ...candidate,
      media: copied.length ? { kind: 'image', alt, source: { kind: 'url', url: copied[0] } } : undefined,
      gallery: copied.length > 1
        ? copied.slice(1).map((url) => ({ kind: 'image', alt, source: { kind: 'url', url } }))
        : undefined,
      visible: true,
    };
    const payload = JSON.stringify(story);
    await env.DB.prepare(
      `INSERT INTO site_stories (id, draft, published, updated_at) VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT (id) DO UPDATE SET draft = excluded.draft, published = excluded.published, updated_at = datetime('now')`,
    ).bind(story.id, payload, payload).run();

    const removeNote = body?.removeNote !== false;
    if (removeNote) {
      await env.DB.prepare('DELETE FROM site_daily_notes WHERE id = ?').bind(note.id).run();
      await dropMedia(env, photoIds);
    }
    return json({ story, noteRemoved: removeNote });
  }

  const problems = ['draft', 'publish', 'unpublish'].includes(action) ? validStory(story, action === 'publish') : ['action'];
  if (problems.length || JSON.stringify(story).length > 1_500_000) {
    return json({
      error: 'Check the story title, summary, content, and media.',
      problems: problems.length ? problems : ['size'],
    }, 400);
  }

  const draft = { ...story, visible: action === 'unpublish' ? false : story.visible };
  let uploaded: { key: string; mime: string; bytes: Uint8Array } | null = null;

  if (action === 'publish' && draft.media?.source?.kind === 'file') {
    const mime = upload?.mime;
    if (typeof mime !== 'string' || !Object.hasOwn(STORY_MEDIA_TYPES, mime) ||
        !mime.startsWith(String(draft.media.kind) + '/')) {
      return json({ error: 'Attach a supported image or video up to 3 MB, or use an HTTPS media URL.' }, 400);
    }
    const bytes = base64ToBytes(upload?.bytes, 4_000_000);
    if (!bytes) return json({ error: 'Attach a supported image or video up to 3 MB, or use an HTTPS media URL.' }, 400);
    const key = randomUUID();
    draft.media = { ...draft.media, source: { kind: 'url', url: `/api/stories?media=${key}` } };
    draft.visible = true;
    uploaded = { key, mime, bytes };
  }

  if (action !== 'draft') draft.visible = action === 'publish';
  const payload = JSON.stringify(draft);
  const published = draft.visible ? payload : null;

  await env.DB.prepare(
    `INSERT INTO site_stories (id, draft, published) VALUES (?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET draft = excluded.draft, published = excluded.published, updated_at = datetime('now')`,
  ).bind(draft.id, payload, published).run();

  if (uploaded) await putMedia(env, uploaded.key, 'story', uploaded.mime, uploaded.bytes);

  return json({ story: draft });
}

/* --------------------------------------------------------------- site config */

const configSections = ['header', 'clock', 'timeline', 'techStack', 'gallery', 'footer'];

async function siteConfig(request: Request, env: Env) {
  if (!['GET', 'POST'].includes(request.method)) return empty(405);
  if (request.method === 'POST' && !authorized(request, env)) {
    return json({ error: 'Admin authorization required' }, 401);
  }
  if (request.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, content FROM site_configuration').all();
    const config: Record<string, unknown> = {};
    for (const row of results ?? []) config[row.id as string] = JSON.parse(row.content as string);
    return json({ config });
  }

  const patch = (await readJson(request))?.config;
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return json({ error: 'Invalid configuration' }, 400);
  const entries = Object.entries(patch);
  if (!entries.length || entries.some(([key, value]) => !configSections.includes(key) || !value || typeof value !== 'object' || Array.isArray(value))) {
    return json({ error: 'Invalid section' }, 400);
  }
  if (JSON.stringify(patch).length > 3_500_000) return json({ error: 'Configuration too large' }, 413);

  const statements = entries.map(([id, value]) => {
    const cleaned = id === 'gallery'
      ? { kicker: (value as any).kicker, heading: (value as any).heading, images: [] }
      : value;
    return env.DB.prepare(
      `INSERT INTO site_configuration (id, content) VALUES (?, ?)
       ON CONFLICT (id) DO UPDATE SET content = excluded.content, updated_at = datetime('now')`,
    ).bind(id, JSON.stringify(cleaned));
  });
  await env.DB.batch(statements);
  return json({ ok: true });
}

/* ---------------------------------------------------------- workflow inquiries */

const workflowTaskLabels = new Map(workflowTasks.map((task) => [task.id, task.label]));

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(value: unknown, limit: number) {
  return typeof value === 'string'
    ? value.replace(/\r\n?/g, '\n').split('\u0000').join('').trim().slice(0, limit)
    : '';
}

async function workflowInquiry(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(declared) && declared > 20_000) return json({ error: 'Request too large.' }, 413);
  const body = await readJson(request);

  // Honeypot: real visitors never see or fill this field. Answer as if sent.
  if (cleanText(body?.website, 200)) return json({ ok: true, id: 'ignored' });

  const rawTasks = Array.isArray(body?.tasks)
    ? body.tasks
    : (typeof body?.task === 'string' ? [body.task] : []);
  const taskIds: string[] = Array.from(new Set<string>(
    (rawTasks as unknown[])
      .map((value: unknown) => cleanText(value, 60))
      .filter((value: string) => workflowTaskLabels.has(value)),
  ));
  const taskLabels = taskIds.map((value) => workflowTaskLabels.get(value)!).join(', ');
  if (!taskIds.length) return json({ error: 'Pick at least one task so we know where to start.' }, 400);

  const description = cleanText(body?.description, 2000);
  const name = cleanText(body?.name, 120);
  const email = cleanText(body?.email, 254).toLowerCase();
  const whatsapp = cleanText(body?.whatsapp, 40);

  if (description.length < 2) return json({ error: 'Add a short sentence about what you want to hand off.' }, 400);
  if (!name) return json({ error: 'Add your name so we know who we’re replying to.' }, 400);
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return json({ error: 'Check the email address.' }, 400);
  if (whatsapp && (!/^[+\d][\d\s().-]{5,29}$/.test(whatsapp) || whatsapp.replace(/\D/g, '').length < 6)) {
    return json({ error: 'Check the WhatsApp number, or leave it blank.' }, 400);
  }

  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
  const ipHash = createHash('sha256').update(ip).digest('hex').slice(0, 32);
  const recent = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM site_inquiries WHERE ip_hash = ? AND created_at > datetime('now', '-10 minutes')`,
  ).bind(ipHash).first();
  if (Number(recent?.n ?? 0) >= 5) {
    return json({ error: 'Too many requests. Please try again in a few minutes or email us directly.' }, 429);
  }

  const task = taskIds.join(',');
  const id = randomUUID();
  await env.DB.prepare(
    `INSERT INTO site_inquiries (id, task, task_label, description, name, email, whatsapp, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, task, taskLabels, description, name, email, whatsapp, ipHash).run();

  const submittedAt = new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
  }).format(new Date());
  const whatsappDigits = whatsapp.replace(/\D/g, '');
  const whatsappLink = whatsapp && whatsappDigits.length >= 6 ? `https://wa.me/${whatsappDigits}` : '';
  const subject = `Workflow inquiry: ${taskIds.length > 1 ? `${taskIds.length} tasks` : taskLabels} — ${name}`;
  const text = [
    'New workflow inquiry from the merqato.digital website.',
    '',
    taskIds.length > 1 ? 'Tasks:' : 'Task:',
    ...taskIds.map((value) => `- ${workflowTaskLabels.get(value)} (${value})`),
    'What they want:',
    description,
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `WhatsApp: ${whatsapp || 'Not provided'}${whatsappLink ? ` (${whatsappLink})` : ''}`,
    '',
    `Reply directly to this email to answer ${name} at ${email}.`,
    `Submitted: ${submittedAt} (Asia/Manila)`,
    `Reference: ${id}`,
  ].join('\n');

  const row = (label: string, value: string, href?: string) => `
    <tr>
      <td style="padding:8px 16px 8px 0;vertical-align:top;white-space:nowrap;font:600 12px/1.5 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#785820;">${escapeHtml(label)}</td>
      <td style="padding:8px 0;vertical-align:top;font:400 15px/1.6 Georgia,serif;color:#161513;">${href ? `<a href="${escapeHtml(href)}" style="color:#B00017;">${escapeHtml(value)}</a>` : escapeHtml(value).replace(/\n/g, '<br>')}</td>
    </tr>`;
  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#F5F0E6;">
  <div style="max-width:640px;margin:0 auto;padding:24px 16px;">
    <div style="background:#F5F0E6;border:1px solid #D4CBB8;border-radius:12px;overflow:hidden;">
      <div style="height:4px;background:#D6001C;"></div>
      <div style="padding:24px 24px 8px;">
        <p style="margin:0 0 6px;font:600 11px/1.4 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#785820;">MerQato Digital · Workflow inquiry</p>
        <h1 style="margin:0 0 10px;font:600 28px/1.15 Georgia,serif;color:#161513;">${escapeHtml(taskIds.length > 1 ? `${taskIds.length} tasks to hand off` : taskLabels)}</h1>
        <p style="margin:0 0 16px;font:400 14px/1.5 Arial,sans-serif;color:#5A5347;">${taskIds.map((value) => `<span style="display:inline-block;margin:0 6px 6px 0;padding:4px 10px;border:1px solid #D4CBB8;border-radius:999px;background:#FBF7EF;color:#161513;">${escapeHtml(workflowTaskLabels.get(value)!)}</span>`).join('')}</p>
        <div style="padding:14px 16px;border-left:3px solid #D6001C;background:#FBECEE;border-radius:0 6px 6px 0;font:400 16px/1.65 Georgia,serif;color:#161513;white-space:pre-wrap;">${escapeHtml(description)}</div>
      </div>
      <div style="padding:12px 24px 20px;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
          ${row('Name', name)}
          ${row('Email', email, `mailto:${email}`)}
          ${row('WhatsApp', whatsapp || 'Not provided', whatsappLink || undefined)}
        </table>
        <p style="margin:14px 0 0;font:400 13px/1.6 Arial,sans-serif;color:#5A5347;">Reply to this email to answer ${escapeHtml(name)} directly at ${escapeHtml(email)}. Submitted ${escapeHtml(submittedAt)} (Asia/Manila).</p>
      </div>
    </div>
    <p style="margin:12px 0 0;text-align:center;font:400 11px/1.5 Arial,sans-serif;color:#8A8172;">Sent from merqato.digital for agent@merqato.digital · Ref ${escapeHtml(id)}</p>
  </div>
</body></html>`;

  let emailed = false;
  let emailError = '';
  try {
    if (!env.INQUIRY_EMAIL) throw new Error('INQUIRY_EMAIL binding is not configured.');
    await env.INQUIRY_EMAIL.send({
      to: 'merqato.digital@gmail.com',
      from: { email: 'website@merqato.digital', name: 'MerQato Digital Website' },
      replyTo: { email, name },
      subject,
      text,
      html,
    });
    emailed = true;
  } catch (error) {
    emailError = error instanceof Error ? `${(error as any).code ?? ''} ${error.message}`.trim() : String(error);
    console.error('workflow inquiry email failed', emailError);
  }

  await env.DB.prepare('UPDATE site_inquiries SET emailed = ? WHERE id = ?').bind(emailed ? 1 : 0, id).run();
  if (!emailed) {
    return json({ error: 'Your request was saved, but the email notification failed. Please email agent@merqato.digital directly so we see it right away.' }, 502);
  }
  return json({ ok: true, id });
}

/* -------------------------------------------------------------------- router */

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/today') return await today(request, env, url);
      if (url.pathname === '/api/gallery') return await gallery(request, env, url);
      if (url.pathname === '/api/stories') return await stories(request, env, url);
      if (url.pathname === '/api/site-config') return await siteConfig(request, env);
      if (url.pathname === '/api/workflow-inquiry') return await workflowInquiry(request, env);
      if (url.pathname === '/api/admin/tools/preview') {
        if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
        if (!authorized(request, env)) return json({ error: 'Enter a valid publishing key.' }, 401);
        return await previewTool(request, url);
      }
      if (url.pathname === '/api/admin/tools') {
        if (!authorized(request, env)) return json({ error: 'Enter a valid publishing key.' }, 401);
        return await adminTools(request, env, url);
      }
      if (url.pathname === '/api/tools') {
        if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
        return await publicTools(env, publicOrigin(url));
      }
      if (url.pathname.startsWith('/api/')) return json({ error: 'Not found.' }, 404);

      // Registry-generated public pages (/tools/, /tools/<slug>/, /solutions/…).
      const page = await toolsPage(request, env, url);
      if (page) return page;

      // Agent & discovery files, generated from D1 on every request.
      if (Object.hasOwn(DISCOVERY_TYPES, url.pathname)) {
        if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
        const response = await serveDiscovery(env, url.pathname, publicOrigin(url));
        if (response) {
          return request.method === 'HEAD'
            ? new Response(null, { status: response.status, headers: response.headers })
            : response;
        }
      }
      if (url.pathname === '/tools.json') {
        if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
        const response = await toolsJson(env, url);
        return request.method === 'HEAD'
          ? new Response(null, { status: response.status, headers: response.headers })
          : response;
      }
      if (url.pathname === '/.well-known/jwks.json') {
        if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
        const response = await jwksJson(env);
        return request.method === 'HEAD'
          ? new Response(null, { status: response.status, headers: response.headers })
          : response;
      }
      if (url.pathname === '/.well-known/security.txt') {
        if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
        const response = securityTxt(url);
        return request.method === 'HEAD'
          ? new Response(null, { status: response.status, headers: response.headers })
          : response;
      }
      if (url.pathname.startsWith('/.well-known/')) return json({ error: 'Not found.' }, 404);
    } catch (error) {
      console.error('api failed', url.pathname, error instanceof Error ? error.message : String(error));
      return json({ error: 'The service is temporarily unavailable.' }, 503);
    }
    return env.ASSETS.fetch(request);
  },
};
