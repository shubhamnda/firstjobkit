/**
 * Himalayas jobs API: https://himalayas.app/jobs/api (keyless use allowed, lower limits than with a key).
 *
 * Terms (https://himalayas.app/terms, clause 113 "API"):
 * - (a) "Every Apply action for a job from Himalayas must use the applicationLink supplied by the API."
 *       "Do not replace it with a direct employer or applicant tracking system link." -> url = applicationLink.
 * - (b) "Clearly identify Himalayas as the source of the jobs, with a visible link to the Himalayas
 *       job or to himalayas.app."
 * - (c) "Show the jobs only on sites and apps you operate." "Do not pass them on to third parties,
 *       such as other job boards, aggregators, job search engines, Google Jobs or LinkedIn Jobs,
 *       including through feeds or JobPosting structured data." -> keep out of RSS and JobPosting markup.
 * - (d) cache, stay within limits, remove expired jobs (we drop postings past `expiryDate`).
 *
 * Pagination: cursor (`nextCursor`), max 20 per request. The feed has 100k+ jobs, so we take the
 * newest HIMALAYAS_MAX_PAGES pages (default 100 = 2,000 jobs) at ~1 request/second.
 */
import { fetchJson } from "../lib/http";
import { salaryFromStructured } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { RawJob } from "../lib/types";
import { arr, slugify, str, type J } from "../ats/util";
import type { Feed } from "./index";

const MAX_PAGES = Number(process.env.HIMALAYAS_MAX_PAGES ?? 100);
const MAX_AGE_DAYS = 60;

export function mapHimalayas(j: J): RawJob {
  const company = cleanLine(j.companyName);
  const where = arr(j.locationRestrictions).map((x) => cleanLine(str(x))).filter(Boolean);
  const sen = arr(j.seniority).map((x) => str(x).toLowerCase());
  const emp = str(j.employmentType).toLowerCase();
  const toMs = (v: unknown) => (typeof v === "number" ? (v < 1e12 ? v * 1000 : v) : str(v) || null);
  return {
    source: "himalayas",
    companySlug: str(j.companySlug) || slugify(company),
    company,
    id: str(j.guid) || str(j.applicationLink),
    title: cleanLine(j.title),
    url: str(j.applicationLink) || str(j.guid),
    locations: where.length ? where.map((w) => `Remote, ${w}`) : ["Remote"],
    countryHints: where,
    department: arr(j.parentCategories).map(str).join(" / "),
    text: htmlToText(str(j.description)) || cleanLine(j.excerpt),
    dates: [toMs(j.pubDate)],
    mode: "remote",
    hints: {
      intern: /intern/.test(emp) || sen.some((s) => /intern/.test(s)),
      entry: sen.length > 0 && sen.every((s) => /entry|junior/.test(s)),
      senior: sen.length > 0 && sen.every((s) => /senior|manager|director|executive|lead/.test(s)),
    },
    salary: j.minSalary || j.maxSalary ? salaryFromStructured(j.minSalary ?? undefined, j.maxSalary ?? undefined, j.currency, j.salaryPeriod) : undefined,
  };
}

export const himalayas: Feed = {
  id: "himalayas",
  name: "Himalayas",
  homepage: "https://himalayas.app",
  attribution: "Source: Himalayas (himalayas.app)",
  async fetch() {
    const out: RawJob[] = [];
    const now = Date.now();
    let cursor = "";
    for (let page = 0; page < MAX_PAGES; page++) {
      let data: J;
      try {
        data = await fetchJson<J>(`https://himalayas.app/jobs/api?limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { retries: 2 });
      } catch (e) {
        if (!out.length) throw e;
        break; // keep what we have (rate limit or a transient error deep in the feed)
      }
      const jobs = arr(data.jobs);
      let old = 0;
      for (const j of jobs) {
        const exp = Number(j.expiryDate);
        if (exp && exp * 1000 < now) continue;
        const pub = Number(j.pubDate) * 1000;
        if (pub && now - pub > MAX_AGE_DAYS * 86_400_000) {
          old++;
          continue;
        }
        const r = mapHimalayas(j);
        if (r.title && r.url && r.company) out.push(r);
      }
      cursor = str(data.nextCursor);
      if (!cursor || !jobs.length || old === jobs.length) break;
    }
    return out;
  },
};
