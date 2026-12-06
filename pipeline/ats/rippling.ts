/**
 * Rippling ATS: the JSON API behind ats.rippling.com/{slug}/jobs.
 *
 *   list    GET https://ats.rippling.com/api/v2/board/{slug}/jobs?page=N&pageSize=50
 *           {items, page, pageSize, totalItems, totalPages}; one item per (job, location)
 *   detail  GET https://api.rippling.com/platform/api/ats/v1/board/{slug}/jobs/{id}
 *           description, createdOn, employmentType. Prefiltered postings only.
 */
import { fetchJson, pool } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, enc, modeOf, str, uniq, type J } from "./util";

const PAGE_SIZE = 50;
const MAX_PAGES = 100;

/** Group v2 list items (one per job x location) into RawJobs. */
export function groupRippling(items: J[], c: SeedCompany): RawJob[] {
  const by = new Map<string, RawJob>();
  for (const it of items) {
    const id = str(it.id || it.uuid);
    if (!id) continue;
    let r = by.get(id);
    if (!r) {
      r = {
        source: "rippling",
        companySlug: c.slug,
        company: c.name,
        id,
        title: cleanLine(it.name),
        url: str(it.url) || `https://ats.rippling.com/${c.slug}/jobs/${id}`,
        locations: [],
        countryHints: [],
        department: cleanLine(it.department?.displayName ?? it.department?.name ?? it.department?.label),
        text: "",
        dates: [],
        mode: null,
        hints: {},
      };
      by.set(id, r);
    }
    for (const l of arr(it.locations).length ? arr(it.locations) : it.workLocation ? [{ name: it.workLocation.label }] : []) {
      const name = cleanLine(l.name);
      const cc = str(l.countryCode);
      r.locations = uniq([...r.locations, name]);
      r.countryHints = uniq([...r.countryHints, cc]);
      const m = modeOf(l.workplaceType);
      // a job offered remote in any location counts as remote; hybrid beats on-site
      if (m === "remote" || (m === "hybrid" && r.mode !== "remote") || (m === "onsite" && !r.mode)) r.mode = m;
    }
  }
  return [...by.values()];
}

export function applyRipplingDetail(r: RawJob, d: J): void {
  const desc: J = d.description ?? {};
  r.text = [desc.company, desc.role].map((h) => htmlToText(str(h))).filter(Boolean).join("\n");
  r.dates = [d.createdOn, ...r.dates];
  const emp = `${str(d.employmentType?.label)} ${str(d.employmentType?.id)}`;
  if (/intern/i.test(emp)) r.hints = { ...r.hints, intern: true };
  if (!r.locations.length) r.locations = uniq(arr(d.workLocations).map((x) => cleanLine(str(x))));
}

export const rippling: Fetcher = async (c, prefilter) => {
  const slug = enc(c.slug);
  const items: J[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await fetchJson<J>(`https://ats.rippling.com/api/v2/board/${slug}/jobs?page=${page}&pageSize=${PAGE_SIZE}`);
    const got = arr(data.items);
    items.push(...got);
    const pages = Number(data.totalPages ?? 0);
    if (!got.length || page + 1 >= pages) break;
  }
  const jobs = groupRippling(items, c).filter((j) => j.title);
  const detail = jobs.filter((r) => prefilter(r.title, r.hints, r.dates));
  await pool(detail, 3, async (r) => {
    try {
      applyRipplingDetail(r, await fetchJson<J>(`https://api.rippling.com/platform/api/ats/v1/board/${slug}/jobs/${enc(r.id)}`, { retries: 1 }));
    } catch {
      /* keep list data */
    }
  });
  return { total: jobs.length, jobs };
};
