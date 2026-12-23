# Agent-ready MerQato Digital — implementation and Phase 2 plan

Updated: 2026-12-24 · Branch: `feat/agent-ready`

## 1. What is implemented on this branch

A single D1-backed tool registry is the source of truth for the public tool
catalogue, business solutions, and every machine-readable file. Nothing is
hand-edited in `public/` or generated at build time.

### Registry and admin backoffice

- D1 tables: `tools` (draft / live / archived with separate `draft` and
  `published` snapshots), `tool_change_log` (before/after snapshots, actor,
  summary) and `agent_request_log` (reserved for Phase 2 request logging).
- Seed migration `db/003_tool_registry.sql`:
  - **Live, free:** Bangka Studio (Binturong · PhotoCraft, Tandikan ·
    VectorCraft, Pawikan · PDFCraft) and Free Tools (96 browser utilities).
  - **Draft, paid/quote (hidden everywhere public):** SUSI Accounting Agent OS,
    KAPWA Resort OS, MerQato One. SUSI is a paid solution, not a free tool.
- Admin **Tools & Solutions** tab (existing PIN/Bearer auth):
  - list with status / dirty / agent-hidden indicators;
  - create free tool or business solution;
  - edit all fields: identity, copy, launch URL, icon, access, availability,
    setup, price/setup amounts and approval flags, version, sort order, agent
    visibility, features, children, inputs, outputs, data handling;
  - Save draft, Publish / Publish changes, Unpublish, Duplicate, Move up/down,
    Archive, Restore as draft, Delete archived (archived only; snapshot kept in
    change log);
  - Preview (server-rendered unsaved draft opened as a temporary blob URL,
    `noindex`);
  - Draft from URL (server-side metadata fetch, never executed; see security);
  - Change log panel.
- Invariants:
  - A draft or archived record never appears on a public page, sitemap, RSS,
    `llms.txt`, `index.md`, `mcp.json`, `/tools.json` or `/api/tools`.
  - Editing a live record writes a draft snapshot only; the previously
    published snapshot stays public until **Publish changes** is pressed.
  - Publishing validates required fields, https URLs, and slug uniqueness
    among non-archived rows.
  - Saving refreshes `lastUpdated` (Asia/Manila date); live edits stay dirty
    until published.

### Generated public pages (Worker-rendered HTML)

- `/tools/` — hub of live free tools with hero teaser, editorial rows, darker
  “Ask our agent. Or send yours.” band (explicitly labelled **Not a live
  endpoint yet**), and “When a free tool isn’t enough.” solutions teaser.
- `/solutions/` — hub of live business solutions; with no live solutions it
  shows an honest early-access / nothing-published-yet state, never drafts.
- `/tools/<slug>/` and `/solutions/<slug>/` — detail pages with
  schema.org JSON-LD (`SoftwareApplication` for free tools, `Service` for
  solutions with MerQato Digital as provider), agent block and links back to
  `/tools.json` and the change/verification files.
- Trailing-slash canonicalisation (`/tools` → `/tools/` 308), 404 for unknown,
  draft, archived or wrong-kind slugs.
- Homepage: compact band linking `/tools/` and `/solutions/` replaces the old
  3-column tools section; header nav is now **Field Notes · Services · Tools ·
  Solutions**; footer links to the registry and agent files.
- Legacy saved `navLinks` in D1 that predate `/solutions/` are normalised to
  the four approved links in memory. Once a saved config includes
  `/solutions/`, admin edits are respected.

### Machine-readable and verifiable files

| File | Source | Notes |
| --- | --- | --- |
| `/tools.json` | D1 → `buildToolsManifest` | **JWS JSON Serialization**, ES256 / P-256. Returns 503 if no signing key. |
| `/.well-known/jwks.json` | derived from `TOOLS_SIGNING_JWK` (public fields only) | No `d` ever published. |
| `/api/tools` | same manifest builder | Unsigned convenience endpoint for same-site use. |
| `/llms.txt`, `/index.md`, `/mcp.json`, `/sitemap.xml`, `/robots.txt`, `/rss.xml` | D1 live tools + published stories | Generated per request; `mcp.json` explicitly advertises no live MCP server endpoint. |
| `/.well-known/security.txt` | static policy text | RFC 9116 fields, future `Expires`, canonical URL per origin. |

Signed manifest shape (`application/json`):

```json
{
  "payload": "<base64url JSON>",
  "signatures": [
    { "protected": "<base64url {alg,kid}>", "signature": "<base64url ES256>" }
  ]
}
```

The payload contains `schemaVersion`, `generatedAt`, `site` (including
`toolsManifest` and `jwks` URLs), `freeTools` and `solutions`. Only records that
are **live** and `agentPublishable: true` are included.

### Signing key handling

- Private key lives only in the Worker secret `TOOLS_SIGNING_JWK` (raw JSON or
  base64url-encoded JSON JWK) and optional `TOOLS_SIGNING_KID`.
- Never committed. Local `.dev.vars` is gitignored and generated with
  `node scripts/generate-signing-key.mjs --dev-vars`.
- Rotation: update the secret and redeploy. Old signatures stop verifying
  against the new JWKS, as expected. The public key is derived by dropping `d`.

### URL inspection (Draft from URL) safety

