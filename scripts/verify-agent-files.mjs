#!/usr/bin/env node
// Verify the public agent files and generated tool pages of a running site.
//
//   node scripts/verify-agent-files.mjs
//   node scripts/verify-agent-files.mjs --base http://127.0.0.1:8787
//   node scripts/verify-agent-files.mjs --base https://merqato.digital
//
// Checks:
//   - /.well-known/jwks.json publishes at least one P-256 public key (no "d")
//   - /tools.json is a JWS JSON Serialization (ES256) signed by a JWKS key
//   - /api/tools matches the signed payload
//   - every manifest tool/solution page returns 200 with matching schema.org JSON-LD
//   - /tools/ and /solutions/ render, include parsed JSON-LD, and link manifest pages
//   - /llms.txt, /index.md, /mcp.json, /sitemap.xml, /robots.txt, /rss.xml and
//     /.well-known/security.txt return 200, parse, and every same-origin link resolves
//   - no generated page carries the admin "Draft preview" banner

import { createPublicKey, verify as cryptoVerify } from 'node:crypto';

const argBase = (() => {
  const index = process.argv.indexOf('--base');
  return index >= 0 ? process.argv[index + 1] : process.env.AGENT_VERIFY_BASE;
})();
const base = (argBase || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const verbose = process.argv.includes('--verbose');
const baseOrigin = new URL(base).origin;

let passed = 0;
const failures = [];

function check(condition, label, detail = '') {
  if (condition) {
    passed++;
    if (verbose) console.log(`  ok   ${label}`);
  } else {
    failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
    console.log(`FAIL   ${label}${detail ? ` — ${detail}` : ''}`);
  }
  return Boolean(condition);
}

function section(title) {
  console.log(`\n${title}`);
}

function decodeJsonPart(part, label) {
  try {
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  } catch (error) {
    check(false, label, error instanceof Error ? error.message : String(error));
    return null;
  }
}

function extractJsonLd(html) {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const objects = [];
  for (const match of scripts) {
    try {
      objects.push(JSON.parse(match[1]));
    } catch {
      // reported by caller via hasJsonLd
    }
  }
  return { count: scripts.length, objects };
}

async function get(pathOrUrl, expectStatus = 200) {
  const url = /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : base + (pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`);
  try {
    const response = await fetch(url, { redirect: 'follow', headers: { 'Cache-Control': 'no-cache' } });
    const text = await response.text();
    check(response.status === expectStatus, `GET ${url} → ${expectStatus}`, `got ${response.status}`);
    return { ok: response.status === expectStatus, response, text, url, contentType: response.headers.get('content-type') || '' };
  } catch (error) {
    check(false, `GET ${url}`, error instanceof Error ? error.message : String(error));
    return { ok: false, response: null, text: '', url, contentType: '' };
  }
}

function sameOriginHref(raw, pageUrl) {
  try {
    const resolved = new URL(raw, pageUrl);
    if (resolved.origin !== baseOrigin) return null;
    resolved.hash = '';
    return resolved.toString();
  } catch {
    return null;
  }
}

function markdownLinks(text) {
  const links = [];
  const re = /\]\(([^)\s]+)\)/g;
  let match;
  while ((match = re.exec(text))) links.push(match[1]);
  return links;
}

const manifestPathPages = new Set();

/* 1. JWKS */
section('1. JWKS and signed tool manifest');
const jwksRes = await get('/.well-known/jwks.json');
let jwksKeys = [];
if (jwksRes.ok) {
  try {
    const jwks = JSON.parse(jwksRes.text);
    jwksKeys = Array.isArray(jwks.keys) ? jwks.keys : [];
    check(jwksKeys.length > 0, 'JWKS has at least one key');
    for (const key of jwksKeys) {
      check(key.kty === 'EC' && key.crv === 'P-256', 'JWKS key is EC P-256', JSON.stringify({ kty: key?.kty, crv: key?.crv }));
      check(typeof key.x === 'string' && typeof key.y === 'string' && typeof key.kid === 'string' && key.kid.length > 0, 'JWKS key has x, y and kid');
      check(!('d' in key), 'JWKS key does not expose the private exponent');
    }
  } catch (error) {
    check(false, 'JWKS parses as JSON', error instanceof Error ? error.message : String(error));
  }
}

/* 2. /tools.json JWS */
const toolsRes = await get('/tools.json');
let manifest = null;
if (toolsRes.ok) {
  check(toolsRes.contentType.includes('application/json'), 'tools.json Content-Type is JSON', toolsRes.contentType);
  let jws = null;
  try {
    jws = JSON.parse(toolsRes.text);
  } catch (error) {
    check(false, 'tools.json parses as JSON', error instanceof Error ? error.message : String(error));
  }
  if (jws) {
    check(typeof jws.payload === 'string', 'tools.json has a JWS payload part');
    check(Array.isArray(jws.signatures) && jws.signatures.length > 0, 'tools.json has a JWS signatures array');
    const signatureEntry = Array.isArray(jws.signatures) ? jws.signatures[0] : null;
    if (signatureEntry) {
      check(typeof signatureEntry.protected === 'string' && typeof signatureEntry.signature === 'string', 'JWS entry has protected header and signature');
      const header = typeof signatureEntry.protected === 'string' ? decodeJsonPart(signatureEntry.protected, 'JWS protected header decodes') : null;
      check(header?.alg === 'ES256', 'JWS alg is ES256', String(header?.alg));
      const key = jwksKeys.find((item) => item.kid === header?.kid);
      check(Boolean(key), `JWS kid “${header?.kid}” exists in JWKS`);
      manifest = typeof jws.payload === 'string' ? decodeJsonPart(jws.payload, 'JWS payload decodes') : null;
      if (key && header && manifest) {
        try {
          const publicKey = createPublicKey({ key, format: 'jwk' });
          const signingInput = Buffer.from(`${signatureEntry.protected}.${jws.payload}`, 'utf8');
          const signature = Buffer.from(signatureEntry.signature, 'base64url');
          const verified = cryptoVerify('sha256', signingInput, { key: publicKey, dsaEncoding: 'ieee-p1363' }, signature);
          check(verified, 'JWS ES256 signature verifies against JWKS');
        } catch (error) {
          check(false, 'JWS ES256 signature verifies against JWKS', error instanceof Error ? error.message : String(error));
        }
      }
    }
  }
}

const freeTools = Array.isArray(manifest?.freeTools) ? manifest.freeTools : [];
const solutions = Array.isArray(manifest?.solutions) ? manifest.solutions : [];
if (manifest) {
  check(typeof manifest.schemaVersion === 'string' && manifest.schemaVersion.length > 0, 'manifest has schemaVersion');
  check(!Number.isNaN(Date.parse(manifest.generatedAt)), 'manifest generatedAt parses as a date');
  check(manifest.site?.name === 'MerQato Digital', 'manifest site.name is MerQato Digital');
  check(manifest.site?.toolsManifest === `${base}/tools.json`, 'manifest site.toolsManifest matches base', String(manifest.site?.toolsManifest));
  check(manifest.site?.jwks === `${base}/.well-known/jwks.json`, 'manifest site.jwks matches base');
  const all = [...freeTools, ...solutions];
  const slugs = new Set();
  for (const tool of all) {
    const key = `${tool.kind === 'business-solution' ? 'solutions' : 'tools'}/${tool.slug}`;
    check(Boolean(tool.slug && tool.name && tool.tagline && tool.page), `manifest entry ${key} has slug, name, tagline and page`);
    check(!slugs.has(key), `manifest entry ${key} is unique`);
    slugs.add(key);
    check(
      tool.kind === 'business-solution' ? tool.page === `${base}/solutions/${tool.slug}/` : tool.page === `${base}/tools/${tool.slug}/`,
      `manifest entry ${key} page matches its kind`,
      String(tool.page),
    );
    const pagePath = new URL(tool.page, base).pathname;
    manifestPathPages.add(pagePath);
  }
}

/* 3. /api/tools equals the signed payload */
const apiRes = await get('/api/tools');
if (apiRes.ok && manifest) {
  try {
    const apiPayload = JSON.parse(apiRes.text);
    check(JSON.stringify(apiPayload.freeTools) === JSON.stringify(manifest.freeTools), '/api/tools freeTools match signed payload');
    check(JSON.stringify(apiPayload.solutions) === JSON.stringify(manifest.solutions), '/api/tools solutions match signed payload');
  } catch (error) {
    check(false, '/api/tools parses as JSON', error instanceof Error ? error.message : String(error));
  }
}

/* 4. Hubs and detail pages */
section('2. Generated tool and solution pages');
for (const [path, label] of [
  ['/tools/', 'Tools hub'],
  ['/solutions/', 'Solutions hub'],
]) {
  const page = await get(path);
  if (!page.ok) continue;
  check(page.contentType.includes('text/html'), `${label} is HTML`, page.contentType);
  check(!page.text.includes('Draft preview'), `${label} has no draft preview banner`);
  const jsonLd = extractJsonLd(page.text);
  check(jsonLd.count > 0 && jsonLd.objects.length === jsonLd.count, `${label} JSON-LD parses`);
  if (path === '/tools/') {
    for (const tool of freeTools) {
      check(page.text.includes(`href="/tools/${tool.slug}/"`), `/tools/ links ${tool.slug}`);
    }
  } else {
    for (const tool of solutions) {
      check(page.text.includes(`href="/solutions/${tool.slug}/"`), `/solutions/ links ${tool.slug}`);
    }
  }
}

for (const tool of [...freeTools, ...solutions]) {
  const path = new URL(tool.page, base).pathname;
  const expectedType = tool.kind === 'business-solution' ? 'Service' : 'SoftwareApplication';
  const page = await get(path);
  if (!page.ok) continue;
  check(page.contentType.includes('text/html'), `${path} is HTML`, page.contentType);
  check(!page.text.includes('Draft preview'), `${path} has no draft preview banner`);
  const jsonLd = extractJsonLd(page.text);
  check(jsonLd.count > 0 && jsonLd.objects.length === jsonLd.count, `${path} JSON-LD parses`);
  const schema = jsonLd.objects.find((item) => item?.['@type'] === expectedType);
  check(Boolean(schema), `${path} has ${expectedType} JSON-LD`);
  if (schema) {
    check(schema.name === tool.name, `${path} JSON-LD name matches manifest`);
    check(schema.url === tool.page, `${path} JSON-LD url matches manifest`, String(schema.url));
  }
  check(page.text.includes('For your agent'), `${path} has the agent block`);
}

/* 5. Discovery files */
section('3. Agent and discovery files');
const llms = await get('/llms.txt');
check(llms.ok && llms.contentType.includes('text/plain'), '/llms.txt is text/plain', llms.contentType);
if (llms.ok) {
  check(llms.text.startsWith('# MerQato Digital'), '/llms.txt has the site heading');
  check(llms.text.includes('/tools.json'), '/llms.txt mentions /tools.json');
  for (const tool of [...freeTools, ...solutions]) {
    check(llms.text.includes(tool.page), `/llms.txt lists ${tool.page}`);
  }
}

const indexMd = await get('/index.md');
check(indexMd.ok && indexMd.contentType.includes('text/markdown'), '/index.md is text/markdown', indexMd.contentType);
if (indexMd.ok) {
  check(indexMd.text.includes('/tools.json') && indexMd.text.includes('/.well-known/jwks.json'), '/index.md mentions the signed registry and JWKS');
  for (const tool of [...freeTools, ...solutions]) {
    check(indexMd.text.includes(tool.page), `/index.md lists ${tool.page}`);
  }
}

// Every same-origin markdown link in llms.txt and index.md must resolve 200.
for (const [name, doc] of [['/llms.txt', llms], ['/index.md', indexMd]]) {
  if (!doc.ok) continue;
  const seen = new Set();
  for (const href of markdownLinks(doc.text)) {
    if (/^(mailto:|tel:|data:)/i.test(href)) continue;
    const absolute = sameOriginHref(href, doc.url);
    if (!absolute || seen.has(absolute)) continue;
    seen.add(absolute);
    const result = await get(absolute);
    check(result.ok, `${name} link resolves: ${absolute.replace(base, '')}`);
  }
}

const sitemap = await get('/sitemap.xml');
check(sitemap.ok && sitemap.contentType.includes('xml'), '/sitemap.xml is XML', sitemap.contentType);
if (sitemap.ok) {
  check(sitemap.text.startsWith('<?xml'), '/sitemap.xml starts with an XML declaration');
  check(sitemap.text.includes('<urlset') && sitemap.text.includes('</urlset>'), '/sitemap.xml has a urlset');
  const locs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
  check(locs.length > 0, '/sitemap.xml lists at least one URL');
  check(locs.includes(`${base}/tools/`), '/sitemap.xml includes /tools/');
  check(locs.includes(`${base}/solutions/`), '/sitemap.xml includes /solutions/');
  for (const path of manifestPathPages) {
    check(locs.includes(base + path), `/sitemap.xml includes ${path}`);
  }
  const seen = new Set();
  for (const loc of locs) {
    if (seen.has(loc)) continue;
    seen.add(loc);
    const absolute = sameOriginHref(loc, sitemap.url);
    if (!absolute) continue;
    const result = await get(absolute);
    check(result.ok, `sitemap URL resolves: ${loc.replace(base, '')}`);
  }
}

const robots = await get('/robots.txt');
check(robots.ok && robots.contentType.includes('text/plain'), '/robots.txt is text/plain', robots.contentType);
if (robots.ok) {
  check(robots.text.includes('User-agent: *'), '/robots.txt allows crawlers');
  check(robots.text.includes(`Sitemap: ${base}/sitemap.xml`), '/robots.txt points at the sitemap');
}

const rss = await get('/rss.xml');
check(rss.ok && (rss.contentType.includes('rss') || rss.contentType.includes('xml')), '/rss.xml is RSS/XML', rss.contentType);
if (rss.ok) {
  check(rss.text.startsWith('<?xml'), '/rss.xml starts with an XML declaration');
  check(rss.text.includes('<rss') && rss.text.includes('<channel>') && rss.text.includes('</channel>') && rss.text.includes('</rss>'), '/rss.xml has a channel');
}

const mcp = await get('/mcp.json');
if (mcp.ok) {
  check(mcp.contentType.includes('application/json'), '/mcp.json is JSON', mcp.contentType);
  try {
    const data = JSON.parse(mcp.text);
    check(data.name === 'MerQato Digital', '/mcp.json names MerQato Digital');
    check(Array.isArray(data.resources) && data.resources.length > 0, '/mcp.json lists resources');
    check(!data.endpoint && !data.server, '/mcp.json does not advertise a live server endpoint');
    check(Array.isArray(data.limitations) && data.limitations.some((line) => /No MCP server endpoint is live/i.test(line)), '/mcp.json states no MCP endpoint is live');
    const resSeen = new Set();
    for (const resource of Array.isArray(data.resources) ? data.resources : []) {
      const absolute = sameOriginHref(resource.uri, mcp.url);
      if (!absolute || resSeen.has(absolute)) continue;
      resSeen.add(absolute);
      const result = await get(absolute);
      check(result.ok, `mcp resource resolves: ${resource.uri.replace(base, '')}`);
    }
  } catch (error) {
    check(false, '/mcp.json parses as JSON', error instanceof Error ? error.message : String(error));
  }
}

const security = await get('/.well-known/security.txt');
check(security.ok && security.contentType.includes('text/plain'), '/.well-known/security.txt is text/plain', security.contentType);
if (security.ok) {
  check(/^Contact:\s*mailto:[^\s@]+@[^\s@]+\.[^\s@]+/m.test(security.text), 'security.txt has a Contact mailto');
  const expires = security.text.match(/^Expires:\s*(.+)$/m)?.[1]?.trim();
  const expiresTime = expires ? Date.parse(expires) : NaN;
  check(!Number.isNaN(expiresTime) && expiresTime > Date.now(), 'security.txt Expires is a future timestamp', String(expires));
  check(security.text.includes(`Canonical: ${base}/.well-known/security.txt`), 'security.txt Canonical matches base');
}

/* Summary */
console.log('');
if (failures.length === 0) {
  console.log(`PASS — ${passed} checks passed against ${base}`);
  process.exit(0);
}
console.log(`FAIL — ${failures.length} failed, ${passed} passed against ${base}`);
for (const failure of failures) console.log(`  - ${failure}`);
process.exit(1);
