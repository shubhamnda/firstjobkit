# FirstJobKit

Free job search and free job search tools, in every country. Students and new graduates are the
main audience; the job search covers every level.

- **Jobs:** every level from internships, new grad, entry-level and apprenticeships to mid,
  senior and lead roles, crawled daily from company career boards on 17 hiring systems
  (Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Recruitee, Workday, Personio, Teamtailor,
  BambooHR, Breezy, JazzHR, Jobvite, Pinpoint, Rippling, Oracle, Comeet) plus public job feeds
  (Remote OK, Remotive, Himalayas, Jobicy, Arbeitnow). Keyword search with suggestions, filters for
  level (one tap for "Early career"), work mode, region, country, field, salary shown, visa
  sponsorship, graduation year, and "hide early-career jobs asking 2+ years". Saved jobs, saved
  searches with "new since last visit", and RSS feeds for alerts. Built to scale to ~3 million jobs
  as static files (see [docs/SEARCH-INDEX.md](docs/SEARCH-INDEX.md)).
- **21 tools** that run entirely in the browser — nothing typed or uploaded leaves the device,
  no account:
  - Resume: resume builder (PDF), resume and job match, PDF readability test, bullet point checker, job post decoder
  - Applying: cover letter writer, referral and cold messages, follow-up planner, application answer bank, LinkedIn headline and summary
  - Tracking: application tracker (board, list, CSV/JSON import and export)
  - Interviews: interview question bank, STAR story builder, mock interview timer, questions to ask the interviewer
  - Offers: take-home pay (8 countries), offer comparison, salary converter, negotiation script
  - Safety: job scam checker, offer letter check

- **App shell:** a sidebar with every tool group, Ctrl K search, light and dark themes, recent and
  favourite tools, and Settings to back up, restore or clear everything saved in the browser.
- **Drop anything:** on the home page, drop a resume PDF or paste a job post, offer letter, recruiter
  message or resume bullets. It guesses what it is and opens the right tool with it filled in.
- **Sponsor slots** on the home page and `/sponsor/`, which keep the tools free.

The whole site is a static export: no server, no database, free to host.

## Run it

Needs Node 22+ and pnpm.

```bash
pnpm install
pnpm crawl:sample      # quick: 150 boards + the job feeds into pipeline/.cache/sample-data
pnpm crawl             # full: every board into public/data (hours; CI splits it into parts)
pnpm dev               # http://localhost:3000
pnpm test              # tool logic + crawler, index and engine tests
pnpm build             # static site in out/
```

To try the site with the sample crawl, copy it in place:
`rm -rf public/data && cp -r pipeline/.cache/sample-data public/data`.
`public/data/` is generated and git-ignored; without it the job search says the jobs are still
being collected.

The job search reads a static search index, `public/data/v2/`, with `src/lib/jobs/engine.ts`:
the format and the measured transfer sizes are in [docs/SEARCH-INDEX.md](docs/SEARCH-INDEX.md).
The crawler, its classifier and how to add companies are described in
[pipeline/README.md](pipeline/README.md).

## Deploy for free (Cloudflare)

The site is plain static files served by a Cloudflare Worker with static assets, on the free plan
(at most 20,000 files and 25 MiB per file; the site uses ~750 files plus the job index, which stays
under ~8,000 files even at 3 million jobs). The Worker is **black-wind-9365**, configured in
[`wrangler.jsonc`](wrangler.jsonc) to serve `./out`, and `firstjobkit.site` is attached to it.

### Daily crawl and deploy (GitHub Actions, free runners)

`.github/workflows/crawl-and-deploy.yml` runs every day at 22:30 UTC (04:00 IST) and on demand
(Actions → **Crawl jobs and deploy** → Run workflow):

