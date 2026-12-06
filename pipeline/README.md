# FirstJobKit job pipeline

Crawls public, keyless job-board APIs of company career boards on 17 hiring systems, plus five public
job feeds, classifies every posting (internship → lead), and writes the static search index, landing-page
data, RSS feeds and `meta.json` into `public/data/` (shapes: `src/lib/jobs/schema.ts`,
`src/lib/jobs/index-format.ts`; index format: [docs/SEARCH-INDEX.md](../docs/SEARCH-INDEX.md)).

## Run

```bash
pnpm install
pnpm crawl                 # full crawl -> public/data   (hours: CI splits it into parts)
pnpm crawl:sample          # 150 boards + the feeds -> pipeline/.cache/sample-data (~2–3 min)
pnpm crawl --part 3/8      # one part of the boards -> pipeline/.cache/parts/part-3.*
pnpm merge                 # every part in pipeline/.cache/parts -> public/data
pnpm test:pipeline         # classifier, levels, index + engine, outputs, fetchers, feeds
pnpm index:synth --n 3000000 --out pipeline/.cache/synth   # synthetic jobs at scale (no network)
pnpm index:bench --dir pipeline/.cache/synth               # transfer and time of typical searches
```

Flags (`pnpm crawl <flags>` or `pnpm tsx pipeline/crawl.ts <flags>`):

| flag | meaning |
| --- | --- |
| `--sample N` | crawl N boards spread across all ATSs |
| `--ats greenhouse,lever` | only these ATSs |
| `--levels all\|early` | keep every level (default) or only internship / apprenticeship / new grad / entry |
| `--part i/N` | crawl only the boards whose key hashes (FNV-1a) to part i of N, and write a partial result: `part-i.ndjson` (one job per line), `part-i.report.json`, `part-i.health.json`, `part-i.seen.json`. Part 1 also runs the feeds. |
| `--parts-dir DIR` | where parts are written / read (default `pipeline/.cache/parts`) |
| `--no-feeds` | skip the public job feeds |
| `--out DIR` | output directory (default `public/data`; `pipeline/.cache/sample-data` with `--sample`) |
| `--recheck-dead` | also retry boards that returned 404 on earlier runs |

`pnpm merge` flags: `--parts-dir DIR`, `--out DIR`, `--min-jobs N` (refuse to publish fewer jobs).

Env: `SITE_URL` (RSS links; default `https://firstjobkit.site`), `CRAWL_CONCURRENCY` (default 16),
`CRAWL_DEADLINE_MIN` (stop starting new boards after this many minutes, so a part ends inside CI's
6-hour limit), `WORKABLE_DETAIL_BUDGET`.

Outputs:

