# Credits

FirstJobKit's company seed list (`pipeline/companies/*.json`) was built from the
sources below. Only company names and public ATS board identifiers (Greenhouse board
tokens, Lever sites, Ashby boards, SmartRecruiters company IDs, Workable accounts,
Recruitee / Personio / BambooHR / Breezy / JazzHR / Pinpoint subdomains, Teamtailor
hosts, Workday tenant/site pairs, Jobvite / Rippling / Comeet company paths, Oracle
Recruiting Cloud host/site numbers) were taken. Every board was then checked against
its own public career-page endpoint before being added (see
`pipeline/companies/FORMAT.md`). Each repository licence was checked with
`gh repo view OWNER/REPO --json licenseInfo` before use (December 2026). Per-source,
per-ATS counts of boards in the current seed files are in
`pipeline/companies/_sources.json` (`mentionsPerSource` for the first six-ATS build,
`discovery.boardsPerSource` for the discovery + validation pass).

## Public web data

| Source | Terms | Used for |
| --- | --- | --- |
| [Common Crawl](https://commoncrawl.org/) URL index, crawls CC-MAIN-2026-39, -43, -47 | Common Crawl, used under its [Terms of Use](https://commoncrawl.org/terms-of-use) | Index rows only (URL, HTTP status, timestamp; no page content) for the hosts of every supported ATS, read from `cluster.idx` + range requests on data.commoncrawl.org. Discovered board slugs for Workday, Greenhouse, Lever, Ashby, SmartRecruiters, Personio, Teamtailor, BambooHR, JazzHR, Jobvite, Rippling, Oracle, Comeet, Workable and Recruitee. |

## Open-source repositories

| Source | Licence | Used for |
| --- | --- | --- |
| [kalil0321/ats-scrapers](https://github.com/kalil0321/ats-scrapers) | MIT (code), CC0 1.0 (dataset) | `ats-companies/*.csv` — names + board URLs for all supported ATSs (largest single source) |
| [amikai/openings-mcp](https://github.com/amikai/openings-mcp) | MIT | `internal/provider/*/companies.yaml` — six original ATSs plus Workday, Oracle, Teamtailor, Rippling, BambooHR |
| [Riley-Dorrington/job-board-aggregator](https://github.com/Riley-Dorrington/job-board-aggregator) | MIT | `data/{greenhouse,lever,ashby,workday,bamboohr}_companies.json` |
| [veresk06/open-ats-feed](https://github.com/veresk06/open-ats-feed) | MIT | `docs/data/*.csv`, `data/tokens*.json` — Greenhouse, Lever, Ashby, Workable, Recruitee, Breezy, Teamtailor tokens |
| [colophon-group/jobseek](https://github.com/colophon-group/jobseek) | MIT | `apps/crawler/data/boards.csv` + company names from `companies.csv` (all ATSs) |
| [outscal/OpenJobs](https://github.com/outscal/OpenJobs) | MIT | `data/companies_v2.json` ATS links, `templates/portals.example.yml` |
| [vanshb03/Summer2027-Internships](https://github.com/vanshb03/Summer2027-Internships) | MIT | board URLs in the internship listings (mostly Workday, Greenhouse) |
| [EmanuelNader/Engineering-Internship-Job-Board-Bot](https://github.com/EmanuelNader/Engineering-Internship-Job-Board-Bot) | MIT | board URLs in `data/listings.json` |
| [EA-1-AU/PerTern](https://github.com/EA-1-AU/PerTern) | MIT | Workday career sites in `companies.csv` |
| [dportik/Biotech-Job-Search-Engine](https://github.com/dportik/Biotech-Job-Search-Engine) | MIT | biotech company registry (`config/company_registry_*.csv`) |
| [Shreyas1432/job-search-pipeline](https://github.com/Shreyas1432/job-search-pipeline) | MIT | `data/ats_seed_*.csv` |
| [eeshsaxena/outreach-emails](https://github.com/eeshsaxena/outreach-emails) | MIT | `industry/career_pages.csv` |
| [career-ops-hq/career-ops](https://github.com/career-ops-hq/career-ops) | MIT | `templates/portals.example.yml` |
| [ever-co/ever-jobs](https://github.com/ever-co/ever-jobs) | MIT | `scripts/seeds/*.json` |
| [namaserajesh/ai-job-search-india](https://github.com/namaserajesh/ai-job-search-india) | MIT | `india-pack/lists/companies.*.yml` (India-focused companies) |

Reviewed but contributed no companies (no board list in the repo):
[Ehtesham289/india-ats-matcher](https://github.com/Ehtesham289/india-ats-matcher) (MIT) — used only as a
cross-check of the public ATS endpoint shapes.

Reviewed and **not used** because they have no licence or a non-permissive / unclear one:
SimplifyJobs/Summer2026-Internships, SimplifyJobs/New-Grad-Positions, speedyapply/2026-SWE-College-Jobs,
jobright-ai/2026-Software-Engineer-New-Grad, Zackhardtoname/internships, CSwala/awesome-career-pages,
Jasmine-Liu-min/job-radar (no licence); Ches-ctrl/Cheddar, Excloudx6/test-config-repo ("other").

Display names come from each board's own public endpoint (API `name` field, page title or
`og:title`) where available, otherwise from the source dataset, otherwise from the slug.

Job postings themselves are fetched daily from each employer's public ATS job-board
API and belong to the employers. FirstJobKit stores only titles, locations, dates,
links and derived tags — never full descriptions — and always links to the
employer's own posting.
