// Machine-readable site files: signed /tools.json, JWKS, security.txt and
// registry-driven discovery documents (llms.txt, index.md, mcp.json, sitemap,
// robots, RSS). Everything is generated at request time from D1.

import { DEFAULT_SITE_CONFIG } from '../src/data/defaultSite';
import { discoveryFiles } from '../src/data/discoveryFiles';
import { buildToolsManifest } from '../src/data/toolsManifest';
import { listLiveTools, type RegistryEnv } from './registry';

export function publicOrigin(url: URL): string {
  const host = url.hostname.toLowerCase();
  if (host === 'merqato.digital' || host === 'www.merqato.digital') return 'https://merqato.digital';
  return url.origin;
}

export function base64url(input: string | Uint8Array): string {
  const buffer = typeof input === 'string' ? Buffer.from(input, 'utf8') : Buffer.from(input);
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

interface SigningKey {
  privateKey: CryptoKey;
  kid: string;
  publicJwk: Record<string, unknown>;
}

async function loadSigningKey(env: RegistryEnv): Promise<SigningKey | null> {
  const raw = typeof env.TOOLS_SIGNING_JWK === 'string' ? env.TOOLS_SIGNING_JWK.trim() : '';
  if (!raw) return null;
  try {
    const jsonText = raw.startsWith('{')
      ? raw
      : Buffer.from(raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const jwk = JSON.parse(jsonText);
    if (!jwk || jwk.kty !== 'EC' || jwk.crv !== 'P-256' || typeof jwk.x !== 'string' || typeof jwk.y !== 'string' || typeof jwk.d !== 'string') {
      console.error('TOOLS_SIGNING_JWK is not a P-256 EC private JWK');
      return null;
    }
    const kid = (typeof env.TOOLS_SIGNING_KID === 'string' && env.TOOLS_SIGNING_KID.trim()) || jwk.kid || 'merqato-tools-1';
    const privateKey = await crypto.subtle.importKey(
      'jwk',
      { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d, ext: true },
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign'],
    );
    const publicJwk: Record<string, unknown> = {
      kty: 'EC',
      crv: 'P-256',
      x: jwk.x,
      y: jwk.y,
      kid,
      use: 'sig',
      alg: 'ES256',
    };
    if (Array.isArray(jwk.x5c)) publicJwk.x5c = jwk.x5c;
    return { privateKey, kid, publicJwk };
  } catch (error) {
    console.error('Could not load TOOLS_SIGNING_JWK', error instanceof Error ? error.message : String(error));
    return null;
  }
}

/** JWS JSON Serialization (RFC 7515) with ES256 and a compact protected header. */
export async function signJws(payloadObject: unknown, key: SigningKey) {
  const payload = base64url(JSON.stringify(payloadObject));
  const protectedHeader = base64url(JSON.stringify({ alg: 'ES256', kid: key.kid }));
  const signingInput = `${protectedHeader}.${payload}`;
  // WebCrypto ECDSA signatures are raw r||s (IEEE P1363), as JWS ES256 requires.
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key.privateKey,
    Buffer.from(signingInput, 'utf8'),
  );
  return {
    payload,
    signatures: [
      {
        protected: protectedHeader,
        signature: base64url(new Uint8Array(signature)),
      },
    ],
  };
}

export async function toolsJson(env: RegistryEnv, url: URL): Promise<Response> {
  const key = await loadSigningKey(env);
  if (!key) {
    return new Response(
      JSON.stringify({ error: 'The signed tool manifest is not configured yet (missing or invalid TOOLS_SIGNING_JWK).' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      },
    );
  }
  const live = await listLiveTools(env);
  const manifest = buildToolsManifest(live, publicOrigin(url), new Date().toISOString());
  const jws = await signJws(manifest, key);
  return new Response(JSON.stringify(jws), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function jwksJson(env: RegistryEnv): Promise<Response> {
  const key = await loadSigningKey(env);
  return new Response(JSON.stringify({ keys: key ? [key.publicJwk] : [] }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function securityTxt(url: URL): Response {
  const origin = publicOrigin(url);
  const expires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  const body = [
    'Contact: mailto:agent@merqato.digital',
    `Expires: ${expires}`,
    'Preferred-Languages: en',
    `Canonical: ${origin}/.well-known/security.txt`,
    '',
  ].join('\n');
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export const DISCOVERY_TYPES: Record<string, string> = {
  '/llms.txt': 'text/plain; charset=utf-8',
  '/index.md': 'text/markdown; charset=utf-8',
  '/mcp.json': 'application/json; charset=utf-8',
  '/robots.txt': 'text/plain; charset=utf-8',
  '/sitemap.xml': 'application/xml; charset=utf-8',
  '/rss.xml': 'application/rss+xml; charset=utf-8',
};

export async function publishedStories(env: RegistryEnv): Promise<any[]> {
  try {
    const { results } = await env.DB.prepare(
      'SELECT published AS story FROM site_stories WHERE published IS NOT NULL ORDER BY updated_at DESC',
    ).all();
    const list = (results ?? [])
      .map((row: any) => {
        try { return JSON.parse(row.story); } catch { return null; }
      })
      .filter(Boolean);
    if (list.length) return list;
  } catch (error) {
    console.error('stories for discovery failed', error instanceof Error ? error.message : String(error));
  }
  return DEFAULT_SITE_CONFIG.stories.filter((story) => story.visible !== false);
}

/** Serve one discovery document by its path (e.g. "/llms.txt"). */
export async function serveDiscovery(env: RegistryEnv, pathname: string, origin?: string): Promise<Response | null> {
  const mime = DISCOVERY_TYPES[pathname];
  if (!mime) return null;
  const format = pathname.slice(1) as 'llms.txt' | 'index.md' | 'mcp.json' | 'robots.txt' | 'sitemap.xml' | 'rss.xml';
  const [stories, tools] = await Promise.all([publishedStories(env), listLiveTools(env)]);
  const docs = discoveryFiles(stories as any, tools, origin ?? 'https://merqato.digital');
  const body = docs[format];
  if (typeof body !== 'string') return null;
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
