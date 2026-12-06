/**
 * BambooHR: the JSON endpoints behind every {slug}.bamboohr.com/careers page.
 *
 *   list    GET https://{slug}.bamboohr.com/careers/list          {meta:{totalCount}, result:[…]}
 *   detail  GET https://{slug}.bamboohr.com/careers/{id}/detail   {result:{jobOpening:{…}}}
 *           description, datePosted, compensation. Prefiltered postings only.
 *
 * Unknown companies answer the list call with a 302 to bamboohr.com, which we treat as a dead board.
 */
import { fetchJson, HttpError, pool } from "../lib/http";
import { extractSalary } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, enc, modeOf, str, uniq, type J } from "./util";

/** locationType codes as seen on live boards (BambooHR's form order: in office, remote, hybrid). */
const LOCATION_TYPE: Record<string, "onsite" | "remote" | "hybrid"> = { "0": "onsite", "1": "remote", "2": "hybrid" };
const modeFrom = (o: J) => (o.isRemote === true ? "remote" : LOCATION_TYPE[str(o.locationType)] ?? modeOf(o.locationType));

function place(l: J | undefined): string {
  if (!l) return "";
  return [l.city, l.state ?? l.province, l.country ?? l.addressCountry].map((x) => cleanLine(str(x))).filter(Boolean).join(", ");
}

export function mapBamboo(o: J, c: SeedCompany, base: string): RawJob {
  const emp = str(o.employmentStatusLabel).toLowerCase();
  const loc = place(o.atsLocation) || place(o.location);
  const remote = modeFrom(o) === "remote";
  return {
    source: "bamboohr",
    companySlug: c.slug,
    company: c.name,
    id: str(o.id),
    title: cleanLine(o.jobOpeningName),
    url: `${base}/careers/${enc(str(o.id))}`,
    locations: uniq([loc, remote && !loc ? "Remote" : ""]),
    countryHints: uniq([str(o.atsLocation?.country), str(o.location?.addressCountry)]),
    department: cleanLine(o.departmentLabel),
    text: "",
    dates: [],
    mode: modeFrom(o),
    hints: { intern: /intern|student|apprentice/.test(emp) },
  };
}

export function applyBambooDetail(r: RawJob, d: J): void {
  const o: J = d.result?.jobOpening ?? d.jobOpening ?? {};
  r.text = htmlToText(str(o.description));
  r.dates = [o.datePosted, ...r.dates];
  const loc = place(o.atsLocation) || place(o.location);
  if (loc) r.locations = [loc];
  r.mode = modeFrom(o) ?? r.mode;
  r.countryHints = uniq([str(o.atsLocation?.country), str(o.location?.addressCountry), ...r.countryHints]);
  if (o.jobOpeningShareUrl) r.url = str(o.jobOpeningShareUrl);
  const comp = cleanLine(str(o.compensation));
  if (comp) r.salary = extractSalary(`salary ${comp}`);
  if (/entry/i.test(str(o.minimumExperience))) r.hints = { ...r.hints, entry: true };
  if (/senior|executive|manager/i.test(str(o.minimumExperience))) r.hints = { ...r.hints, senior: true };
}

export const bamboohr: Fetcher = async (c, prefilter) => {
  const base = `https://${c.slug.toLowerCase()}.bamboohr.com`;
  let data: J;
  try {
    data = await fetchJson<J>(`${base}/careers/list`);
  } catch (e) {
    // an unknown company redirects to the bamboohr.com marketing site (HTML)
    if (e instanceof HttpError && e.status === -1) throw new HttpError(404, "no BambooHR careers page");
    throw e;
  }
  const jobs = arr(data.result).map((o) => mapBamboo(o, c, base)).filter((j) => j.title);
  const detail = jobs.filter((r) => prefilter(r.title, r.hints, r.dates));
  await pool(detail, 2, async (r) => {
    try {
      applyBambooDetail(r, await fetchJson<J>(`${base}/careers/${enc(r.id)}/detail`, { retries: 1 }));
    } catch {
      /* keep list data */
    }
  });
  return { total: jobs.length, jobs };
};
