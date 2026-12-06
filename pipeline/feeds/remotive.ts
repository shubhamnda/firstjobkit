/**
 * Remotive public API: https://remotive.com/api/remote-jobs (no key).
 *
 * Terms (from the API's `0-legal-notice` and https://github.com/remotive-com/remote-jobs-api):
 * - "Please link back to the URL found on Remotive AND mention Remotive as a source"
 * - "Please do not submit Remotive jobs to third Party websites, including but not limited to:
 *   Jooble, Neuvoo, Google Jobs, LinkedIn Jobs" -> keep these jobs out of RSS/JobPosting markup.
 * - "Displaying our jobs in order to collect signups/email addresses to show a listing
 *   constitutes a breach of our terms of services."
 * - "we advise max. 4 times a day"; excessive requests are blocked. One request per crawl.
 */
import { fetchJson } from "../lib/http";
import { extractSalary } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { RawJob } from "../lib/types";
import { arr, slugify, str, type J } from "../ats/util";
import type { Feed } from "./index";

export function mapRemotive(j: J): RawJob {
  const company = cleanLine(j.company_name);
  const loc = cleanLine(j.candidate_required_location);
  const sal = cleanLine(j.salary);
  return {
    source: "remotive",
    companySlug: slugify(company),
    company,
    id: str(j.id),
    title: cleanLine(j.title),
    url: str(j.url),
    locations: [loc && !/^(worldwide|anywhere)$/i.test(loc) ? `Remote, ${loc}` : "Remote"],
    countryHints: [],
    department: cleanLine(j.category),
    text: htmlToText(str(j.description)),
    dates: [j.publication_date],
    mode: "remote",
    hints: { intern: /intern/i.test(str(j.job_type)) },
    salary: sal ? extractSalary(`salary ${sal}`) : undefined,
  };
}

export const remotive: Feed = {
  id: "remotive",
  name: "Remotive",
  homepage: "https://remotive.com",
  attribution: "Source: Remotive",
  async fetch() {
    const data = await fetchJson<J>("https://remotive.com/api/remote-jobs", { retries: 1 });
    return arr(data.jobs).map(mapRemotive).filter((j) => j.title && j.url && j.company);
  },
};
