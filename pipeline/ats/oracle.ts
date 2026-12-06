/**
 * Oracle Recruiting Cloud (Fusion HCM "CandidateExperience" career sites): the public REST
 * resources the career site itself calls.
 *
 *   list    GET https://{host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions
 *               ?onlyData=true&expand=requisitionList.secondaryLocations
 *               &finder=findReqs;siteNumber={site},limit=100,offset={n},sortBy=POSTING_DATES_DESC
 *   detail  GET https://{host}/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails
 *               ?expand=all&onlyData=true&finder=ById;Id="{id}",siteNumber={site}
 *
 * Seed slug: `{host}|{siteNumber}` (e.g. `eeho.fa.us2.oraclecloud.com|CX_1`).
 * The list carries title, posted date, primary + secondary locations with country codes and a
 * short description; the detail call (full description, category, schedule) is prefiltered.
 */
import { fetchJson, HttpError, pool } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, enc, modeOf, str, uniq, type J } from "./util";

const LIMIT = 100;
const MAX_JOBS = Number(process.env.ORACLE_MAX_JOBS ?? 8000);
/** Detail calls per board (the list already carries a short description). */
const MAX_DETAIL = Number(process.env.ORACLE_MAX_DETAIL ?? 250);

export function oracleBoard(slug: string): { host: string; site: string } | null {
  const m = slug.trim().match(/^(?:https?:\/\/)?([a-z0-9.-]+\.oraclecloud\.com)\|([A-Za-z0-9_]+)$/i);
  return m ? { host: m[1].toLowerCase(), site: m[2] } : null;
}

export function mapOracle(r: J, host: string, site: string, c: SeedCompany): RawJob {
  const sec = arr(r.secondaryLocations);
  return {
    source: "oracle",
    companySlug: c.slug,
    company: c.name,
    id: str(r.Id),
    title: cleanLine(r.Title),
    url: `https://${host}/hcmUI/CandidateExperience/en/sites/${site}/job/${str(r.Id)}`,
    locations: uniq([cleanLine(r.PrimaryLocation), ...sec.map((s) => cleanLine(s.Name))]),
    countryHints: uniq([str(r.PrimaryLocationCountry), ...sec.map((s) => str(s.CountryCode))]),
    department: uniq([cleanLine(r.JobFamily), cleanLine(r.JobFunction), cleanLine(r.Department)]).join(" / "),
    text: htmlToText(str(r.ShortDescriptionStr)),
    dates: [r.PostedDate],
    mode: modeOf(r.WorkplaceTypeCode) ?? modeOf(r.WorkplaceType),
    hints: {},
  };
}

export function applyOracleDetail(r: RawJob, d: J): void {
  const text = [d.ExternalDescriptionStr, d.ExternalResponsibilitiesStr, d.ExternalQualificationsStr].map((h) => htmlToText(str(h))).filter(Boolean).join("\n");
  if (text) r.text = text;
  r.department = uniq([cleanLine(d.Category), cleanLine(d.JobFunction), ...r.department.split(" / ")]).join(" / ");
  r.dates = [d.ExternalPostedStartDate, ...r.dates];
  r.mode = modeOf(d.WorkplaceTypeCode) ?? modeOf(d.WorkplaceType) ?? r.mode;
  const kind = `${str(d.RequisitionType)} ${str(d.JobSchedule)} ${str(d.WorkerType)} ${str(d.JobType)}`;
  if (/intern|student|trainee|apprentice/i.test(kind)) r.hints = { ...r.hints, intern: true };
  else if (/graduate|campus|university|college/i.test(kind)) r.hints = { ...r.hints, entry: true };
}

export const oracle: Fetcher = async (c, prefilter) => {
  const b = oracleBoard(c.slug);
  if (!b) throw new HttpError(400, `bad oracle slug "${c.slug}" (want host|siteNumber)`);
  const api = `https://${b.host}/hcmRestApi/resources/latest`;
  const list: J[] = [];
  let total = 0;
  for (let offset = 0; offset < MAX_JOBS; offset += LIMIT) {
    const finder = `findReqs;siteNumber=${enc(b.site)},limit=${LIMIT},offset=${offset},sortBy=POSTING_DATES_DESC`;
    let data: J;
    try {
      data = await fetchJson<J>(`${api}/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=${finder}`);
    } catch (e) {
      if (offset === 0) throw e;
      break;
    }
    const search: J = arr(data.items)[0] ?? {};
    if (offset === 0) total = Number(search.TotalJobsCount ?? 0);
    const reqs = arr(search.requisitionList);
    list.push(...reqs);
    if (reqs.length < LIMIT || (total > 0 && list.length >= total)) break;
  }
  const seen = new Set<string>();
  const jobs: RawJob[] = [];
  for (const r of list) {
    const j = mapOracle(r, b.host, b.site, c);
    if (!j.title || seen.has(j.id)) continue;
    seen.add(j.id);
    jobs.push(j);
  }
  const detail = jobs.filter((r) => prefilter(r.title, r.hints, r.dates)).slice(0, MAX_DETAIL);
  await pool(detail, 2, async (r) => {
    try {
      const d = await fetchJson<J>(`${api}/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${enc(r.id)}%22,siteNumber=${enc(b.site)}`, { retries: 1 });
      const it = arr(d.items)[0];
      if (it) applyOracleDetail(r, it);
    } catch {
      /* keep list data */
    }
  });
  return { total: jobs.length, jobs };
};