1. runs the pipeline tests;
2. crawls in 8 parallel parts (`pnpm crawl --part i/8`, each under GitHub's 6-hour limit);
3. merges the parts into the search index (`pnpm merge`), keeping the board health and
   first-seen caches between runs;
4. builds the site and checks the file limits;
5. deploys `out/` with `cloudflare/wrangler-action` running `wrangler deploy`;
6. optionally posts a Telegram digest.

One-time setup:

1. Push the repository to GitHub.
2. In Cloudflare: **My Profile → API Tokens → Create Token** with the *Edit Cloudflare Workers*
   template (Account: Workers Scripts Edit) for your account. Copy your **Account ID** from the
   Workers & Pages overview.
3. In GitHub: **Settings → Secrets and variables → Actions** → add the secrets
   `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Optional repository variables: `SITE_URL` (default `https://firstjobkit.site`),
   `GOOGLE_SITE_VERIFICATION`; optional Telegram digest: a `TELEGRAM_BOT_TOKEN` secret and a
   `TELEGRAM_CHAT_ID` variable.
5. Run the workflow once by hand.

### The firstjobkit.site domain

The domain is registered elsewhere with its nameservers pointed to Cloudflare. In Cloudflare open
**Workers & Pages → black-wind-9365 → Settings → Domains & Routes → Add → Custom domain**, enter
`firstjobkit.site` (and `www.firstjobkit.site` if wanted); Cloudflare creates the DNS records and the
certificate. The build uses `https://firstjobkit.site` for canonical URLs, the sitemap, share cards
and RSS links.

### Deploy by hand

```bash
pnpm crawl && pnpm build        # or copy a crawl into public/data first
npx wrangler login              # once
npx wrangler deploy             # uploads out/ to the Worker in wrangler.jsonc
```

Any other static host works too: upload `out/` (set `BASE_PATH` if it is served from a sub-path).
Search index builds live under `/data/v2/b/<build>/` and never change, so `public/_headers` lets
browsers cache them for a year while `/data/v2/index.json` is always revalidated.

## SEO

- Every page has its own title, description, canonical URL and share card (`/og/<page>.png`, drawn at build).
- `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `llms.txt` and a favicon are generated.
- Structured data: WebSite with a search box, Organization, FAQPage (home), WebApplication + breadcrumbs (tools).
- 66 server-rendered job landing pages (`/jobs/internships/`, `/jobs/remote-jobs/`, `/jobs/senior-jobs/`,
  `/jobs/software-engineering-internships/`…) so search engines can read real job lists. Edit them in
  `src/lib/jobs/segments.ts`; the pipeline precomputes each page's numbers and newest 60 jobs.
- After deploying: add the site to [Google Search Console](https://search.google.com/search-console) and
  Bing Webmaster Tools, submit `https://firstjobkit.site/sitemap.xml`, and set the
  `GOOGLE_SITE_VERIFICATION` repository variable to the code from the HTML-tag method.

### Build settings

| Variable | Meaning |
| --- | --- |
| `BASE_PATH` | Sub-path the site is served from, e.g. `/firstjobkit`. Empty for a domain root. |
| `NEXT_PUBLIC_REPO_URL` | Link to the source code, shown in the footer and About page when set. |
| `NEXT_PUBLIC_SITE_URL` | The public address, for canonical URLs, sitemap and share cards (default `https://firstjobkit.site`). |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Google Search Console verification code (optional). |
| `SITE_URL` | Absolute site URL used in RSS links (crawler; default `https://firstjobkit.site`). |
| `CRAWL_CONCURRENCY` | Crawler requests in flight (default 16). |
| `CRAWL_DEADLINE_MIN` | Stop starting new boards after this many minutes (CI sets 300). |

## Sponsors and contact

- Contact details (email and X) are in `src/lib/site.ts` → `SITE.contact`.
- To show a paid sponsor, add it to `src/lib/sponsors.ts`. Filled slots are labelled "Sponsored by";
  the rest show "Your brand here" and link to `/sponsor/`.

## Project layout

```
src/app/                 pages (home, jobs, alerts, tools/<slug>, about, credits, privacy, terms)
src/components/shell/    sidebar, top bar, Ctrl K search, icons, tool cards
src/components/home/     hero card, drop box, hiring panel, sponsor slots
src/components/          job search, one folder per tool
src/lib/jobs/            job schema shared with the crawler, search index format and engine, filters, labels
src/lib/text/            shared text analysis (skills, sections, experience, salary, counts)
src/lib/tools/<slug>/    pure logic for each tool, with unit tests
src/lib/tools.ts         tool registry (names, groups, summaries)
pipeline/                crawler, classifier, index builder, company seed lists, job feeds
docs/BUILDING-TOOLS.md   conventions for adding a tool
docs/SEARCH-INDEX.md     the static search index format and its measured costs
```

## Open source

Built with Next.js, React, PDF.js, React-pdf, Lucide icons and Tailwind CSS, and company lists
from MIT/CC0 projects. Everything used, and every public job feed, is listed on `/credits` and in
[CREDITS.md](CREDITS.md). Jobs from a feed show the feed's credit and link to the feed's own posting.
Job postings belong to the employers; the site stores only titles, locations, dates, links and
derived tags, and always links to the employer's own posting.
