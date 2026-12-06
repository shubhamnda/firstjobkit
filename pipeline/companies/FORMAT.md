# Company seed files

One file per ATS: `pipeline/companies/<ats>.json`, an array of `{ "name": string, "slug": string, "eu"?: boolean }`.
`name` is the company's display name; `slug` identifies its board. Slug format per ATS:

| ATS | slug | board URL it maps to |
| --- | --- | --- |
| greenhouse | board token | boards-api.greenhouse.io/v1/boards/{slug} |
| lever | site name (`eu: true` for api.eu.lever.co) | jobs.lever.co/{slug} |
| ashby | board name | jobs.ashbyhq.com/{slug} |
| smartrecruiters | company id | jobs.smartrecruiters.com/{slug} |
| workable | account | apply.workable.com/{slug} |
| recruitee | subdomain | {slug}.recruitee.com |
| workday | `{tenant}.wd{N}/{site}` | {tenant}.wd{N}.myworkdayjobs.com/{site} (e.g. `nvidia.wd5/NVIDIAExternalCareerSite`) |
| icims | full subdomain | {slug}.icims.com (e.g. `careers-acme`) |
| personio | company | {slug}.jobs.personio.de (or .com, set `eu: false` for .com) |
| teamtailor | career-site host | {slug} (e.g. `careers.acme.com` or `acme.teamtailor.com`) |
| bamboohr | company | {slug}.bamboohr.com/careers |
| breezy | company | {slug}.breezy.hr |
| jazzhr | company | {slug}.applytojob.com |
| jobvite | company | jobs.jobvite.com/{slug} |
| pinpoint | company | {slug}.pinpointhq.com |
| rippling | company | ats.rippling.com/{slug} |
| oracle | `{host}|{siteNumber}` | https://{host}/hcmUI/CandidateExperience/en/sites/{siteNumber} (e.g. `eeho.fa.us2.oraclecloud.com|CX_1`) |
| successfactors | `{host}|{company}` | https://{host}/career?company={company} |
| comeet | `{company}/{uid}` | www.comeet.com/jobs/{company}/{uid} |

A seed file may be missing (that ATS is then skipped). Every source used to build a seed file must be
permissively licensed (MIT, Apache-2.0, BSD, ISC, CC0) or public web data (Common Crawl), and is listed
in CREDITS.md and pipeline/companies/_sources.json.

## Refreshing the seed files (discovery + validation)

The seed files are grown and pruned by three scripts in `pipeline/scripts/` (progress is
logged to `pipeline/.cache/discovery.log`, intermediate data lives in
`pipeline/.cache/discovery/`, every step is resumable):

```bash
# 1. permissively licensed repos (MIT/Apache-2.0/BSD/ISC/CC0 only; check each with
#    `gh repo view OWNER/REPO --json licenseInfo` and list it in SOURCES in discover-repos.ts)
mkdir -p /tmp/seed-repos && cd /tmp/seed-repos
git clone --depth 1 https://github.com/kalil0321/ats-scrapers kalil0321_ats-scrapers   # …one per source, dir = OWNER_REPO
cd -
pnpm tsx pipeline/scripts/discover-repos.ts /tmp/seed-repos

# 2. Common Crawl URL index, latest 3 crawls (reads index rows only, no page content).
#    Default --via cluster downloads each crawl's cluster.idx (~100 MB) once and range-reads
#    only the index blocks for ATS hosts from data.commoncrawl.org; --via api uses the
#    (often overloaded) CDX server at index.commoncrawl.org instead.
pnpm tsx pipeline/scripts/discover-cc.ts [--ats workday,icims] [--crawls 3]

# 3. one cheap request per candidate board, then rewrite companies/<ats>.json,
#    _sources.json (counts per source) — ≤10 req/s overall, ≤6 per host, back-off on 429
pnpm tsx pipeline/scripts/validate-boards.ts [--ats greenhouse,lever] [--recheck-existing] [--dry-run]
```

Validation rules: new boards are added only when their public endpoint answers as a live
board (2xx with jobs, or a valid empty board); existing boards are removed only on a
definite "not found" (404/410, unknown host, redirect to the vendor's marketing site);
boards whose probe failed (timeouts, 5xx) are kept. Existing boards that the last crawl saw
alive (`pipeline/.cache/health.json`) are not re-probed unless `--recheck-existing` is given.
Results are cached for 7 days (`--max-age-days`).

Fallback for endpoints that refuse automated requests: if most probes for an ATS hit a
Cloudflare bot challenge (seen intermittently on `*.myworkdayjobs.com`), the validator stops
probing that ATS and keeps only candidates with independent evidence of liveness (a status-200
capture in the last three Common Crawl crawls, or a listing in a maintained open dataset);
these are counted as `unverifiedBoards` in `_sources.json`.

Slug notes: Workday slugs are deduplicated case-insensitively (`acme.wd1/External` =
`acme.wd1/external`); Oracle slugs store the *site number* the REST finder needs (the career
site page `…/sites/{name}` redirects to `…/sites/{siteNumber}`, which the validator follows);
Personio entries carry `eu: false` only for `.jobs.personio.com` boards; Teamtailor slugs are
the `*.teamtailor.com` host (many redirect to a custom career domain, which is fine to follow).
`build-seed.ts` is the original six-ATS builder; it never overwrites a file it has no data for,
but re-running it replaces validated files for those six ATSs, so prefer the scripts above.
