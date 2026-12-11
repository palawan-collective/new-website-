# Story workflow — copy-paste, images, video, and the two-audience layout

How a story is created, edited, and published in the MerQato admin, written for
the person pasting content in (no coding). Worked example:
[`examples/susi-books-story.md`](examples/susi-books-story.md).

## The three zones of every story

| Zone | Where it goes in the admin | Who reads it | What belongs there |
| --- | --- | --- | --- |
| **Story** | The big **Story** editor | Everyone | Narrative, `##` headings, screenshots, free-vs-paid comparison tables (max 3 columns), video links on their own line, plain-language steps |
| **Technical & Developer Notes** | The collapsed **Technical instructions** editor lower down | Techy readers | Every command in its own fenced block (gets a Copy button on the page), settings/variables as a table, repo links, stack notes |
| **Prominent links + Cover** | **Prominent links** rows and **Cover image or video** | Everyone | The red button is the first prominent link (e.g. “Use SUSI Books — Free”). The cover is the image/video at the top of the story |

Rules that keep the zones clean:

- No commands, environment variables, or bare URLs in the Story zone — link to the tool instead, and put the detail in Technical.
- One or two inline-code mentions in the story are fine (e.g. “it runs `pnpm db:migrate` once”); full command blocks live in Technical.
- The public page shows a “Jump to technical & developer notes ↓” link at the top whenever the Technical zone has content, so techy readers find it in one click. Non-techy readers can ignore it.

**URL/slug rule:** a story’s URL slug is fixed the first time it is published.
Choose it before first publish and never rename it afterwards (renaming breaks
links people already shared). This is why the SUSI Books story keeps its
original `merqato-digital-island-hospitality` URL even though the title changed.

## Master prompt — paste this into your LLM first

Give the LLM your raw material (notes, a draft, a repo README) plus this:

```text
Write a MerQato Field Notes story from the material below. Output exactly three
sections headed "=== STORY ===", "=== TECHNICAL ===", and "=== LINKS ===".

=== STORY ===
For everyday business owners, no coding knowledge assumed. Plain Markdown only,
no HTML. Short paragraphs. Use ## headings every 4–6 paragraphs. Use bullet
lists instead of comma runs. Include ONE comparison table (max 3 columns:
Option | Cost / where your data lives | Ready-to-use?) when the story is about
a free vs paid tool — base every cell on the material, never invent prices,
features, or testimonials. No commands, no variable names, no bare URLs
(use [text](https://…) links). End with a short closing paragraph.

=== TECHNICAL ===
For developers who want to run it themselves. Plain Markdown only, no HTML.
Every command group in its own fenced block with a language tag (```bash … ```),
one step per block. Settings/variables as a table (Variable | What it is |
Example). Examples MUST be placeholders like <your-value> — never real
passwords, tokens, or connection strings. Keep my exact commands; only fix
line-wraps.

=== LINKS ===
A numbered list of label → URL pairs for prominent buttons, best free/live
tool URL first. Nothing else.

Material:
<paste your notes / draft / README here>
```

## Admin paste-in steps

1. Unlock the admin with the publishing PIN, open the story (or **New story**).
2. Paste the `=== STORY ===` chunk into the **Story** editor.
3. Paste the `=== TECHNICAL ===` chunk into **Technical instructions**.
4. Type the `=== LINKS ===` pairs into **Prominent links** (first row = the red button).
5. **Images:** name the file first (the filename becomes the caption, e.g.
   `sales-book.png` → “sales book”), then paste the screenshot from the
   clipboard, drag it in, or use **Insert images** — it lands at your cursor,
   auto-resized to WebP. One screenshot per section is plenty.
6. **Video:** either click the **Video** button and replace `VIDEO_ID` with your
   video’s ID, or paste a YouTube/Vimeo link on its own line by itself. Both
   become a 16:9 player on the public page. A video link inside a sentence
   stays a normal link — that is intentional.
7. **Cover:** pick an image or a *short* MP4/WebM. Publishing allows up to
   3 MB; a larger file can only save as a draft on this device, and Publish
   will now tell you upfront instead of failing at the end.
8. Click **Preview** in each editor and check it reads well. Also check the
   phone width — tables scroll sideways inside their box by design, body text
   must never push the page wider than the screen.
9. **Publish** (or Save draft to revisit). Drafts go to the server only when
   the PIN is entered; without it they exist only in this browser.

## Format cheat sheet (what survives a paste)

The public page renders Markdown only — raw HTML pasted from an LLM (embeds,
cards, `<video>`) is stripped and disappears. Use these forms instead:

- Heading: `## Section title`
- Bullets: `- one item` per line
- Table:

  ```markdown
  | Option | Cost | Notes |
  | --- | --- | --- |
  | Example | Free | Description |
  ```

- Code block (one step per block, gets a Copy button):

  ````markdown
  ```bash
  pnpm install
  ```
  ```` 

- Inline code: wrap a command or variable name in single backticks.
- Link: `[words the reader clicks](https://example.com)` — bare domains like
  `susi.merqato.digital` in normal text also become links automatically.
- Image: paste the file (step 5) — never paste an `<img>` tag.
- Video: a YouTube/Vimeo URL alone on its line, or `![Watch demo](URL)`.
  Only `youtube.com`, `youtu.be`, and `vimeo.com` HTTPS links embed;
  everything else stays a plain link.

## Pre-publish checklist

- [ ] No real passwords, tokens, or `DATABASE_URL` values in the text **or visible inside screenshots** (terminal screenshots count!)
- [ ] No leftover placeholders: `VIDEO_ID`, `PASTE-…`, `<your-value>` outside clearly-labelled examples
- [ ] Every prominent link opens the right place; first row is the main free/live tool
- [ ] Preview checked at phone width; nothing overflows horizontally
- [ ] Each code block is one step and its Copy button copies cleanly
- [ ] Cover is ≤ 3 MB if publishing with a cover file
- [ ] Title, summary/pull-quote filled or intentionally auto-generated

## How the public story displays

Reader order on the page: issue/date line → title → cover → summary lede →
red prominent-link button(s) → “Jump to technical notes” (when present) →
story body (headings, tables, screenshots, video players) → collapsed
**Technical & Developer Notes** panel (every code block has its own Copy
button) → pull-quote → Operational Takeaways. The reader-facing “Markdown”
button at the top of the story copies the whole story back out as Markdown,
which is handy for reusing a story in another LLM conversation.
