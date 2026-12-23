// Tool registry helpers for the Worker: D1 reads/writes, admin actions and
// the safe server-side "draft from URL" metadata fetch.
//
// Everything written through the admin API is normalized server-side. Drafts
// never reach public pages or agent files until an authorized admin publishes
// them, and every action appends to tool_change_log.

import { randomUUID } from 'node:crypto';
import {
  emptyTool,
  isValidToolSlug,
  normalizeTool,
  publishProblems,
  slugifyToolName,
  type AdminToolRow,
  type ToolChangeEntry,
  type ToolKind,
  type ToolRecord,
  type ToolStatus,
} from '../src/data/tools';
import { buildToolsManifest } from '../src/data/toolsManifest';

export interface RegistryEnv {
  DB: any;
  [key: string]: any;
}

class ToolError extends Error {
  status: number;
  problems?: string[];

  constructor(status: number, message: string, problems?: string[]) {
    super(message);
    this.status = status;
    this.problems = problems;
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function manilaToday(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());
}

function cleanPlain(value: unknown, limit: number): string {
  return typeof value === 'string'
    ? value.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').trim().slice(0, limit)
    : '';
}

export function parseToolRecord(value: unknown): ToolRecord | null {
  if (typeof value !== 'string' || !value) return null;
  try {
    return normalizeTool(JSON.parse(value));
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ reads */

/** Live published tools, ready for public pages and agent files. */
export async function listLiveTools(env: RegistryEnv): Promise<ToolRecord[]> {
  const { results } = await env.DB.prepare(
    "SELECT published FROM tools WHERE status = 'live' AND published IS NOT NULL",
  ).all();
  const records: ToolRecord[] = [];
  for (const row of results ?? []) {
    const record = parseToolRecord(row.published);
    if (record && record.slug) records.push(record);
  }
  const kindRank: Record<ToolKind, number> = { 'free-tool': 0, 'business-solution': 1 };
  return records.sort(
    (a, b) => kindRank[a.kind] - kindRank[b.kind] || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

function mapAdminRow(row: any): AdminToolRow {
  const draft = parseToolRecord(row.draft) ?? normalizeTool({});
  const published = parseToolRecord(row.published);
  return {
    id: row.id,
    status: row.status as ToolStatus,
    draft,
    published,
    dirty: !published || JSON.stringify(draft) !== JSON.stringify(published),
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? null,
  };
}

async function getRow(env: RegistryEnv, id: string): Promise<any> {
  return env.DB.prepare(
    'SELECT id, status, draft, published, created_at, updated_at, published_at FROM tools WHERE id = ?',
  ).bind(id).first();
}

async function getAdminRow(env: RegistryEnv, id: string): Promise<AdminToolRow> {
  const row = await getRow(env, id);
  if (!row) throw new ToolError(404, 'That tool record was not found.');
  return mapAdminRow(row);
}

async function recentLogs(env: RegistryEnv, limit = 100): Promise<ToolChangeEntry[]> {
  const { results } = await env.DB.prepare(
    'SELECT id, tool_id, action, actor, summary, created_at FROM tool_change_log ORDER BY created_at DESC, rowid DESC LIMIT ?',
  ).bind(limit).all();
  return (results ?? []).map((row: any) => ({
    id: row.id,
    toolId: row.tool_id,
    action: row.action,
    actor: row.actor,
    summary: row.summary,
    createdAt: row.created_at,
  }));
}

async function addLog(
  env: RegistryEnv,
  toolId: string,
  action: string,
  summary: string,
  before: ToolRecord | null,
  after: ToolRecord | null,
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO tool_change_log (id, tool_id, action, actor, summary, before_json, after_json)
     VALUES (?, ?, ?, 'admin', ?, ?, ?)`,
  )
    .bind(
      randomUUID(),
      toolId,
      action,
      summary.slice(0, 300),
      before ? JSON.stringify(before) : null,
      after ? JSON.stringify(after) : null,
    )
    .run();
}

function describeChange(before: ToolRecord | null, after: ToolRecord): string {
  if (!before) return 'Created draft';
  const keys: (keyof ToolRecord)[] = [
    'name', 'slug', 'kind', 'eyebrow', 'tagline', 'description', 'url', 'icon', 'access',
    'priceAmount', 'priceCurrency', 'pricePeriod', 'priceApproved', 'setupType', 'setupAmount',
    'setupApproved', 'availability', 'agentPublishable', 'sortOrder', 'ctaLabel', 'highlight', 'chips',
  ];
  const changed = keys.filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
  return changed.length ? `Updated ${changed.join(', ')}` : 'Saved draft';
}

async function ensureUniqueSlug(
  env: RegistryEnv,
  record: ToolRecord,
  exceptId: string,
  onlyLive: boolean,
): Promise<void> {
  if (!record.slug) return;
  const { results } = await env.DB.prepare(
    onlyLive
      ? "SELECT id, published AS rec FROM tools WHERE status = 'live' AND published IS NOT NULL"
      : "SELECT id, draft AS rec FROM tools WHERE status != 'archived'",
  ).all();
  for (const row of results ?? []) {
    if (row.id === exceptId) continue;
    const other = parseToolRecord(row.rec);
    if (other?.slug && other.slug === record.slug) {
      throw new ToolError(409, `The slug “${record.slug}” is already used by “${other.name || other.slug}”.`);
    }
  }
}

async function saveTool(
  env: RegistryEnv,
  id: string,
  input: unknown,
): Promise<{ before: ToolRecord; record: ToolRecord }> {
  const row = await getRow(env, id);
  if (!row) throw new ToolError(404, 'That tool record was not found.');
  if (row.status === 'archived') throw new ToolError(409, 'Restore this archived tool before editing it.');
  const before = parseToolRecord(row.draft) ?? normalizeTool({});
  const record = normalizeTool(input);
  if (!record.slug && record.name) record.slug = slugifyToolName(record.name);
  record.slug = record.slug.toLowerCase();
  if (!record.name) throw new ToolError(400, 'Add a name.');
  if (!record.slug) throw new ToolError(400, 'Add a slug or a name we can turn into one.');
  if (!isValidToolSlug(record.slug)) {
    throw new ToolError(400, 'Slug must be lowercase letters, numbers and hyphens (2–60 characters).');
  }
  await ensureUniqueSlug(env, record, id, false);
  record.lastUpdated = manilaToday();
  await env.DB.prepare("UPDATE tools SET draft = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(JSON.stringify(record), id)
    .run();
  return { before, record };
}

/* ----------------------------------------------------------- admin routes */

export async function adminTools(request: Request, env: RegistryEnv, url: URL): Promise<Response> {
  try {
    return await adminToolsInner(request, env, url);
  } catch (error) {
    if (error instanceof ToolError) {
      return json({ error: error.message, ...(error.problems ? { problems: error.problems } : {}) }, error.status);
    }
    console.error('admin tools failed', error instanceof Error ? error.message : String(error));
    return json({ error: 'The tool registry request failed. Try again.' }, 500);
  }
}

async function adminToolsInner(request: Request, env: RegistryEnv, url: URL): Promise<Response> {
  const method = request.method;
  if (!['GET', 'POST'].includes(method)) return json({ error: 'Method not allowed.' }, 405);

  if (method === 'GET') {
    const { results } = await env.DB.prepare(
      'SELECT id, status, draft, published, created_at, updated_at, published_at FROM tools ORDER BY updated_at DESC, id',
    ).all();
    const tools = (results ?? []).map(mapAdminRow);
    const log = await recentLogs(env);
    return json({ tools, log });
  }

  const body = await request.json().catch(() => ({}));
  const action = typeof body?.action === 'string' ? body.action : '';

  if (action === 'create') {
    const kind: ToolKind = body?.kind === 'business-solution' ? 'business-solution' : 'free-tool';
    const id = randomUUID();
    const fromDraft = body?.draft && typeof body.draft === 'object' && !Array.isArray(body.draft);
    const record = fromDraft
      ? normalizeTool({ ...(body.draft as Record<string, unknown>), kind })
      : emptyTool(kind);
    if (kind === 'free-tool') record.access = 'free';
    if (!record.slug && record.name) record.slug = slugifyToolName(record.name);
    record.slug = record.slug.toLowerCase();
    record.lastUpdated = manilaToday();
    await env.DB.prepare("INSERT INTO tools (id, status, draft, published) VALUES (?, 'draft', ?, NULL)")
      .bind(id, JSON.stringify(record))
      .run();
    await addLog(
      env,
      id,
      'create',
      `Created ${kind === 'business-solution' ? 'business solution' : 'free tool'} draft${fromDraft ? ' from inspected URL' : ''}`,
      null,
      record,
    );
    return json({ tool: await getAdminRow(env, id) }, 201);
  }

  if (action === 'inspect-url') {
    const draft = await inspectUrl(String(body?.url ?? ''), body?.kind === 'business-solution' ? 'business-solution' : 'free-tool');
    return json(draft);
  }

  const id = typeof body?.id === 'string' ? body.id : '';
  if (!id) throw new ToolError(400, 'Choose a tool first.');
  const row = await getRow(env, id);
  if (!row) throw new ToolError(404, 'That tool record was not found.');

  if (action === 'save') {
    const { before, record } = await saveTool(env, id, body?.tool);
    await addLog(env, id, 'save', describeChange(before, record), before, record);
    return json({ tool: await getAdminRow(env, id) });
  }

  if (action === 'publish') {
    if (row.status === 'archived') throw new ToolError(409, 'Restore this archived tool before publishing it.');
    const before: ToolRecord | null = parseToolRecord(row.published);
    let source: unknown = row.draft;
    if (body?.tool !== undefined) source = body.tool;
    else if (typeof source === 'string') {
      try { source = JSON.parse(source); } catch { throw new ToolError(400, 'This draft could not be read. Save it again before publishing.'); }
    }
    const record = normalizeTool(source);
    if (!record.slug && record.name) record.slug = slugifyToolName(record.name);
    record.slug = record.slug.toLowerCase();
    record.lastUpdated = manilaToday();
    const problems = publishProblems(record);
    if (problems.length) {
      throw new ToolError(400, `Fix these before publishing: ${problems.join(' ')}`, problems);
    }
    await ensureUniqueSlug(env, record, id, false);
    const payload = JSON.stringify(record);
    const publishedAt = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE tools SET status = 'live', draft = ?, published = ?, published_at = ?, updated_at = datetime('now') WHERE id = ?`,
    )
      .bind(payload, payload, publishedAt, id)
      .run();
    await addLog(env, id, 'publish', `Published “${record.name}” (v${record.version})`, before, record);
    return json({ tool: await getAdminRow(env, id) });
  }

  if (action === 'unpublish') {
    if (row.status !== 'live') throw new ToolError(400, 'Only a live tool can be unpublished.');
    const before = parseToolRecord(row.published);
    await env.DB.prepare(
      "UPDATE tools SET status = 'draft', published = NULL, published_at = NULL, updated_at = datetime('now') WHERE id = ?",
    ).bind(id).run();
    await addLog(env, id, 'unpublish', 'Unpublished — hidden from every public page and agent file', before, null);
    return json({ tool: await getAdminRow(env, id) });
  }

  if (action === 'archive') {
    if (row.status === 'archived') throw new ToolError(400, 'This tool is already archived.');
    const before = parseToolRecord(row.published) ?? parseToolRecord(row.draft);
    const draft = parseToolRecord(row.draft);
    await env.DB.prepare(
      "UPDATE tools SET status = 'archived', published = NULL, published_at = NULL, updated_at = datetime('now') WHERE id = ?",
    ).bind(id).run();
    await addLog(env, id, 'archive', 'Archived — kept in history, removed from public pages', before, draft);
    return json({ tool: await getAdminRow(env, id) });
  }

  if (action === 'restore') {
    if (row.status !== 'archived') throw new ToolError(400, 'Only an archived tool can be restored.');
    const record = parseToolRecord(row.draft) ?? normalizeTool({});
    await env.DB.prepare("UPDATE tools SET status = 'draft', published = NULL, published_at = NULL, updated_at = datetime('now') WHERE id = ?")
      .bind(id).run();
    await addLog(env, id, 'restore', 'Restored as a draft — publish when ready', null, record);
    return json({ tool: await getAdminRow(env, id) });
  }

  if (action === 'delete') {
    if (row.status !== 'archived') throw new ToolError(409, 'Archive a tool before deleting it permanently.');
    const before = parseToolRecord(row.draft);
    await env.DB.prepare('DELETE FROM tools WHERE id = ?').bind(id).run();
    await addLog(env, id, 'delete', 'Deleted archived record (snapshot kept in change log)', before, null);
    const log = await recentLogs(env);
    return json({ ok: true, id, log });
  }

  if (action === 'duplicate') {
    const source = parseToolRecord(row.draft) ?? parseToolRecord(row.published);
    if (!source) throw new ToolError(400, 'This record has no content to duplicate.');
    const { results } = await env.DB.prepare("SELECT draft FROM tools WHERE status != 'archived'").all();
    const taken = new Set<string>();
    for (const item of results ?? []) {
      const record = parseToolRecord(item.draft);
      if (record?.slug) taken.add(record.slug);
    }
    let baseSlug = `${source.slug || slugifyToolName(source.name) || 'tool'}-copy`.slice(0, 60).replace(/-+$/g, '');
    if (!isValidToolSlug(baseSlug)) baseSlug = `tool-copy`;
    let slug = baseSlug;
    let n = 2;
    while (taken.has(slug)) {
      const suffix = `-${n++}`;
      slug = baseSlug.slice(0, 60 - suffix.length).replace(/-+$/g, '') + suffix;
    }
    const copy = normalizeTool({
      ...source,
      slug,
      name: `${source.name} (copy)`.slice(0, 100),
      sortOrder: source.sortOrder + 1,
    });
    copy.lastUpdated = manilaToday();
    const newId = randomUUID();
    await env.DB.prepare("INSERT INTO tools (id, status, draft, published) VALUES (?, 'draft', ?, NULL)")
      .bind(newId, JSON.stringify(copy))
      .run();
    await addLog(env, newId, 'duplicate', `Duplicated from “${source.name}”`, null, copy);
    return json({ tool: await getAdminRow(env, newId) }, 201);
  }

  if (action === 'move') {
    const direction = body?.direction === 'up' ? -1 : body?.direction === 'down' ? 1 : 0;
    if (!direction) throw new ToolError(400, 'Choose up or down.');
    if (row.status === 'archived') throw new ToolError(409, 'Restore this tool before reordering it.');
    const selected = parseToolRecord(row.draft) ?? normalizeTool({});
    const { results } = await env.DB.prepare("SELECT id, draft FROM tools WHERE status != 'archived'").all();
    const group: { id: string; record: ToolRecord; rowUpdated: string }[] = [];
    for (const item of results ?? []) {
      const record = parseToolRecord(item.draft);
      if (record && record.kind === selected.kind) group.push({ id: item.id, record, rowUpdated: '' });
    }
    group.sort((a, b) => a.record.sortOrder - b.record.sortOrder || a.record.name.localeCompare(b.record.name) || a.id.localeCompare(b.id));
    const index = group.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= group.length) {
      return json({ tool: await getAdminRow(env, id), moved: false });
    }
    const [moved] = group.splice(index, 1);
    group.splice(target, 0, moved);
    let afterSelected: ToolRecord | null = null;
    for (let i = 0; i < group.length; i++) {
      const item = group[i];
      const nextOrder = (i + 1) * 10;
      if (item.record.sortOrder !== nextOrder) {
        item.record = { ...item.record, sortOrder: nextOrder };
        await env.DB.prepare("UPDATE tools SET draft = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(JSON.stringify(item.record), item.id)
          .run();
      }
      if (item.id === id) afterSelected = item.record;
    }
    await addLog(env, id, 'reorder', `Moved ${direction < 0 ? 'up' : 'down'} in the list`, selected, afterSelected);
    return json({ tool: await getAdminRow(env, id), moved: true });
  }

  throw new ToolError(400, 'Unknown action.');
}

export async function publicTools(env: RegistryEnv, origin: string): Promise<Response> {
  const live = await listLiveTools(env);
  return json(buildToolsManifest(live, origin, new Date().toISOString()));
}

/* ------------------------------------------- safe draft from URL/repo */

const MAX_FETCH_BYTES = 200_000;
const FETCH_TIMEOUT_MS = 7000;
const FETCH_HEADERS = {
  Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,text/plain;q=0.8',
  'User-Agent': 'MerQatoDraftInspector/1.0 (+https://merqato.digital)',
};

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.lan') ||
    host.endsWith('.home.arpa') ||
    host === 'metadata.google.internal'
  ) {
    return true;
  }
  // Block IPv6 literals outright (they can encode loopback/private addresses).
  if (host.startsWith('[') || host.includes(':')) return true;
  const labels = host.split('.');
  // Block numeric-only / hex-obfuscated hosts such as 127.0.0.1, 2130706433, 0x7f.0.0.1.
  if (labels.every((label) => /^\d+$/.test(label) || /^0x[0-9a-f]+$/i.test(label))) {
    if (labels.length !== 4 || labels.some((label) => /^0x/i.test(label) || Number(label) > 255)) return true;
    const [a, b, c] = labels.map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a >= 224) return true;
    return false;
  }
  if (!host.includes('.')) return true;
  return false;
}

