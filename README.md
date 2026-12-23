# MerQato Digital — merqato.digital

The primary MerQato website: **Field Notes** stories, the tools showcase
(Bangka Studio, SUSI Books, Free Tools), and a PIN-gated admin backoffice for
publishing stories, gallery images, and shared site settings.

- Live: https://merqato.digital/
- Repo: https://github.com/palawan-collective/new-website-
- Hosting: Vercel (project `merqatodigital/new-website`) behind Cloudflare DNS;
  database is Neon Postgres.

## Quick start (local)

Prerequisites: Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:3000 (dev script binds 0.0.0.0:3000)
```

If port 3000 is taken on your machine, pick another port explicitly:

```bash
npx vite --port 3055 --host 127.0.0.1
```

**Local API caveat:** plain `vite dev` does **not** run the `api/*.ts`
serverless functions. Without them the frontend falls back to the static story
list in `src/data/publishedStories.json`. To run the real Neon-backed APIs
locally, use `npx vercel dev` with real values in `.env.local` (see below).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server (frontend only) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Type check (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` and `server.js` |

## Environment

Server-only variables (never prefix with `VITE_`, never commit real values —
`.env.local` is gitignored). Copy `.env.example` to `.env.local` and fill in:

| Variable | Required for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Stories, daily notes, gallery, site-config APIs | Neon Postgres connection string, server-only. Without it the APIs return 503 (discovery formats still serve static content). |
| `STORY_ADMIN_PIN` | Admin backoffice | 4-digit PIN that unlocks publishing in the browser; also accepted as a Bearer token by the write APIs. |
| `STORY_PUBLISH_TOKEN` | Scripted publishing | Long random token (server requires ≥ 32 chars); alternative Bearer credential for the same write APIs. |

Local values: `npx vercel env pull .env.local --environment production`
downloads the variable *names* but writes secrets as `[SENSITIVE]` placeholders. Replace those with local-only values (e.g. the Neon connection string from the Neon console) before running `vercel dev`.

## Analytics (PostHog)

The site uses PostHog for aggregate product analytics: pageviews, outbound clicks to tools/partners, contact CTA clicks, and contact modal opens. Autocapture and session recording are off; form values are not captured.

To enable:
1. Create a PostHog project (Cloud US or EU) and copy its project key (starts `phc_`).
2. Add `VITE_POSTHOG_KEY` to Vercel production (and `VITE_POSTHOG_HOST` for an EU project; it defaults to `https://us.i.posthog.com`).
3. Redeploy. Vite inlines `VITE_*` values at build time, so an existing deployment needs a fresh build.

The project key is public by design and is not a secret. Leave `VITE_POSTHOG_KEY` empty to disable analytics; the footer notice then reverts to the zero-telemetry text. The footer privacy notice is defined in `src/data/defaultSite.ts`.

## Daily note

A short first-person entry — 3–5 sentences, optional photos, date, time and
where you are. It renders directly under the site header as a dateline band,
with the latest note open and earlier days behind a **Previous days** toggle.
Long notes fold to two paragraphs behind **Read the whole note** so the band
never swallows the page. Every photo is clickable and opens full screen.
The admin **Daily Note** tab is the fastest way to publish one: write, pick
photos, publish. One note per calendar day (Asia/Manila); publishing again the
same day updates it. Notes live in their own tables, so the Field Notes
timeline, RSS feed and sitemap are unaffected. Photos are resized to WebP in
the browser before upload.

A note can carry up to six photos, stored as an ordered comma-separated list of
media ids in `site_daily_notes.photo_id` — a bare id when there is only one, so
older rows need no conversion. The database role the site connects with owns
neither that table nor the `public` schema, so it cannot add a column or a new
table; growing inside the existing text column is the one change that needs no
migration and no owner rights.

## Stories & admin

Stories are authored in the admin backoffice (PIN-gated) and stored in Neon —
the database is authoritative; `src/data/publishedStories.json` is only the
static fallback. Each story has three zones: a reader-facing **Story** body, a
collapsed **Technical & Developer Notes** section (code blocks get per-block
Copy buttons on the public page), and **Prominent links** (first row renders as
the red call-to-action button). Inline images are auto-resized to WebP and
stored in Neon, served at `/api/stories?media=<id>`; cover images/videos must
be ≤ 3 MB to publish; pasting a YouTube/Vimeo link on its own line embeds a
video player.

A story can also carry up to eight **Story photos** — an ordered gallery that
renders after the story text, with every photo opening full screen on click.
Gallery photos upload through the same WebP pipeline and the same media table,
so `reader ?media=<id>` authorisation and cleanup work the same way.

Full instructions, the master copy-paste prompt for LLMs, and a worked example:

- [`docs/story-workflow.md`](docs/story-workflow.md)
- [`docs/examples/susi-books-story.md`](docs/examples/susi-books-story.md)

## API endpoints

| Endpoint | Methods | Notes |
| --- | --- | --- |
| `/api/stories` | GET, POST | GET: published stories. POST (auth): `draft`, `publish`, `unpublish`, `inline-image` actions. |
| `/api/stories?drafts=1` | GET (auth) | Server drafts, newest first. |
| `/api/stories?media=<uuid>` | GET | Serves a stored media file when a published story references it (or when authorized). |
| `/rss.xml`, `/sitemap.xml`, `/index.md` | GET | Discovery documents generated from published stories (rewrites in `vercel.json`). |
| `/api/gallery` | GET, POST | Gallery config; writes and `?admin=1` are auth-gated. |
| `/api/today` | GET, POST, DELETE | Daily note: latest entries (`?limit=`), photo bytes (`?media=<uuid>`). Writes are auth-gated. |
| `/api/site-config` | GET, POST | Shared site settings; writes are auth-gated. |

Auth for writes: `Authorization: Bearer <STORY_ADMIN_PIN>` or
`Bearer <STORY_PUBLISH_TOKEN>`.

## Project structure

```
api/            Vercel serverless handlers (stories, gallery, site-config)
db/             001_story_publishing.sql, 002_daily_notes.sql (Neon schema)
docs/           Story workflow guide + worked SUSI example
public/         Static assets
src/
  components/   AdminBackoffice, StoryBodyEditor, StoryMarkdown, StoryPage,
                StoryMedia, ToolsSection, and the rest of the UI
  data/         defaultSite, publishedStories.json (static fallback), media helpers
  types/        Shared TypeScript types (site config, stories)
  App.tsx       App shell, routing, theme, config loading
index.html      Entry HTML
vercel.json     Build settings, rewrites (/stories/:id, discovery feeds)
```

## Deployment

Push to `main` → Vercel auto-deploys to production (the custom domain
`merqato.digital` is pointed at Vercel via Cloudflare DNS). Manual deploys are
not needed. Verify after a push:

```bash
npx vercel ls new-website --scope merqatodigital   # newest deployment should be ● Ready
curl -s -o /dev/null -w "%{http_code}\n" https://merqato.digital/api/stories   # expect 200
```

## Tech stack

| Layer | Tech |
| --- | --- |
| Frontend | React 19.3, Vite 6, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`) |
| Markdown | `react-markdown` + `remark-gfm` (raw HTML is stripped: `skipHtml`) |
| Backend | Vercel serverless functions in `api/` (Express-typed handlers) |
| Database | Neon Postgres via `@neondatabase/serverless` |
| Icons | `lucide-react` |

Note: `react`/`react-dom` are currently resolved as peers of
`@vitejs/plugin-react` (installed: 19.3.1) rather than direct dependencies.
If a fresh install ever fails to resolve React, add them explicitly.

## Integration status

- ✅ Live site, Neon-backed stories/gallery/site-config APIs, PIN-gated admin
  publishing, discovery feeds (`/rss.xml`, `/sitemap.xml`, `/index.md`).
- ✅ PostHog analytics (optional; activates when `VITE_POSTHOG_KEY` is set).
- ✅ Story media (inline WebP images, covers, video embeds) served from Neon.
- ⚠️ Local `vercel dev` needs real `DATABASE_URL` / PIN values —
  `vercel env pull` only provides `[SENSITIVE]` placeholders.
- ⚠️ `package-lock.json` is generated locally but not yet tracked in git;
  commit it when the team agrees to pin installs.
- ⚠️ No license file in the repo yet.
