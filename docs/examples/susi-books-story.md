# Example: SUSI Books story, restructured for paste-in

Built from the live story text (your words, restructured — review and edit
before publishing). Full method: [`../story-workflow.md`](../story-workflow.md).

How to use:

1. Copy the **STORY** block into the admin **Story** editor.
2. Copy the **TECHNICAL** block into **Technical & Developer Notes**.
3. Type the two links below into **Prominent links** (they are not pasted into an editor).
4. Look for `<!-- ADMIN: … -->` comments — they are invisible on the public
   page. Replace them with a screenshot/video where marked, or delete them.
5. Preview, then Publish.

Slug note: this story keeps its existing URL
(`merqato-digital-island-hospitality`) so links already shared keep working.
The title is what readers and search engines see.

## Prominent links (type into the UI, in this order)

1. **Use SUSI Books — Free** → https://susi.merqato.digital/
2. **Source code (branch bir-compliance)** → https://github.com/palawan-collective/palawan-books

## STORY — paste into the Story editor

````markdown
Last year Aling Nena asked me to help with her BIR papers. She runs a bakery in Puerto Princesa, four employees, a display case that fogs up every morning, and a bookkeeping system made of three things: a notebook, a shoebox, and a deep faith that she would remember everything.

She did not remember everything.

To be fair to her, it worked for years. Then a letter came asking for her Sales Book, her Purchase Book, and her quarterly VAT return. Three documents that sound simple until you try to produce them from a shoebox. I sat on her counter with a cold pan de sal and a growing sense of doom while she explained, very reasonably, that the receipts were all there, just not in order, and some of them were in the car.

The receipts were not all there.

## The tools assumed she already knew the answer

That's the thing nobody tells you about bookkeeping software. It isn't really built for people who don't already understand bookkeeping. It's built for people who do, and who want to do it faster. Open QuickBooks as a bakery owner with no accounting background and you'll spend the first hour wondering what a chart of accounts is and the second hour wondering if you've been doing business wrong your whole life.

Excel isn't a solution either. Excel is a rumor with formulas. It will happily let you type a date as text and then punish you six months later when nothing adds up.

And the paid tools aren't bad. Xero and QuickBooks are genuinely well made. They're just not free, and more importantly, your business records live in their building. Your sales, your expenses, your employees' payroll, sitting on a server owned by a company you'll never meet. If that doesn't bother you, fine. But it bothered me. Your books are the most personal paperwork your business has. It's a bit like keeping your birth certificate in your ex's apartment. Technically safe. Emotionally strange.

Also, have you seen a small business owner's camera roll? Forty percent receipts, thirty percent memes, thirty percent GCash screenshots, and the receipts are the ones fading fastest.

## So I built SUSI Books

It's a free, web-based bookkeeping app made for Philippine businesses. Sales, expenses, invoices, and payroll all go in one place, and it produces the books BIR actually asks for. Sales Book, Purchase Book, quarterly VAT Form 2550Q. Sequential invoice numbering, Form 2303 handling, peso amounts, GCash payroll fields, employee records. The local details are built in from the start, not taped on afterward like a pesos sign over a dollar menu.

<!-- ADMIN: insert a SUSI Books dashboard screenshot here — paste the image at the cursor in the editor; rename the file first (e.g. susi-dashboard.png) so the caption reads well. -->

It also doesn't need you to have an accounting degree, which is good, because I don't have one. I once filed merienda under business expenses and then felt personally attacked when the receipt faded.

| Option | Cost and your data | BIR books |
| --- | --- | --- |
| Notebook, shoebox, memory | Free, until the letter arrives | You write them by hand |
| Excel | A spreadsheet, plus your weekends | Manual formulas |
| QuickBooks / Xero | Paid subscription, records in their cloud | Export and convert |
| SUSI Books | Free, records in your own database | Sales Book, Purchase Book, Form 2550Q |


What it does out of the box:

- Sales Book and Purchase Book, ready for BIR
- Quarterly VAT Form 2550Q in one click
- Sequential invoice numbering and Form 2303
- Sales, expenses, invoices, payroll, inventory, and reports in one place
- Philippine-localized amounts and fields
- A free alternative to the paid subscriptions

## The part I actually care about

Your data stays in your own database. Not ours, not a vendor's, not a third party's. Yours.

Think of it as owning your own filing cabinet instead of renting a drawer in someone else's office. You can run SUSI Books on your own laptop, on a cheap server, or just use the live site. Back it up, move it, self-host it, take it somewhere else entirely. The records belong to you, which is how records are supposed to work.