function parseFetchTarget(input: string): URL {
  let value = input.trim();
  if (!value) throw new ToolError(400, 'Paste a public https:// URL or GitHub repository link.');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = 'https://' + value;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ToolError(400, 'That does not look like a valid URL.');
  }
  if (parsed.protocol !== 'https:') throw new ToolError(400, 'Only public https:// URLs can be inspected.');
  if (parsed.username || parsed.password) throw new ToolError(400, 'Remove the username or password from the URL.');
  if (isPrivateHost(parsed.hostname)) {
    throw new ToolError(400, 'Only public internet hosts can be inspected. Local and private addresses are blocked.');
  }
  parsed.hash = '';
  return parsed;
}

interface FetchedPage {
  finalUrl: string;
  status: number;
  contentType: string;
  text: string;
  truncated: boolean;
  bytesRead: number;
}

async function safeFetchText(rawUrl: string): Promise<FetchedPage> {
  let current = parseFetchTarget(rawUrl);
  for (let hops = 0; hops <= 3; hops++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(current.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: FETCH_HEADERS,
      });
    } catch {
      throw new ToolError(502, 'Could not fetch that URL. Check that it is public and reachable.');
    } finally {
      clearTimeout(timer);
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      try { await response.body?.cancel(); } catch { /* ignore */ }
      if (!location) throw new ToolError(502, 'The URL redirected without a destination.');
      if (hops === 3) throw new ToolError(502, 'Too many redirects.');
      let nextUrl: string;
      try {
        nextUrl = new URL(location, current).toString();
      } catch {
        throw new ToolError(502, 'The URL redirected to an invalid address.');
      }
      current = parseFetchTarget(nextUrl);
      continue;
    }

    if (!response.ok) {
      try { await response.body?.cancel(); } catch { /* ignore */ }
      throw new ToolError(502, `The server answered ${response.status}. Inspect the URL manually or enter the details by hand.`);
    }

    const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const allowed = ['text/html', 'application/xhtml+xml', 'application/json', 'text/plain', 'text/markdown'];
    if (contentType && !allowed.includes(contentType) && !contentType.endsWith('+json')) {
      try { await response.body?.cancel(); } catch { /* ignore */ }
      throw new ToolError(415, `The URL returned ${contentType}. Only public HTML, JSON or text pages can be read.`);
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    let truncated = false;
    const reader = response.body?.getReader();
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        const remaining = MAX_FETCH_BYTES - total;
        if (value.byteLength > remaining) {
          if (remaining > 0) {
            chunks.push(value.slice(0, remaining));
            total += remaining;
          }
          truncated = true;
          try { await reader.cancel(); } catch { /* ignore */ }
          break;
        }
        chunks.push(value);
        total += value.byteLength;
      }
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return {
      finalUrl: current.toString(),
      status: response.status,
      contentType: contentType || 'text/html',
      text: new TextDecoder('utf-8', { fatal: false }).decode(bytes),
      truncated,
      bytesRead: total,
    };
  }
  throw new ToolError(502, 'Too many redirects.');
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    const lower = code.toLowerCase();
    if (lower.startsWith('#x')) {
      const n = parseInt(lower.slice(2), 16);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    if (lower.startsWith('#')) {
      const n = parseInt(lower.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[lower] ?? match;
  });
}

