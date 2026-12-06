# The static job search index (v2)

The job search runs on plain static files: no server, no database. The pipeline
(`pipeline/lib/index-builder.ts`) writes the index into `public/data/v2/`; the browser reads it with
`src/lib/jobs/engine.ts`, which fetches only the files a search needs. Shared constants, the tokenizer
and the file types are in `src/lib/jobs/index-format.ts`. Designed for ~3 million jobs on a free static
host (Cloudflare Workers static assets / Pages: ≤ 20,000 files, ≤ 25 MiB per file).

## Files

```
public/data/v2/index.json                  manifest (revalidated on every visit)
public/data/v2/b/<build>/                  one immutable build per crawl (cached for a year)
  r/<n>.json        job records: CompactJob[], `shardSize` jobs each, job id n is r/<floor(n/shardSize)>.json[n % shardSize]
  t/<k>.json        term blocks: { term: TermEntry } for a sorted range of terms; manifest.blocks[k] is its first term
  p/<n>.json        parts of long posting lists: [deltas, attrIndexes?, attrDictionary?]
  id/<k>.json       id map: { "<stable id i>": job id } with k = parseInt(i.slice(0,3), 16) >> idShift
  cube.json         { k: cell keys as deltas, n: job counts }
  suggest.json      search-box suggestions (titles, skills, companies, places with counts; popular keywords)
  site/site.json    build-time only: landing-page numbers + newest 60 jobs, home-page showcase pool
```

`<build>` is the crawl time (`20261206-041700`). Each merge writes a new build directory, then
`index.json` last, then deletes older builds. A browser holding an old manifest gets a 404 for a file of
the removed build; the engine then reloads `index.json` and retries the search once.

### Job ids and order

Jobs are sorted newest first by posting date; within a day by category, first region, level, company,
title (stable). The **job id is the rank** in that order, so "newest first" = ascending id, and
"posted within N days" or "posted since date X" is an id prefix. `manifest.dates` lists each distinct
date with its first job id. Grouping within a day puts a search's matches into fewer record files.

The CompactJob's own `i` (a hash of source + company + posting id) stays the stable id for saved jobs;
the id map turns it into the current job id.

### Terms and posting lists

Every job is indexed under:

- **word terms**: the tokens of title, company, location, skills and the English names of its countries
  (`tokenize`: lowercase, accents removed, letters/digits runs keeping a trailing `+`/`#` so `c++` and
  `c#` work, stop words and single letters other than `c`/`r` dropped);
- **filter terms** (contain `:`): `lv:<level>`, `lv:early` (any of the four early-career levels),
  `w:<mode>`, `ca:<category>`, `r:<region>`, `co:<iso2>`, `visa:yes`, `sal:yes`, `exp:2` (early-career
  posting asking 2+ years), and `nogy:<year>` (lists graduation years but not this year).

A posting list is the sorted list of job ids, stored as deltas (first value absolute). Lists of words,
countries and `nogy:` also carry each job's **attribute**, one integer packing the low-cardinality fields:

| bits | field |
| --- | --- |
| 0–2 | level (index into LEVELS) |
| 3–4 | work mode |
| 5–8 | category |
| 9–16 | region mask |
| 17 / 18 / 19 / 20 | visa yes / salary stated / early career asking 2+ years / has graduation years |

so a keyword search filters and counts facets without fetching anything else. Small lists are inline in
their term block (`{n, d, a?}`); a list over ~40 KB of JSON is split into parts of ~150–200 KB, in id order,
with a per-part attribute dictionary (`{n, p: [[firstId, lastId, count, partFile, bytes], …]}`), so a
search reads only the parts covering the ids it needs.

### Cube

`cube.json` holds the exact job count of every combination of level × mode × category × region mask ×
visa × salary × asks-2+-years × age bucket (≤3, ≤7, ≤14, ≤30, older days, counted from the crawl day).
Keys pack the attribute bits 0–19 plus the bucket in bits 20–22. About 60 KB compressed at 3M jobs.

## Searching (`engine.ts`)

`search(query, filters, page, pageSize)`, `facets(query, filters)`, `getJobsByIds(ids)`,
`countNew(filters, sinceDate)` (saved-search "N new" badges). Every fetched file is cached for the visit.

- **Keyword**: all words must match (AND); the last word is a prefix unless the query ends with a space.
  A prefix expands to at most 64 terms (most frequent first) found in at most 3 term blocks; a 1–2 letter
  prefix spanning more blocks matches only the exact word.
- **Cube plan** (no keyword, no country): totals and facet counts are exact, read from the cube (a
  graduation-year filter subtracts the `nogy:<year>` jobs). Result ids come from intersecting the filter
  lists (`lv:early` replaces the four early levels) minus `exp:2` / `nogy:` and below the date bound,
  walking windows of the id space from 0 and fetching only the parts that cover them. The initial window is
  sized from the cube count, so a page usually needs one part per list.