It's free because I want to put genuinely useful open-source tools in the hands of local businesses. Your data isn't the product here. Those are two different business models and only one of them deserves to be called a gift.

If you just want to use it, that's the whole post. Go to [susi.merqato.digital](https://susi.merqato.digital/), poke around, see if the BIR forms look right to you. It's also listed on [merqato.digital](https://merqato.digital) under Tools for everyday work, next to Bangka Studio.

The rest of this is for the people who want to run it themselves, because the first thing half of my friends asked was can I self-host it, and the answer is yes.

<!-- ADMIN: paste a YouTube/Vimeo demo link on its own line here to embed the player, or delete this comment. -->

That's the whole thing. I built it because the alternative was a shoebox, and for a while there the shoebox was winning. Aling Nena now keeps her receipts in a folder on her phone and yells at me when the app updates. Progress.

SUSI Books is free. Your data is yours. That's the point.
````

## TECHNICAL — paste into Technical & Developer Notes

````markdown
The stack is Next.js 16 with React 19 and TypeScript, Tailwind CSS 4, and shadcn/Radix for the UI. PostgreSQL 16 through Drizzle ORM. MinIO or any S3-compatible bucket for receipts and uploads. Auth.js v5 for login. Docker Compose and pnpm on Node 22. Stripe, Resend, Trigger.dev, and the PDF renderer are all optional and can stay switched off forever if you don't need billing, email receipts, or background jobs.

The point of all that, beyond the fact that I like these tools: there's no vendor cloud in the middle. Your data sits in your own Postgres database. Run it on your machine, on a VPS you keep forgetting to cancel, or against a free-tier cloud backend. If you get annoyed with this project you can walk away and take every row with you. That's the feature.

Repo's here: [github.com/palawan-collective/palawan-books](https://github.com/palawan-collective/palawan-books), branch `bir-compliance`.

You need three values to get it running. Everything else can be blank.

```bash
DATABASE_URL=postgresql://user:pass@host:5432/dbname
AUTH_SECRET=<openssl rand -base64 32>
NEXT_PUBLIC_APP_URL=http://localhost:3100
```

## Option A — fully local, costs nothing

```bash
git clone -b bir-compliance https://github.com/palawan-collective/palawan-books.git
cd palawan-books
cp .env.example .env.production
```
fill the 3 values above plus POSTGRES/S3 passwords

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml -f docker-compose.local.yml up -d --build
```

first run on a fresh database only:
```bash
docker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm migrate
```

Open [http://localhost:3100](http://localhost:3100) — `/api/health` should return status ok.

Yes, there's a migrate step. It's Docker. There's always a migrate step.

Your data ends up in the pgdata and miniodata volumes, which is to say on your machine, where you will lovingly forget to back it up. Please back it up. pg_dump is right there and it takes ten seconds.

## Option B — free cloud backend, app wherever you want it

Make a Postgres project on Neon's free tier and copy the DATABASE_URL.

Point storage at Cloudflare R2's free tier, 10 GB, and set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY. Or keep MinIO local like in Option A.

| Variable | What it is | Example |
| --- | --- | --- |
| `S3_ENDPOINT` | Where the bucket lives | Your R2 or MinIO endpoint |
| `S3_BUCKET` | Bucket for receipts and uploads | e.g. `susi-uploads` |
| `S3_ACCESS_KEY_ID` | Storage access key | Never paste a real one |
| `S3_SECRET_ACCESS_KEY` | Storage secret | Never paste a real one |


Run the app against them:

```bash
DATABASE_URL=<neon-pooler-url> pnpm db:migrate
pnpm build && pnpm start
```

Set NEXT_PUBLIC_APP_URL to wherever you're hosting it and you're done. Nothing paid is required for the core bookkeeping. Stripe, Resend, and Trigger.dev only matter if you want billing, email receipts, or background jobs.
````

## Admin notes for this story

- Cover suggestion: a clean SUSI Books dashboard screenshot (same file you
  paste in the story works well), image only, under 3 MB when publishing.
- Video: paste a short SUSI Books demo link (YouTube/Vimeo) on its own line
  where the ADMIN comment sits near the end of the story — or skip video
  entirely; the story reads fine without it. The red “Use SUSI Books — Free”
  button is the fallback path.
- The comparison table is a suggested insert, edited from the story’s own
  claims. Adjust any cell before publishing.