function htmlToText(value: string): string {
  return decodeEntities(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(tag))) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attrs;
}

function parseHtmlMetadata(html: string) {
  const meta: Record<string, string> = {};
  const metaRe = /<meta\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRe.exec(html))) {
    const attrs = parseAttributes(match[0]);
    const key = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase();
    if (key && attrs.content && !(key in meta)) meta[key] = attrs.content.trim();
  }
  let icon = '';
  const linkRe = /<link\b[^>]*>/gi;
  while ((match = linkRe.exec(html))) {
    const attrs = parseAttributes(match[0]);
    const rel = (attrs.rel || '').toLowerCase();
    if (!icon && rel.split(/\s+/).some((part) => part === 'icon' || part === 'shortcut' || part === 'apple-touch-icon')) {
      icon = (attrs.href || '').trim();
    }
  }
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return {
    title: htmlToText(meta['og:title'] || meta['twitter:title'] || (titleMatch ? titleMatch[1] : '')),
    description: htmlToText(meta['og:description'] || meta['twitter:description'] || meta['description'] || ''),
    siteName: htmlToText(meta['og:site_name'] || ''),
    image: (meta['og:image'] || meta['og:image:secure_url'] || meta['twitter:image'] || '').trim(),
    icon,
  };
}

function cleanTitle(title: string, siteName: string): string {
  let value = title.replace(/\s+/g, ' ').trim();
  const stripSite = (site: string) => {
    if (!site || site.length < 2) return;
    const escaped = site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    value = value
      .replace(new RegExp(`\\s*[·|—–-]\\s*${escaped}\\s*$`, 'i'), '')
      .replace(new RegExp(`^${escaped}\\s*[·|—–-]\\s*`, 'i'), '')
      .trim();
  };
  stripSite(siteName);
  stripSite('GitHub');
  const split = value.split(/\s+[|—–]\s+|\s+-\s+/);
  if (split.length > 1 && split[0].length >= 4) value = split[0].trim();
  return value.slice(0, 100);
}