- **Stream plan** (keyword and/or country): the word / country lists are intersected window by window
  from id 0; other filters and the level / mode / region facets are evaluated on the attributes. Windows
  end on day boundaries. After the page is full the engine keeps reading only while the remaining parts
  fit a budget (~1.2 MB uncompressed); if it reaches the end, counts are exact, otherwise they are
  extrapolated from the whole days read (`exact: false`, shown as "About N" and "~N"; within ~3% in tests
  at 3M jobs). One call never reads more than ~2.5 MB of new parts (≈ 700 KB on the wire); "Show more"
  continues from the cached parts.
- **Facets**: for level, work mode and region, the count of jobs matching every filter except that
  facet's own selection.
- **Default view** (no filters): `index.json` + the first record file; global counts from the manifest.
- **Saved jobs**: one id-map bucket per id (≈ 60 KB compressed each at 3M jobs) plus the record files.

The website also builds pages at build time without loading the job list: `src/lib/jobs/showcase.ts`
reads `meta.json`, the manifest and `site/site.json` (home page count and "Hiring now", the landing pages
in `src/lib/jobs/segments.ts`, the sitemap). `pipeline/telegram-digest.ts` uses the engine on Node.

## Measured at 3 million jobs

Synthetic data (`pnpm index:synth --n 3000000`): real postings as templates for titles, locations, skills
and salaries, with ~300K generated companies, generated URLs and dates, all levels (≈20% early career).
Machine: Apple M-series laptop, Node 26.

Build: finalize (dedupe, cap, sort) 18 s + index 43 s, peak RSS 3.0 GB.

| | |
| --- | --- |
| files | **7,830** (4,999 record files of 600 jobs, 805 term blocks, 1,510 parts, 512 id-map buckets, cube, suggestions, site file, manifest) |
| total size | 1.46 GB uncompressed (records ≈ 1.0 GB) |
| largest file | `site/site.json` 1.5 MB (build-time only); largest searched file ≈ 200 KB |

`pnpm index:bench --dir <dir>`: transfer on a cold cache = sum of fetched files compressed with
brotli quality 4 (what a CDN uses on the fly) / gzip -6; time = engine time with files read from disk
(add network round trips: most searches need 2–3 sequential rounds).

| search (first page of 20) | files | raw | brotli | gzip | engine ms | total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| initial /jobs/ view (no filters) | 2 | 227 KB | **43 KB** | 45 KB | 2 | 2,998,978 |
| early career + Europe (filters only) | 8 | 1,365 KB | **238 KB** | 241 KB | 12 | 234,543 |
| "software engineer" + remote | 12 | 2,274 KB | **593 KB** | 607 KB | 17 | ~22,000 |
| "python" + Germany + senior | 6 | 1,027 KB | **268 KB** | 270 KB | 5 | ~6,700 |
| "data analy" (prefix) + internship + visa (very sparse, worst case) | 14 | 2,877 KB | **834 KB** | 834 KB | 26 | ~8 |
| "kotlin" + new grad / entry (sparse) | 14 | 2,622 KB | **522 KB** | 547 KB | 16 | 2,064 (exact) |
| United States + mid + last 7 days | 9 | 1,736 KB | **336 KB** | 348 KB | 12 | ~130,000 |
| search-box suggestions (first focus) | 1 | 92 KB | 33 KB | 32 KB | | |
| saved jobs, 5 ids | 7 | | 306 KB | | 5 | |

Every search stays under the ~1.5 MB budget; the default view is far under 300 KB. Records dominate
sparse searches (each result can sit in a different 600-job file, ≈ 40 KB compressed), postings dominate
dense keyword searches.

Correctness: `pipeline/index.test.ts` builds small indexes with tiny file sizes (so lists split into
many parts and blocks) and checks every search against the reference filter (`matchesFilters` in
`src/lib/jobs/filter.ts`): same jobs in the same order, exact totals and facets when `exact`, paging,
id lookups, "new since" counts and recovery from a replaced build.

## Tuning

`buildIndex` options: `shardSize` (default: at least 500, growing with the job count so record files
stay ≤ ~5,000: 600 at 3M), `bigTermBytes` (40 KB), `partBytes` (240 KB target, ~150–200 KB actual),
`blockBytes` (160 KB). Id-map buckets: ~4,000 ids each, at most 512.
Engine budgets: `COUNT_BUDGET`, `CALL_BUDGET`, `MAX_PREFIX_TERMS`, `MAX_PREFIX_BLOCKS` in `engine.ts`.
Beyond 3M jobs the record files grow to keep the file count down, so each sparse search transfers a
little more; the other file kinds grow slowly (≈ 2,800 files at 3M).