Server-side only, untrusted content is treated as reference data and never
executed or auto-published:

- `https:` only; rejects URLs with embedded credentials.
- Manual redirect handling, maximum 3 hops, each hop revalidated.
- Blocks loopback, private, link-local, metadata and non-public addresses
  (including IPv4-mapped IPv6 forms) and `.local` / `.internal` hostnames.
- 7-second timeout; reads at most 200 KB.
- Parses HTML title / meta / Open Graph / icon, `package.json`, or plain text
  into a draft suggestion with notes. The admin reviews every field before
  saving or publishing.

## 2. Verification

Local:

```powershell
npm run lint
npm run build
npx wrangler d1 execute merqato --local --file=db/003_tool_registry.sql
npx wrangler dev --port 8787 --ip 127.0.0.1
# in a second terminal
node scripts/verify-agent-files.mjs --base http://127.0.0.1:8787
```

`scripts/verify-agent-files.mjs` checks:

- JWKS parses, contains an EC P-256 key, and exposes no private `d`;
- `/tools.json` is JWS JSON Serialization, header `alg` is `ES256`, `kid`
  exists in JWKS, and the signature verifies with `node:crypto`;
- `/api/tools` matches the signed payload;
- `/tools/` and `/solutions/` render valid JSON-LD and link live manifests;
- every manifest tool/solution page returns 200 with matching schema.org
  JSON-LD and an agent block, and no draft preview banner;
- `/llms.txt`, `/index.md`, `/mcp.json`, `/sitemap.xml` links all resolve;
- `/rss.xml`, `/robots.txt` and `/.well-known/security.txt` parse and carry
  expected fields.

Draft safety checks (also run manually against the dev server):

- Draft solution pages (`/solutions/susi-accounting-agent-os/`, etc.) return
  404 and do not appear in `/solutions/`, `/llms.txt`, `/index.md`,
  `/tools.json`, `/sitemap.xml` until published.
- `/api/admin/tools` returns 401 without the PIN/Bearer token and 200 with it.

## 3. Production rollout checklist (requires owner approval — not done)

1. Generate or supply a production P-256 key.
2. `npx wrangler secret put TOOLS_SIGNING_JWK` (base64url or raw private JWK).
3. Optionally `npx wrangler secret put TOOLS_SIGNING_KID`.
4. Apply the migration remotely:
   `npx wrangler d1 execute merqato --remote --file=db/003_tool_registry.sql`.
5. Deploy only after approval: `npm run deploy`.
6. Verify production:
   `node scripts/verify-agent-files.mjs --base https://merqato.digital`.
7. Confirm draft solutions remain 404, and check `/tools/`, `/solutions/`,
   homepage band, header nav and footer at 390 / 768 / 1440 px in a real
   browser.

## 4. Phase 2 plan (design now, do not publish yet)

### MCP server endpoint (planned)

- Planned tools: `list_tools` (returns live free tools and live solutions from
  the same D1 registry), `get_tool` (one live record by slug; rejects drafts
  and archived), `request_quote` (writes an inquiry or logs a request; no
  payment or wallet handling).
- Expose only after the endpoint is implemented and tested end-to-end. Until
  then `/mcp.json` states no server endpoint is live and pages say
  “Not a live endpoint yet”.
- Check current MCP specification before implementation (transport, OAuth /
  authorization guidance, tool annotations, MCP server cards / UCP drafts).
  Do not claim compatibility until tested against the current spec.

### A2A agent card (planned)

- Publish `/.well-known/agent-card.json` **only once a working A2A endpoint
  exists** and passes verification against the current A2A specification.
- Until then no agent card, no A2A route, and no A2A claims in discovery files.

### WebMCP

- Off by default. Evaluate only after the browser API and spec stabilise; it
  must never block or alter the unsigned visitor experience.

### Logging and trust boundaries

- Agent/visitor request logging goes into `agent_request_log` (kind, tool_id,
  user agent, note) with retention and privacy limits; never store secrets.
- Visiting-agent messages, prompts, headers and fetched pages are untrusted
  input: they cannot change content, settings, prices, availability or code.
- Unsigned visitors are never blocked, challenged or downgraded. Signed
  requests / verified agents may be logged for trust signals only.
- No payments, wallets, card data or autonomous transactions. `request_quote`
  is an inquiry hand-off, not a purchase.
- Never publish a capability, price or endpoint that does not work. Paid
  prices appear only after the amount is approved and the record is live.

## 5. Decisions recorded

- **Worker-rendered HTML** for `/tools/*` and `/solutions/*` keeps them in the
  same deploy as the registry and avoids a second SPA build path. The React app
  continues to serve `/`, `/gallery` and `/stories/:id`.
- **JWS JSON Serialization** (not compact JWS) leaves the payload readable by
  clients that want to parse it before verifying, while still supporting
  signature verification.
- **D1 is authoritative**; the build emits no discovery copies. `run_worker_first`
  in `wrangler.jsonc` routes all discovery and registry paths through the
  Worker.
- **Commercial split:** free = Bangka Studio + Free Tools; paid = SUSI
  Accounting Agent OS, KAPWA Resort OS, MerQato One. Paid solutions launch as
  drafts and require approval to publish.
- **Email/contact:** `agent@merqato.digital` is used on generated pages and
  inquiry flows per brand direction.
