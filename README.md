# MerQato Digital — merqato.digital

The primary MerQato website: **Field Notes** stories, a daily note band, the
tool and business-solution catalogue, and a PIN-gated admin backoffice for
publishing stories, managing the tool registry, and editing shared site
settings.

- Live: https://merqato.digital/
- Repo: https://github.com/palawan-collective/new-website-
- Runtime: Cloudflare Worker (`merqato-site`) with static assets built by
  Vite, D1 database `merqato`, R2 bucket `merqato-media`, and Cloudflare
  Email sending (`INQUIRY_EMAIL`). Cloudflare DNS fronts the custom domains.

The agent-ready layer (registry-driven tool/solution pages, signed
`/tools.json`, discovery files, Phase 2 plan) is documented in
[`docs/agent-ready-plan.md`](docs/agent-ready-plan.md).

## Quick start (local)

Prerequisites: Node.js 20+, a Cloudflare account login for Wrangler
(`npx wrangler login`) only when deploying or using remote commands.

```bash
npm install
cp .dev.vars.example .dev.vars       # PowerShell: Copy-Item .dev.vars.example .dev.vars
npm run keygen:signing -- --dev-vars --kid merqato-tools-local
npx wrangler d1 execute merqato --local --file=worker/schema.sql
npx wrangler d1 execute merqato --local --file=db/003_tool_registry.sql
npm run preview                      # builds dist/ and serves http://127.0.0.1:8787
```

`npm run preview` (and `npm run dev:worker`) start Wrangler with
`--infer-origin-from-routes=false`. This is required locally: otherwise Wrangler
rewrites the request origin to `https://merqato.digital` because of the
`custom_domain` routes, and generated links/verification checks would point at
production instead of the local server. On a machine where the local D1 state is
already seeded, only `db/003_tool_registry.sql` needs to be applied once.

- Local site: http://127.0.0.1:8787/ (override port with
  `npx wrangler dev --infer-origin-from-routes=false --ip 127.0.0.1 --port 8792`)
- Admin: homepage header **Access → Site Admin** (PIN from `.dev.vars`), then
  the **Tools & Solutions** tab.

**Frontend-only dev caveat:** `npm run dev` runs Vite on `0.0.0.0:3000` with no
Worker, D1 or R2. It proxies read-only `/api/*` calls to the live site and
blocks writes. Use `npm run preview` or `npm run dev:worker` to test real
Worker routes (`/tools/`, `/solutions/`, `/tools.json`, `/api/admin/tools`,
preview, admin publishing).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite frontend on port 3000 (no Worker; read-only API proxy to live site) |
| `npm run dev:worker` | Wrangler dev on `127.0.0.1:8787` with local origin inference off |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | `build`, then Wrangler dev on `127.0.0.1:8787` (local origin inference off) |
| `npm run lint` | Type check (`tsc --noEmit`) |
| `npm run keygen:signing` | Generate an ES256 key pair for signing `/tools.json`; add `-- --dev-vars` to write `.dev.vars` |
| `npm run verify:agent` | Verify JWKS, JWS signature, generated pages, discovery files and link resolution against a running server |
| `npm run deploy` | **Production deploy** (`build` + `wrangler deploy`) — only after owner approval |
| `npm run clean` | Remove `dist/` and `server.js` |

Run the verifier against a local preview or production:

```bash
npm run verify:agent -- --base http://127.0.0.1:8787
npm run verify:agent -- --base https://merqato.digital
# equivalent: node scripts/verify-agent-files.mjs --base http://127.0.0.1:8787 --verbose
```

## Environment and secrets

Local development reads `.dev.vars` (gitignored). Production values are Worker
secrets (`npx wrangler secret put <NAME>`), never committed files. Never prefix
any secret with `VITE_`.

| Variable | Required for | Notes |
| --- | --- | --- |
| `STORY_ADMIN_PIN` | Admin backoffice and all write APIs | 4-digit PIN accepted in the UI and as `Authorization: Bearer <PIN>`. Also required by `/api/admin/tools` and draft preview. |
| `STORY_PUBLISH_TOKEN` | Optional scripted publishing | Long random token (≥ 32 chars), accepted as `Authorization: Bearer <token>` alongside the PIN. |
| `TOOLS_SIGNING_JWK` | `/tools.json` (signed manifest) | Private P-256 JWK as base64url JSON or raw JSON. Without a valid value `/tools.json` returns 503; every other page still loads. |
| `TOOLS_SIGNING_KID` | Optional | Key id placed in the JWS header and JWKS; defaults to `jwk.kid`. |

Bindings configured in `wrangler.jsonc`: D1 `DB` (`merqato`), R2 `MEDIA`
(`merqato-media`), Worker assets `ASSETS` (`./dist`), and `send_email`
`INQUIRY_EMAIL` (`website@merqato.digital` → `merqato.digital@gmail.com`).
`STORY_PUBLISH_TOKEN` and `STORY_ADMIN_PIN` are checked by `worker/index.ts`.

## Analytics (PostHog)

The site uses PostHog for aggregate product analytics: pageviews, outbound clicks to tools/partners, contact CTA clicks, and contact modal opens. Autocapture and session recording are off; form values are not captured.