function absoluteHttps(value: string, base: URL): string {
  if (!value) return '';
  try {
    const resolved = new URL(value, base);
    return resolved.protocol === 'https:' ? resolved.toString() : '';
  } catch {
    return '';
  }
}

async function inspectUrl(inputUrl: string, kind: ToolKind) {
  const fetched = await safeFetchText(inputUrl);
  const finalUrl = new URL(fetched.finalUrl);
  const text = fetched.text;
  let meta = { title: '', description: '', siteName: '', image: '', icon: '' };

  if (fetched.contentType.includes('json') || text.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      meta = {
        title: cleanPlain(parsed?.name ?? parsed?.title ?? '', 100),
        description: cleanPlain(parsed?.description ?? '', 1000),
        siteName: cleanPlain(parsed?.author ?? '', 60),
        image: typeof parsed?.image === 'string' ? parsed.image : '',
        icon: '',
      };
      if (typeof parsed?.homepage === 'string' && kind === 'free-tool') {
        // package.json homepage is a useful suggestion, but keep the fetched URL as the launch URL.
      }
    } catch {
      meta.description = '';
    }
  } else if (
    fetched.contentType.includes('html') ||
    /<html|<head|<title|<meta/i.test(text.slice(0, 2000))
  ) {
    meta = parseHtmlMetadata(text);
  } else {
    const lines = text.split(/\r?\n/).map((line) => line.trim());
    const heading = lines.find((line) => /^#{1,3}\s+\S/.test(line));
    meta.title = cleanPlain((heading || '').replace(/^#{1,3}\s+/, ''), 100);
    const paragraph = lines.find(
      (line) => line.length > 24 && !/^#/.test(line) && !/^```/.test(line) && !/^[!<|=-]/.test(line),
    );
    meta.description = cleanPlain(paragraph || '', 500);
  }

  const name = cleanTitle(meta.title, meta.siteName) || finalUrl.hostname.replace(/^www\./, '');
  const description = cleanPlain(meta.description, 2000);
  const tagline = description
    ? description.length <= 180
      ? description
      : description.slice(0, 177).trimEnd() + '…'
    : '';
  const suggestedSlug = slugifyToolName(name);
  const icon = absoluteHttps(meta.icon || meta.image, finalUrl);
  const isFree = kind === 'free-tool';
  const draft = normalizeTool({
    ...emptyTool(kind),
    name,
    slug: suggestedSlug,
    tagline,
    description,
    url: fetched.finalUrl,
    icon,
    ctaLabel: isFree ? `Open ${name}`.slice(0, 48) : 'Request early access',
    availability: isFree ? 'live' : 'in-development',
    access: isFree ? 'free' : 'quote',
    setupType: isFree ? 'none' : 'quote',
    agentPublishable: true,
  });

  const notes = [
    'Fetched text is untrusted reference. Review the name, tagline, description, URL and icon before saving.',
  ];
  if (fetched.truncated) notes.push('The page was larger than 200 KB and was truncated before parsing.');
  if (!description) notes.push('No description was found — write your own one-line tagline and longer description.');
  if (icon && !icon.startsWith('/')) notes.push('The icon points at the site’s own artwork URL. Replace it with a local /assets path if you want to host it yourself.');
  if (!suggestedSlug) notes.push('No slug could be derived from the title — enter one by hand.');

  return {
    draft,
    source: {
      requestedUrl: inputUrl,
      finalUrl: fetched.finalUrl,
      status: fetched.status,
      contentType: fetched.contentType,
      bytesRead: fetched.bytesRead,
      truncated: fetched.truncated,
    },
    notes,
  };
}
