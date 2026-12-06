/**
 * Remote OK public API: https://remoteok.com/api (no key). The first array element is a legal notice:
 *
 *   "API Terms of Service: Please link back (with follow, and without nofollow!) to the URL on
 *   Remote OK and mention Remote OK as a source, so we get traffic back from your site. If you do
 *   not we'll have to suspend API access. Please don't use the Remote OK logo without written
 *   permission as it's a registered trademark, please DO use our name Remote OK though."
 *
 * So: job links must point at the Remote OK URL (we use `url`) without rel="nofollow", name
 * "Remote OK" as the source, never show their logo. One request per crawl.
 */
import { fetchJson } from "../lib/http";
import { salaryFromStructured } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { RawJob } from "../lib/types";
import { arr, slugify, str, type J } from "../ats/util";
import type { Feed } from "./index";

export function mapRemoteOk(j: J): RawJob {
  const company = cleanLine(j.company);
  const loc = cleanLine(j.location);
  const tags = arr(j.tags).map((t) => str(t));
  const min = Number(j.salary_min) || 0;
  const max = Number(j.salary_max) || 0;
  return {
    source: "remoteok",
    companySlug: slugify(company),
    company,
    id: str(j.id),
    title: cleanLine(j.position),
    url: str(j.url) || `https://remoteok.com/remote-jobs/${str(j.slug)}`,
    locations: [loc ? `Remote, ${loc}` : "Remote"],
    countryHints: [],
    department: tags.slice(0, 3).join(" / "),
    text: htmlToText(str(j.description)),
    dates: [j.date ?? (j.epoch ? Number(j.epoch) * 1000 : null)],
    mode: "remote",
    hints: { intern: tags.some((t) => /intern/i.test(t)) },
    salary: min || max ? salaryFromStructured(min || undefined, max || undefined, "USD", "year") : undefined,
  };
}

export const remoteok: Feed = {
  id: "remoteok",
  name: "Remote OK",
  homepage: "https://remoteok.com",
  attribution: "Source: Remote OK",
  async fetch() {
    const data = await fetchJson<J[]>("https://remoteok.com/api", { retries: 1 });
    return arr(data)
      .filter((j) => j.id && !j.legal)
      .map(mapRemoteOk)
      .filter((j) => j.title && j.url && j.company);
  },
};
