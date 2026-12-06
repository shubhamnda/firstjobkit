/**
 * Jobicy public API: https://jobicy.com/api/jobs (no key).
 *
 * Terms (https://jobicy.com/jobs-rss-feed, fair use + the API's `friendlyNotice`):
 * - "Please ensure Jobicy is clearly credited with a direct link to the source, and all
 *   application buttons redirect to the original job URL provided in this feed."
 * - "Do not present Jobicy listings as your own original job postings or remove source attribution."
 * - Redistribution, aggregators and job boards are allowed with credit.
 * - 30 req/s per IP; follow Retry-After on 429; "Avoid scheduling cron jobs at minute 00 of each hour."
 *
 * Pagination: `count` (max 100) + `nextCursor`; capped at JOBICY_MAX_PAGES (default 20).
 */
import { fetchJson } from "../lib/http";
import { salaryFromStructured } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { RawJob } from "../lib/types";
import { arr, slugify, str, type J } from "../ats/util";
import type { Feed } from "./index";

const MAX_PAGES = Number(process.env.JOBICY_MAX_PAGES ?? 20);

export function mapJobicy(j: J): RawJob {
  const company = cleanLine(j.companyName);
  const geo = cleanLine(j.jobGeo);
  const levels = arr(j.jobLevelSlugs).map((x) => str(x).toLowerCase());
  const types = arr(j.jobTypeSlugs).map((x) => str(x).toLowerCase());
  return {
    source: "jobicy",
    companySlug: str(j.companySlug) || slugify(company),
    company,
    id: str(j.id),
    title: cleanLine(j.jobTitle),
    url: str(j.url),
    locations: [geo && !/^(anywhere|worldwide)$/i.test(geo) ? `Remote, ${geo}` : "Remote"],
    countryHints: geo ? geo.split(/,\s*/) : [],
    department: arr(j.jobIndustry).map((x) => cleanLine(str(x))).join(" / "),
    text: htmlToText(str(j.jobDescription)) || cleanLine(j.jobExcerpt),
    dates: [j.pubDate],
    mode: "remote",
    hints: {
      intern: types.includes("internship"),
      entry: levels.some((l) => l === "entry-level" || l === "junior"),
      senior: levels.length > 0 && levels.every((l) => l === "senior" || l === "director"),
    },
    salary: j.salaryMin || j.salaryMax ? salaryFromStructured(j.salaryMin ?? undefined, j.salaryMax ?? undefined, j.salaryCurrency, j.salaryPeriod) : undefined,
  };
}

export const jobicy: Feed = {
  id: "jobicy",
  name: "Jobicy",
  homepage: "https://jobicy.com",
  attribution: "Source: Jobicy (jobicy.com)",
  async fetch() {
    const out: RawJob[] = [];
    let cursor = "";
    for (let page = 0; page < MAX_PAGES; page++) {
      let data: J;
      try {
        data = await fetchJson<J>(`https://jobicy.com/api/jobs?count=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { retries: 2 });
      } catch (e) {
        if (!out.length) throw e;
        break;
      }
      for (const j of arr(data.jobs)) {
        const r = mapJobicy(j);
        if (r.title && r.url && r.company) out.push(r);
      }
      cursor = str(data.nextCursor);
      if (!cursor || data.hasMore === false || !arr(data.jobs).length) break;
    }
    return out;
  },
};
