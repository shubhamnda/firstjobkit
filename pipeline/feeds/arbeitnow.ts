/**
 * Arbeitnow job board API: https://www.arbeitnow.com/api/job-board-api (no key; mostly Germany / EU).
 *
 * Terms (the API's `meta.terms`):
 *   "This is a free public API for jobs, please do not abuse. I would appreciate linking back to
 *   the site. By using the API, you agree to the terms of service present on Arbeitnow.com. For
 *   commercial use, please get in touch and propose a monthly fee in €."
 * FirstJobKit is free and non-commercial, so this feed fits the free tier; if the site ever
 * becomes commercial (ads, paid plans) this feed must be switched off or licensed.
 *
 * Pagination: `?page=N`, 300 per page, `links.next`; capped at ARBEITNOW_MAX_PAGES (default 10)
 * and stopped once postings are older than 60 days.
 */
import { fetchJson } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import type { RawJob } from "../lib/types";
import { arr, slugify, str, type J } from "../ats/util";
import type { Feed } from "./index";

const MAX_PAGES = Number(process.env.ARBEITNOW_MAX_PAGES ?? 10);
const MAX_AGE_DAYS = 60;

export function mapArbeitnow(j: J): RawJob {
  const company = cleanLine(j.company_name);
  const types = arr(j.job_types).map((x) => str(x).toLowerCase());
  const loc = cleanLine(j.location);
  return {
    source: "arbeitnow",
    companySlug: slugify(company),
    company,
    id: str(j.slug),
    title: cleanLine(j.title),
    url: str(j.url),
    locations: [loc || (j.remote ? "Remote" : "")].filter(Boolean),
    countryHints: [],
    department: arr(j.tags).slice(0, 3).map((x) => cleanLine(str(x))).join(" / "),
    text: htmlToText(str(j.description)),
    dates: [typeof j.created_at === "number" ? j.created_at * 1000 : j.created_at],
    mode: j.remote === true ? "remote" : null,
    hints: {
      intern: types.some((t) => /praktikum|internship|werkstudent|working student|ausbildung|apprentice/.test(t)),
      entry: types.some((t) => /berufseinstieg|entry|graduate|absolvent/.test(t)),
    },
  };
}

export const arbeitnow: Feed = {
  id: "arbeitnow",
  name: "Arbeitnow",
  homepage: "https://www.arbeitnow.com",
  attribution: "Source: Arbeitnow (arbeitnow.com)",
  async fetch() {
    const out: RawJob[] = [];
    const now = Date.now();
    for (let page = 1; page <= MAX_PAGES; page++) {
      let data: J;
      try {
        data = await fetchJson<J>(`https://www.arbeitnow.com/api/job-board-api?page=${page}`, { retries: 2 });
      } catch (e) {
        if (!out.length) throw e;
        break;
      }
      const jobs = arr(data.data);
      let old = 0;
      for (const j of jobs) {
        if (typeof j.created_at === "number" && now - j.created_at * 1000 > MAX_AGE_DAYS * 86_400_000) {
          old++;
          continue;
        }
        const r = mapArbeitnow(j);
        if (r.title && r.url && r.company) out.push(r);
      }
      if (!jobs.length || !data.links?.next || old === jobs.length) break;
    }
    return out;
  },
};