- `public/data/v2/index.json` + `public/data/v2/b/<build>/…` — the search index (records, term
  blocks, posting parts, id map, cube, suggestions) and `site/site.json` (numbers and newest 60 jobs of
  every landing page in `src/lib/jobs/segments.ts`, and the home page's showcase pool)
- `public/data/meta.json` — `JobsMeta` summary (counts, feeds, `index` = current build directory)
- `public/data/feeds/*.xml` — RSS 2.0, 100 newest items each (all, early career, per level, per region,
  big categories, visa sponsorship). Jobs from feeds that forbid redistribution are left out.
- `pipeline/.cache/last-run.json` — run report: per-ATS tried/ok/dead/failed, feeds, drop reasons, failures
- `pipeline/.cache/health.json` — board health; a board that 404s on 2 consecutive runs is skipped for 14 days
- `pipeline/.cache/first-seen.json` — first-seen dates of postings whose source gives no date

## Scale

Designed for ~500K boards and ~3M jobs on free GitHub runners: 8 crawl parts run in parallel (matrix
jobs, each under 6 hours), then one job merges them (dedupe, cap, sort, index) in a few minutes. At 3M
synthetic jobs the merge + index build takes ~70 s and ~3 GB of memory; the index is ~7,850 files
(~1.5 GB uncompressed). See docs/SEARCH-INDEX.md for the numbers.

## Politeness

User-Agent `FirstJobKitBot/1.0 (+https://firstjobkit.site)`, max 16 requests in flight overall, per-host
limits (8 by default; fewer for shared hosts such as Workable, SmartRecruiters, Recruitee subdomains,
Workday clusters, JazzHR, Jobvite and Comeet) and minimum spacing on rate-limited hosts, 15 s timeout,
3 retries with exponential backoff (honours `Retry-After` on 429). 404s are never retried. Board workers
per ATS come from `BOARD_WORKERS` in `ats/index.ts`. Fetchers that need one extra request per posting
for the description only make it for postings whose title / structured fields look early-career
(the description decides the early level, "asks N+ years" and graduation years); every other posting is
kept from its list data and classified from title and structured fields.

## Endpoints

| ATS | seed slug | list | detail (early-career-looking postings only) |
| --- | --- | --- | --- |
| Greenhouse | board token | `boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true` | – |
| Lever | site (`eu` for api.eu) | `api.lever.co/v0/postings/{slug}?mode=json` | – |
| Ashby | board name | `api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true` | – |
| SmartRecruiters | company id | `api.smartrecruiters.com/v1/companies/{id}/postings?limit=100&offset=…` | `…/postings/{postingId}` |
| Workable | account | `apply.workable.com/api/v1/widget/accounts/{slug}` | `apply.workable.com/api/v2/accounts/{slug}/jobs/{shortcode}` |
| Recruitee | subdomain | `{slug}.recruitee.com/api/offers/` | – |
| Workday | `{tenant}.wd{N}/{site}` | `POST {tenant}.wd{N}.myworkdayjobs.com/wday/cxs/{tenant}/{site}/jobs` | `…/wday/cxs/{tenant}/{site}{externalPath}` |
| Personio | company (`eu: false` for .com) | `{slug}.jobs.personio.de/xml` | – |
| Teamtailor | career-site host | `https://{host}/jobs.rss` (robots.txt respected) | – |
| BambooHR | company | `{slug}.bamboohr.com/careers/list` | `{slug}.bamboohr.com/careers/{id}/detail` |
| Breezy HR | company | `{slug}.breezy.hr/json` | posting page (JSON-LD) |
| JazzHR | company | `app.jazz.co/feeds/export/jobs/{slug}` | – |
| Jobvite | company | `jobs.jobvite.com/{slug}/jobs` (HTML) | `jobs.jobvite.com/{slug}/job/{id}` (JSON-LD) |
| Pinpoint | company | `{slug}.pinpointhq.com/postings.json` | – |
| Rippling | company | `ats.rippling.com/api/v2/board/{slug}/jobs?page=N&pageSize=50` | `api.rippling.com/platform/api/ats/v1/board/{slug}/jobs/{id}` |
| Oracle Recruiting Cloud | `{host}\|{siteNumber}` | `{host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions?…` | `…/recruitingCEJobRequisitionDetails?…` |
| Comeet | `{company}/{uid}` | `www.comeet.com/jobs/{company}/{uid}` (embedded JSON) | – |

Pinpoint, list-only Rippling, Jobvite and BambooHR postings have no posted date and JazzHR only a creation
date: an undated posting keeps the date it was first seen (`first-seen.json`), so it isn't "new" every day.

| Feed | endpoint | credit shown | redistribution |
| --- | --- | --- | --- |
| Remotive | `remotive.com/api/remote-jobs` | Source: Remotive | not allowed: kept out of RSS, digests, structured data |
| Remote OK | `remoteok.com/api` | Source: Remote OK (followed link, no logo) | allowed |
| Himalayas | `himalayas.app/jobs/api` | Source: Himalayas (himalayas.app) | not allowed: kept out of RSS, digests, structured data |
| Jobicy | `jobicy.com/api/jobs` | Source: Jobicy (jobicy.com) | allowed |
| Arbeitnow | `www.arbeitnow.com/api/job-board-api` | Source: Arbeitnow (arbeitnow.com) | allowed; free for non-commercial use only |

Feed jobs show their credit (`src/lib/jobs/sources.ts`, kept in step with `feeds/index.ts` by a test) and
their apply button opens the feed's own URL unchanged. **Arbeitnow must be switched off (or licensed) if
the site ever charges users.**

## Adding companies

Add entries to `pipeline/companies/custom.json` (checked first, so it overrides names):

```json
[
  { "url": "https://jobs.lever.co/acme", "name": "Acme" },
  { "ats": "greenhouse", "slug": "examplecorp", "name": "Example Corp" },
  { "ats": "personio", "slug": "acme", "name": "Acme", "eu": false }
]
```

Seed files are `pipeline/companies/<ats>.json` (format: `companies/FORMAT.md`). A missing seed file is
skipped, and a seed file for an ATS without a fetcher is reported and skipped. How the lists are rebuilt
from open-source sources is described in `pipeline/scripts/` and `CREDITS.md`; only use sources under
MIT / Apache-2.0 / BSD / ISC / CC0 and list them in `CREDITS.md`.

## How classification works (`lib/classify.ts`)

Every posting gets a level. Early-career levels come first and use the original, precision-first rules;
everything else is experienced.

1. **Early career** (`classifyJob`, unchanged): a posting is internship / apprenticeship / new grad / entry
   only with a positive signal and no seniority signal.
   - Roles *about* students (campus recruiters, internship coordinators, graduate-programme managers,
     apprenticeship assessors…) and hard seniority in the title (senior, staff, lead, principal, director,
     head of, VP, chief, experienced, mid-level, partner, professor, attorney…, level markers `II`, `III`,
     `Level 3`, `L5`, `SDE-2`, `Analyst 2`; ignored for apprenticeships) are not early-career.
   - Title cues set the level (priority apprenticeship > internship > new grad > entry): apprentice,
     Ausbildung, alternance; intern, co-op, Werkstudent, Praktikum, stage, placement year, summer analyst,
     thesis; new grad, graduate programme, campus hire, class of 20xx, fresher, early career, rotational
     programme, trainee solicitor, V.I.E.; junior, entry-level, trainee, "Engineer I", "Associate X"
     (not Associate Director / banking / law Associate).
   - Neutral titles are early-career only when a structured ATS field says intern / entry level (with
     early-career wording and a real category) or the description says so explicitly.
   - **Hidden experience (`y`)**: the largest "N+ years of experience" in the text. An early-career posting
     asking ≥ 5 years is dropped; 1–4 is stored so the site can flag "Asks N+ years".
   - **Graduation years (`gy`)**: "class of 2027", "graduating in May 2026", "2025/2026 batch", …
2. **Experienced** (`experiencedLevel`), when the posting is not early-career:
   - **lead**: chief / CxO, VP, president, director, head of, principal, staff, lead / team leader,
     distinguished / fellow, partner, supervisor, people managers ("Engineering Manager", "Store Manager";
     not IC manager titles such as Product / Project / Account Manager), Teamleiter / Leiter / jefe / gerente,
     L6+ / M-levels.
   - **senior**: senior / sr, experienced / expert, III–VI and "Engineer 3–5", Level 3–5, L5, architect,
     professor.
   - **mid**: mid-level, intermediate, II / "Engineer 2", Level 2, L3–L4; also an optional structured
     `hints.level` from the ATS; anything unclear is mid.
   - `y` and `gy` are not stored for experienced postings.

Other fields: category (`lib/category.ts`), location → ISO2 countries + regions (`lib/geo.ts`), work mode,
visa (`lib/visa.ts`), salary (`lib/salary.ts`), skills (`lib/skills.ts`, ≤ 8 tags). Postings older than
60 days are dropped. Duplicates are merged across sources (same company without legal suffixes + title +
location → the newest; on a tie, the company's own board over a feed), and each company keeps at most 20
postings per base title. Within a day, jobs are ordered by category, region and level so a search's
results sit in few record files. Descriptions are never written out.
