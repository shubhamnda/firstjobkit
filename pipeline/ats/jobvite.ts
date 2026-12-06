/**
 * Jobvite: the server-rendered career site at jobs.jobvite.com/{slug}/jobs (no public JSON list).
 *
 *   list    GET https://jobs.jobvite.com/{slug}/jobs[?p=N]   job links + location, grouped under
 *           category headings (<h3>) used as department
 *   detail  GET https://jobs.jobvite.com/{slug}/job/{id}      schema.org JobPosting (JSON-LD):
 *           description, datePosted, country, salary. Prefiltered postings only.
 */
import { fetchText, pool } from "../lib/http";
import { salaryFromStructured } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, enc, jobPostingLd, str, uniq, type J } from "./util";

const MAX_PAGES = 40;

/** Postings on one list page, in document order, with the nearest preceding <h3> as department. */
export function parseJobviteList(html: string, c: SeedCompany): RawJob[] {
  const slug = c.slug.toLowerCase();
  const out: RawJob[] = [];
  const heads: { at: number; text: string }[] = [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/gi)].map((m) => ({ at: m.index ?? 0, text: cleanLine(m[1]) }));
  const nameRe = /class="[^"]*\bjv-job-list-name\b[^"]*"/g;
  const starts = [...html.matchAll(nameRe)].map((m) => m.index ?? 0);
  for (let i = 0; i < starts.length; i++) {
    const at = starts[i];
    // the link may wrap the name cell (list layout) or sit inside it (table layout)
    const chunk = html.slice(Math.max(0, at - 400), starts[i + 1] ?? at + 3000);
    const local = html.slice(at, starts[i + 1] ?? at + 3000);
    const href = (local.match(/href="([^"]*\/job\/([A-Za-z0-9]+))[^"]*"/) ?? chunk.match(/href="([^"]*\/job\/([A-Za-z0-9]+))[^"]*"/));
    if (!href) continue;
    const id = href[2];
    const nameHtml = local.match(/jv-job-list-name\b[^"]*"[^>]*>([\s\S]*?)<\/(?:td|div|span|p|li)>/)?.[1] ?? "";
    const title = cleanLine(nameHtml);
    const loc = cleanLine(local.match(/jv-job-list-location\b[^"]*"[^>]*>([\s\S]*?)<\/(?:td|div|span|p|li)>/)?.[1] ?? "")
      .replace(/\s+,/g, ",")
      .replace(/^[,\s]+|[,\s]+$/g, "");
    const dept = heads.filter((h) => h.at < at).pop()?.text ?? "";
    out.push({
      source: "jobvite",
      companySlug: c.slug,
      company: c.name,
      id,
      title,
      url: `https://jobs.jobvite.com/${slug}/job/${id}`,
      locations: uniq(loc.split(/\s{2,}|;\s*/).map(cleanLine)),
      countryHints: [],
      department: dept,
      text: "",
      dates: [],
      mode: /remote/i.test(loc) ? "remote" : null,
      hints: {},
    });
  }
  return out;
}

/** Highest `p=N` page number linked from a list page (0 when unpaginated). */
export function jobviteLastPage(html: string): number {
  let max = 0;
  for (const m of html.matchAll(/[?&](?:amp;)?p=(\d+)/g)) max = Math.max(max, Number(m[1]));
  return Math.min(max, MAX_PAGES);
}

export function applyJobviteDetail(r: RawJob, ld: J): void {
  r.text = htmlToText(str(ld.description));
  r.dates = [ld.datePosted, ...r.dates];
  const places = arr(ld.jobLocation);
  const addr = places.map((p) => (p.address ?? {}) as J);
  if (addr.length) {
    const fromLd = uniq(addr.map((a) => [a.addressLocality, a.addressRegion, a.addressCountry].map(cleanLine).filter(Boolean).join(", ")));
    if (fromLd.length) r.locations = fromLd;
    r.countryHints = uniq(addr.map((a) => cleanLine(str(a.addressCountry))));
  }
  if (/telecommute/i.test(str(ld.jobLocationType))) r.mode = "remote";
  if (/intern/i.test(str(ld.employmentType))) r.hints = { ...r.hints, intern: true };
  const v: J = ld.baseSalary?.value ?? {};
  r.salary = salaryFromStructured(v.minValue || undefined, v.maxValue || undefined, ld.baseSalary?.currency, v.unitText) ?? r.salary;
}

export const jobvite: Fetcher = async (c, prefilter) => {
  const base = `https://jobs.jobvite.com/${enc(c.slug.toLowerCase())}/jobs`;
  const first = await fetchText(base);
  const all = parseJobviteList(first, c);
  const last = jobviteLastPage(first);
  for (let p = 1; p <= last; p++) {
    const before = new Set(all.map((j) => j.id));
    let html: string;
    try {
      html = await fetchText(`${base}?p=${p}`);
    } catch {
      break;
    }
    const fresh = parseJobviteList(html, c).filter((j) => !before.has(j.id));
    if (!fresh.length) break;
    all.push(...fresh);
  }
  const seen = new Set<string>();
  const jobs = all.filter((j) => j.title && !seen.has(j.id) && seen.add(j.id));
  const detail = jobs.filter((r) => prefilter(r.title, r.hints, r.dates));
  await pool(detail, 2, async (r) => {
    try {
      const ld = jobPostingLd(await fetchText(r.url, { retries: 1 }));
      if (ld) applyJobviteDetail(r, ld);
    } catch {
      /* keep list data */
    }
  });
  return { total: jobs.length, jobs };
};
