#!/usr/bin/env node
// Generates a P-256 (ES256) key pair for signing /tools.json.
//
// The private key is printed only to your terminal. Never commit it, never
// paste it into a chat, and keep it out of browser-visible code.
//
// Local development:
//   node scripts/generate-signing-key.mjs --dev-vars
//   (copies the two lines into .dev.vars, which is gitignored)
//
// Production (after the owner approves deployment):
//   npx wrangler secret put TOOLS_SIGNING_JWK   # paste the base64url value
//   npx wrangler secret put TOOLS_SIGNING_KID   # optional; defaults to jwk.kid
//
// Rotating the key only requires updating the secret and redeploying; the
// public key is derived from TOOLS_SIGNING_JWK and published at
// /.well-known/jwks.json. Old signatures stop verifying when rotated.

import { generateKeyPairSync } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const writeDevVars = args.includes('--dev-vars');
const kidFlag = args.indexOf('--kid');
const kid =
  kidFlag >= 0 && args[kidFlag + 1]
    ? args[kidFlag + 1]
    : `merqato-tools-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const privateJwk = privateKey.export({ format: 'jwk' });
const record = {
  kty: privateJwk.kty,
  crv: privateJwk.crv,
  x: privateJwk.x,
  y: privateJwk.y,
  d: privateJwk.d,
  kid,
  alg: 'ES256',
  use: 'sig',
};
const publicJwk = {
  kty: record.kty,
  crv: record.crv,
  x: record.x,
  y: record.y,
  kid,
  alg: 'ES256',
  use: 'sig',
};
const encoded = Buffer.from(JSON.stringify(record), 'utf8').toString('base64url');

if (writeDevVars) {
  const devVarsPath = resolve(process.cwd(), '.dev.vars');
  const existing = existsSync(devVarsPath) ? readFileSync(devVarsPath, 'utf8') : '';
  const lines = existing.split(/\r?\n/);
  const setVar = (name, value) => {
    const rendered = `${name}=${value}`;
    const index = lines.findIndex((line) => line.startsWith(`${name}=`));
    if (index >= 0) {
      lines[index] = rendered;
    } else {
      if (lines.length && lines[lines.length - 1] !== '') lines.push('');
      lines.push(rendered);
    }
  };
  setVar('TOOLS_SIGNING_JWK', encoded);
  setVar('TOOLS_SIGNING_KID', kid);
  writeFileSync(devVarsPath, lines.join('\n'), 'utf8');
  console.log('');
  console.log('MerQato Digital — tools.json signing key (ES256 / P-256)');
  console.log('');
  console.log(`Wrote TOOLS_SIGNING_JWK and TOOLS_SIGNING_KID to ${devVarsPath}`);
  console.log('(.dev.vars is gitignored; the private key was not printed)');
  console.log('');
  console.log('Public key that /.well-known/jwks.json will publish:');
  console.log(JSON.stringify(publicJwk, null, 2));
  console.log('');
  console.log(`Key id: ${kid}`);
  console.log('');
  console.log('Production, once deployment is approved:');
  console.log('  npx wrangler secret put TOOLS_SIGNING_JWK   # paste a base64url JWK');
  console.log(`  npx wrangler secret put TOOLS_SIGNING_KID   # ${kid}`);
  console.log('');
  process.exit(0);
}

console.log('');
console.log('MerQato Digital — tools.json signing key (ES256 / P-256)');
console.log('');
console.log('Public key (will be published at /.well-known/jwks.json):');
console.log(JSON.stringify(publicJwk, null, 2));
console.log('');
console.log('Private key JWK (SECRET — server only):');
console.log(JSON.stringify(record));
console.log('');
console.log('Base64url value for TOOLS_SIGNING_JWK (.dev.vars or wrangler secret):');
console.log(encoded);
console.log('');
console.log('Add locally to .dev.vars (gitignored):');
console.log(`TOOLS_SIGNING_JWK=${encoded}`);
console.log(`TOOLS_SIGNING_KID=${kid}`);
console.log('');
console.log('Production, once deployment is approved:');
console.log('  npx wrangler secret put TOOLS_SIGNING_JWK   # paste the base64url value above');
console.log(`  npx wrangler secret put TOOLS_SIGNING_KID   # ${kid}`);
console.log('');
