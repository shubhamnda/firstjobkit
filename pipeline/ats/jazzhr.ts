/**
 * JazzHR: the per-company XML export that backs {slug}.applytojob.com.
 *
 *   GET https://app.jazz.co/feeds/export/jobs/{slug}
 *
 * One request per board with full descriptions. The feed has no posted date, but every job id
 * starts with its creation timestamp (`job_20260106122430_…`), which we use as the date.
 */
import { fetchText } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { enc, uniq } from "./util";
import { xmlBlocks, xmlRaw, xmlText } from "./xml";

/** job_20260106122430_XXXX -> 2026-01-06T12:24:30Z */
export function jazzDate(id: string): string | null {
  const m = id.match(/^job_(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})_/);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : null;
}

export function parseJazz(xml: string, c: SeedCompany): { company?: string; jobs: RawJob[] } {
  const head = xml.split("<job>")[0];
  const company = cleanLine(xmlText(head, "company")) || undefined;
  const jobs: RawJob[] = [];
  for (const j of xmlBlocks(xml, "job")) {
    const status = xmlText(j, "status").toLowerCase();
    if (status && status !== "open") continue;
    const id = xmlText(j, "id");
    const city = cleanLine(xmlText(j, "city"));
    const state = cleanLine(xmlText(j, "state"));
    const country = cleanLine(xmlText(j, "country"));
    const type = xmlText(j, "type").toLowerCase();
    const exp = xmlText(j, "experience").toLowerCase();
    const title = cleanLine(xmlText(j, "title"));
    jobs.push({
      source: "jazzhr",
      companySlug: c.slug,
      company: company || c.name,
      id,
      title,
      url: xmlText(j, "url") || `https://${c.slug.toLowerCase()}.applytojob.com/apply`,
      locations: uniq([[city, state, country].filter(Boolean).join(", ")]),
      countryHints: uniq([country]),
      department: cleanLine(xmlText(j, "department")),
      text: htmlToText(xmlRaw(j, "description")),
      dates: [jazzDate(id)],
      mode: /remote/i.test(`${title} ${city}`) ? "remote" : null,
      hints: {
        intern: /intern/.test(type) || /student|intern/.test(exp),
        entry: /entry/.test(exp),
        senior: /senior|executive|manager|director/.test(exp),
      },
    });
  }
  return { company, jobs };
}

export const jazzhr: Fetcher = async (c) => {
  const { company, jobs } = parseJazz(await fetchText(`https://app.jazz.co/feeds/export/jobs/${enc(c.slug.toLowerCase())}`), c);
  const kept = jobs.filter((j) => j.title);
  return { company, total: kept.length, jobs: kept };
};