To enable, add `VITE_POSTHOG_KEY` (public project key, starts `phc_`) and optionally `VITE_POSTHOG_HOST` (`https://eu.i.posthog.com` for an EU project; defaults to US) to the build environment, then build and deploy. Vite inlines `VITE_*` values at build time, so an existing deployment needs a fresh build. Leave `VITE_POSTHOG_KEY` empty to disable analytics; the footer notice then falls back to the zero-telemetry text (`src/data/defaultSite.ts`).

`.env.example` remains as a reference for the legacy Vercel handlers in `api/`
and `vercel.json` (including `DATABASE_URL`). Those files are **not** used by
the Cloudflare Worker deployment; the Worker reads D1/R2 bindings instead.

### Signing key

`/tools.json` is signed with JWS JSON Serialization (ES256 / P-256) using
WebCrypto in the Worker. Only the private JWK lives in the Worker secret
`TOOLS_SIGNING_JWK`; `/.well-known/jwks.json` is derived from it at runtime by
dropping `d` (and never exposes private material).

```bash
npm run keygen:signing -- --dev-vars --kid merqato-tools-local   # local .dev.vars (gitignored)
npm run keygen:signing -- --kid merqato-tools-20261224           # print a fresh key to copy into Wrangler secrets
npx wrangler secret put TOOLS_SIGNING_JWK                        # paste the base64url value (production)
npx wrangler secret put TOOLS_SIGNING_KID                        # optional
```

Rotating the key means replacing the secret and deploying again: the new public
key appears at `/.well-known/jwks.json` and old signatures stop verifying.

## Tool registry and public routes

A single D1-backed registry (`tools` table) is the source of truth for the
public catalogue, business solutions, and every machine-readable file. Nothing
is hand-edited in `public/` or generated at build time.

- Seed migration: `db/003_tool_registry.sql` (also creates
  `tool_change_log` and `agent_request_log`).
- **Live, free:** Bangka Studio (Binturong · PhotoCraft, Tandikan · VectorCraft,
  Pawikan · PDFCraft) and Free Tools (96 browser tools).
- **Draft, paid/quotes (hidden everywhere public until published):** SUSI
  Accounting Agent OS, KAPWA Resort OS, MerQato One.
- Admin **Tools & Solutions** tab: list/create/edit/save draft/publish/publish
  changes/unpublish/duplicate/move/archive/restore/delete archived, preview an
  unsaved draft (`noindex`, blob URL), draft-from-URL (server-side metadata
  fetch only; public https hosts, redirects and private addresses blocked;
  nothing is saved or published), and the change log.
- Rules enforced server-side: drafts and archived rows never appear on any
  public page, feed or agent file; editing a live record keeps the published
  version public until **Publish changes**; publishing validates required
  fields, https URLs and slug uniqueness among non-archived rows.

### Generated routes

| Route | Source | Notes |
| --- | --- | --- |
| `/tools/` | D1 live free tools | Hub with free-tool rows, the "Ask our agent" desk (example only, not a live endpoint) and a solutions teaser. |
| `/solutions/` | D1 live business solutions | Shows an honest "nothing published yet" state when none are live. |
| `/tools/<slug>/`, `/solutions/<slug>/` | D1 live records | Worker-rendered detail pages with schema.org JSON-LD; unknown, draft, archived or wrong-kind slugs return 404. |
| `/tools.json` | D1 live + agent-publishable records | JWS JSON Serialization manifest (`ES256`); 503 if signing is not configured. |
| `/.well-known/jwks.json` | Derived from `TOOLS_SIGNING_JWK` | Public P-256 key set; never contains `d`. |
| `/.well-known/security.txt` | Static policy text | RFC 9116 fields, canonical URL per request origin. |
| `/api/tools` | Same manifest builder | Unsigned convenience JSON for same-site use. |
| `/llms.txt`, `/index.md`, `/mcp.json`, `/sitemap.xml`, `/robots.txt`, `/rss.xml` | D1 live tools + published stories | Generated per request. `/mcp.json` describes plans only and states that no MCP endpoint is live yet. |

The homepage (`/`), `/gallery` and `/stories/:id` are the existing React SPA
served from `dist/`; its compact Tools & solutions band links to `/tools/` and
`/solutions/`. Footer links point to the registry and agent files.

### API endpoints (Worker)

| Endpoint | Methods | Notes |
| --- | --- | --- |
| `/api/tools` | GET | Unsigned manifest of live, agent-publishable records. |
| `/api/admin/tools` | GET, POST | Registry admin. GET lists records + change log. POST actions: `create`, `save`, `publish`, `unpublish`, `archive`, `restore`, `delete` (archived only), `duplicate`, `move`, `inspect-url`. Requires Bearer auth. |
| `/api/admin/tools/preview` | POST | Auth-gated draft preview HTML (`noindex`); renders the posted unsaved draft. |
| `/api/stories` | GET, POST | Published stories; POST (auth) supports `draft`, `publish`, `unpublish`, `inline-image`. `?drafts=1` (auth) lists drafts. |
| `/api/stories?media=<uuid>` | GET | Serves stored story media from R2 when referenced by a published story (or when authorized). |
| `/api/gallery` | GET, POST | Gallery config; writes and `?admin=1` are auth-gated. |
| `/api/today` | GET, POST, DELETE | Daily note latest entries (`?limit=`), photo bytes (`?media=<uuid>`); writes auth-gated. |
| `/api/site-config` | GET, POST | Shared site settings; writes auth-gated. |

