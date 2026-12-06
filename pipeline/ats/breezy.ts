/**
 * Breezy HR: the JSON list behind every {slug}.breezy.hr career portal.
 *
 *   list    GET https://{slug}.breezy.hr/json
 *   detail  GET {posting url}  -> schema.org JobPosting (JSON-LD) for the description, prefiltered postings only
 */
import { fetchJson, fetchText, pool } from "../lib/http";
import { extractSalary } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, jobPostingLd, str, uniq, type J } from "./util";

export function mapBreezy(p: J, c: SeedCompany): RawJob {
  const locs = arr(p.locations).length ? arr(p.locations) : p.location ? [p.location as J] : [];
  const type = `${str(p.type?.id)} ${str(p.type?.name)}`.toLowerCase();
  const salary = cleanLine(p.salary);
  return {
    source: "breezy",
    companySlug: c.slug,
    company: cleanLine(p.company?.name) || c.name,
    id: str(p.id) || str(p.friendly_id),
    title: cleanLine(p.name),
    url: str(p.url) || `https://${c.slug.toLowerCase()}.breezy.hr/p/${str(p.friendly_id)}`,
    locations: uniq(locs.map((l) => cleanLine(l.name) || [l.city, l.state?.name, l.country?.name].map(cleanLine).filter(Boolean).join(", "))),
    countryHints: uniq(locs.map((l) => str(l.country?.id))),
    department: cleanLine(p.department),
    text: "",
    dates: [p.published_date],
    mode: locs.length && locs.every((l) => l.is_remote === true) ? "remote" : null,
    hints: { intern: /intern/.test(type) },
    salary: salary ? extractSalary(`salary ${salary}`) : undefined,
  };
}

export const breezy: Fetcher = async (c, prefilter) => {
  const list = arr(await fetchJson<J[]>(`https://${c.slug.toLowerCase()}.breezy.hr/json`));
  let company: string | undefined;
  const jobs: RawJob[] = [];
  const detail: RawJob[] = [];
  for (const p of list) {
    company ??= cleanLine(p.company?.name) || undefined;
    const r = mapBreezy(p, c);
    if (!r.title) continue;
    jobs.push(r);
    if (prefilter(r.title, r.hints, r.dates)) detail.push(r);
  }
  await pool(detail, 2, async (r) => {
    try {
      const ld = jobPostingLd(await fetchText(r.url, { retries: 1 }));
      if (ld) r.text = htmlToText(str(ld.description));
    } catch {
      /* keep list data */
    }
  });
  return { company, total: jobs.length, jobs };
};
