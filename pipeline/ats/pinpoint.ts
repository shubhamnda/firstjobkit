/**
 * Pinpoint: the JSON feed behind every {slug}.pinpointhq.com career site.
 *
 *   GET https://{slug}.pinpointhq.com/postings.json
 *
 * One request per board with full descriptions and structured compensation. No posted date
 * (only an optional application deadline), so dates stay empty.
 */
import { fetchJson } from "../lib/http";
import { salaryFromStructured } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, modeOf, str, uniq, type J } from "./util";

export function mapPinpoint(p: J, c: SeedCompany): RawJob {
  const loc: J = p.location ?? {};
  const sections: [string, string][] = [
    ["", "description"],
    ["key_responsibilities_header", "key_responsibilities"],
    ["skills_knowledge_expertise_header", "skills_knowledge_expertise"],
    ["benefits_header", "benefits"],
  ];
  const text = sections
    .map(([h, k]) => [h ? str(p[h]) : "", htmlToText(str(p[k]))].filter(Boolean).join("\n"))
    .filter(Boolean)
    .join("\n");
  const emp = `${str(p.employment_type)} ${str(p.employment_type_text)}`.toLowerCase();
  return {
    source: "pinpoint",
    companySlug: c.slug,
    company: c.name,
    id: str(p.id),
    title: cleanLine(p.title),
    url: str(p.url) || `https://${c.slug.toLowerCase()}.pinpointhq.com${str(p.path)}`,
    locations: uniq([uniq([loc.city, loc.province, loc.name].map((x) => cleanLine(str(x)))).join(", ")]),
    countryHints: uniq([cleanLine(str(loc.name))]),
    department: uniq([p.job?.department?.name, p.job?.division?.name].map((x) => cleanLine(str(x)))).join(" / "),
    text,
    dates: [],
    mode: modeOf(p.workplace_type),
    hints: { intern: /intern|placement|apprentice/.test(emp) },
    salary:
      p.compensation_visible !== false && (p.compensation_minimum || p.compensation_maximum)
        ? salaryFromStructured(p.compensation_minimum, p.compensation_maximum, p.compensation_currency, p.compensation_frequency)
        : undefined,
  };
}

export const pinpoint: Fetcher = async (c) => {
  const data = await fetchJson<J>(`https://${c.slug.toLowerCase()}.pinpointhq.com/postings.json`);
  const jobs = arr(data.data).map((p) => mapPinpoint(p, c)).filter((j) => j.title);
  return { total: jobs.length, jobs };
};