Auth for writes: `Authorization: Bearer <STORY_ADMIN_PIN>` or
`Authorization: Bearer <STORY_PUBLISH_TOKEN>`.

## Daily note, stories & admin

Stories and daily notes are authored in the PIN-gated admin backoffice and
stored in D1; media bytes live in R2. Each story has a reader-facing **Story**
body, a collapsed **Technical & Developer Notes** section (code blocks get
per-block copy buttons), and **Prominent links** (first row renders as the red
CTA). Inline images are resized to WebP in the browser before upload. A story
can carry up to eight **Story photos** that open full screen on click.

A **Daily note** is a short first-person entry (3–5 sentences, optional photos,
date, time and location) rendered under the site header as a dateline band; one
note per calendar day (Asia/Manila).

See [`docs/story-workflow.md`](docs/story-workflow.md) and
[`docs/examples/susi-books-story.md`](docs/examples/susi-books-story.md).

## Project structure

```
worker/          Cloudflare Worker: index.ts (router + stories/gallery/daily/site-config/inquiries),
                 registry.ts (tool registry CRUD + safe URL inspect), toolsPages.ts (HTML pages),
                 agentFiles.ts (JWS, JWKS, discovery files), schema.sql
src/             React SPA (App.tsx, components/, data/ including tools.ts + toolsManifest.ts)
db/              003_tool_registry.sql (D1 registry schema + seeds);
                 001_story_publishing.sql and 002_daily_notes.sql are legacy Neon/Postgres SQL
scripts/         generate-signing-key.mjs, verify-agent-files.mjs
docs/            agent-ready-plan.md, story-workflow.md, examples/
public/          Static assets
wrangler.jsonc   Worker config, routes, D1/R2/email bindings, assets + run_worker_first
api/, vercel.json  Legacy Vercel serverless handlers (not used by the Worker deployment)
```

## Deployment

Production runs on Cloudflare Worker `merqato-site` (D1 `merqato`, R2
`merqato-media`, assets `./dist`). Deploy only after owner approval:

1. Apply the registry migration to remote D1:
   `npx wrangler d1 execute merqato --remote --file=db/003_tool_registry.sql`
2. Set Worker secrets: `STORY_ADMIN_PIN`, `TOOLS_SIGNING_JWK`, optional
   `TOOLS_SIGNING_KID` / `STORY_PUBLISH_TOKEN`.
3. Build and deploy: `npm run deploy`.
4. Verify production: `npm run verify:agent -- --base https://merqato.digital`.

Draft business solutions stay hidden until published from the admin; nothing is
charged or connected automatically.

## Tech stack

| Layer | Tech |
| --- | --- |
| Runtime | Cloudflare Workers (`wrangler`, `compatibility_flags: ["nodejs_compat"]`) |
| Storage | Cloudflare D1 (SQLite), R2 (`merqato-media`), Cloudflare Email (`send_email`) |
| Frontend | React 19, Vite 6, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`) |
| Icons / motion | `lucide-react`, `motion` |
| Markdown | `react-markdown` + `remark-gfm` |
| Signing | WebCrypto ES256 (P-256), JWS JSON Serialization |

## Integration status

- ✅ Live site runs on Cloudflare Worker + D1 + R2, serving the React SPA, stories, daily notes, gallery, inquiries, admin publishing and discovery feeds.
- ✅ Tool registry: D1 schema + seed migration, admin **Tools & Solutions** tab, Worker-rendered `/tools/`, `/solutions/` and detail pages, signed `/tools.json` (ES256/JWS), `/.well-known/jwks.json`, `/.well-known/security.txt`, `/llms.txt`, `/index.md`, `/mcp.json`, `/sitemap.xml`, `/robots.txt`, `/rss.xml`, plus `npm run verify:agent`.
- ✅ Verified locally: 210-check verifier, API lifecycle checks, admin E2E, and browser checks at 390 / 768 / 1440 px. Production check: `npm run verify:agent -- --base https://merqato.digital`.
- ✅ PostHog analytics (optional; activates when `VITE_POSTHOG_KEY` is set at build time).
- ⚠️ No live MCP or A2A endpoint is published yet; Phase 2 (MCP server, `request_quote`, verified-agent logging, agent cards) is planned in [`docs/agent-ready-plan.md`](docs/agent-ready-plan.md) and `/mcp.json` says so.
- ⚠️ Legacy `api/` Vercel handlers and `vercel.json` remain in the repo but are not part of the Worker deployment.
- ⚠️ Production build warns that the main JS chunk is > 500 kB (pre-existing); consider code-splitting the SPA later.
- ⚠️ No license file in the repo yet.
