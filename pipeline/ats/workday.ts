/**
 * Workday: the CXS JSON API behind every {tenant}.wd{N}.myworkdayjobs.com career site.
 *
 *   list    POST https://{tenant}.wd{N}.myworkdayjobs.com/wday/cxs/{tenant}/{site}/jobs
 *           body {appliedFacets:{}, limit:20, offset, searchText:""}   (20 is the server's page cap)
 *   detail  GET  https://{tenant}.wd{N}.myworkdayjobs.com/wday/cxs/{tenant}/{site}{externalPath}
 *
 * Seed slug: `{tenant}.wd{N}/{site}` (e.g. `salesforce.wd12/External_Career_Site`).
 * The list has title, location text, "Posted N Days Ago" and the requisition id; the detail call
 * (description, country, remote type, exact start date) is only made for prefiltered postings.
 * Some Workday clusters answer automated clients with a bot challenge; we stop at once
 * (failFastOnChallenge) and, after a few, skip that cluster for the rest of the run.
 */
import { fetchJson, HttpError, pool } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, enc, modeOf, postedAgo, str, uniq, type J } from "./util";

const PAGE = 20;
const MAX_JOBS = Number(process.env.WORKDAY_MAX_JOBS ?? 6000);
/** Detail calls per board: retail-scale tenants (CVS: 17,804 postings) have hundreds of prefiltered ones. */
const MAX_DETAIL = Number(process.env.WORKDAY_MAX_DETAIL ?? 250);
// Challenges are mostly per tenant (cvshealth blocked while mastercard on the same wd1 cluster answers),
// so only a long run of consecutive challenges on one cluster disables it for the rest of the run.
const CHALLENGE_LIMIT = 10;
const challenged = new Map<string, number>(); // cluster -> consecutive challenges

export interface WorkdayBoard {
  tenant: string;
  cluster: string; // wd5
  site: string;
  host: string;
  api: string;
}

export function workdayBoard(slug: string): WorkdayBoard | null {
  const m = slug.trim().match(/^([A-Za-z0-9_-]+)\.(wd\d+)\/([A-Za-z0-9_.-]+)\/?$/i);
  if (!m) return null;
  const [, tenant, cluster, site] = m;
  const host = `${tenant.toLowerCase()}.${cluster.toLowerCase()}.myworkdayjobs.com`;
  return { tenant, cluster: cluster.toLowerCase(), site, host, api: `https://${host}/wday/cxs/${enc(tenant)}/${enc(site)}` };
}

/** "/job/India---Hyderabad/Some-Title_JR1" -> "India - Hyderabad" (used when the list only says "3 Locations"). */
export function locationFromPath(path: string): string {
  const seg = path.split("/")[2] ?? "";
  if (!seg) return "";
  let s = seg;
  try {
    s = decodeURIComponent(seg);
  } catch {
    /* keep */
  }
  return cleanLine(s.replace(/---/g, "\u0000").replace(/--/g, ", ").replace(/-/g, " ").replace(/\u0000/g, " - "));
}

export function mapWorkdayPosting(p: J, b: WorkdayBoard, c: SeedCompany, now: Date): RawJob {
  const path = str(p.externalPath);
  const bullets = arr(p.bulletFields).map(str);
  const reqId = bullets.find((x) => /^[A-Z]{0,6}[-_]?\d{3,}/i.test(x)) ?? bullets[0] ?? "";
  const locText = cleanLine(p.locationsText);
  const multi = /^\d+\s+locations?$/i.test(locText);
  return {
    source: "workday",
    companySlug: c.slug,
    company: c.name,
    id: reqId || path.split("/").pop() || path,
    title: cleanLine(p.title),
    url: `https://${b.host}/${b.site}${path}`,
    locations: uniq([multi ? locationFromPath(path) : locText]),
    countryHints: [],
    department: "",
    text: "",
    dates: [postedAgo(p.postedOn, now)],
    mode: modeOf(p.remoteType) ?? null,
    hints: {},
  };
}

/** Merge a detail response (jobPostingInfo) into a list-built RawJob. */
export function applyWorkdayDetail(r: RawJob, d: J): void {
  const info: J = d.jobPostingInfo ?? {};
  r.text = htmlToText(info.jobDescription);
  const locs = [cleanLine(info.location), ...arr(info.additionalLocations).map((x) => cleanLine(str(x)))];
  r.locations = uniq([...locs, ...r.locations]);
  const cc = str(info.jobRequisitionLocation?.country?.alpha2Code) || str(info.country?.descriptor);
  if (cc) r.countryHints = uniq([cc, ...r.countryHints]);
  r.dates = [info.startDate, ...r.dates];
  r.mode = modeOf(info.remoteType) ?? r.mode;
  if (info.externalUrl) r.url = str(info.externalUrl);
  const tt = str(info.timeType);
  if (/intern|student|apprentice|trainee/i.test(tt)) r.hints = { ...r.hints, intern: true };
}

export const workday: Fetcher = async (c, prefilter) => {
  const b = workdayBoard(c.slug);
  if (!b) throw new HttpError(400, `bad workday slug "${c.slug}" (want tenant.wdN/site)`);
  if ((challenged.get(b.cluster) ?? 0) >= CHALLENGE_LIMIT) throw new HttpError(429, `bot challenge (${b.cluster} skipped)`);
  const now = new Date();
  const list: J[] = [];
  let total = 0;
  for (let offset = 0; offset < MAX_JOBS; offset += PAGE) {
    let page: J;
    try {
      page = await fetchJson<J>(`${b.api}/jobs`, {
        method: "POST",
        body: { appliedFacets: {}, limit: PAGE, offset, searchText: "" },
        failFastOnChallenge: true,
      });
      challenged.set(b.cluster, 0);
    } catch (e) {
      if (e instanceof HttpError && e.message === "bot challenge") challenged.set(b.cluster, (challenged.get(b.cluster) ?? 0) + 1);
      if (offset === 0) throw e;
      break; // keep what we have; deep offsets sometimes fail on big tenants
    }
    // `total` is only reliable on the first page (later pages often report 0)
    if (offset === 0) total = Number(page.total ?? 0);
    const posts = arr(page.jobPostings);
    list.push(...posts);
    if (posts.length < PAGE || (total > 0 && list.length >= total)) break;
  }
  const seen = new Set<string>();
  const jobs: RawJob[] = [];
  const detail: RawJob[] = [];
  const paths = new Map<RawJob, string>();
  for (const p of list) {
    const r = mapWorkdayPosting(p, b, c, now);
    if (!r.title || seen.has(r.id)) continue;
    seen.add(r.id);
    jobs.push(r);
    paths.set(r, str(p.externalPath));
    if (detail.length < MAX_DETAIL && prefilter(r.title, r.hints, r.dates)) detail.push(r);
  }
  await pool(detail, 2, async (r) => {
    try {
      applyWorkdayDetail(r, await fetchJson<J>(`${b.api}${paths.get(r)}`, { retries: 1, failFastOnChallenge: true }));
    } catch {
      /* keep list data */
    }
  });
  return { total: jobs.length, jobs };
};
