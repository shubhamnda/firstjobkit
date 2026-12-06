/**
 * Personio: the public XML feed every Personio career page exposes.
 *
 *   GET https://{slug}.jobs.personio.de/xml    (.com when the seed sets `eu: false`)
 *
 * One request per board, all postings with full descriptions, so no detail calls.
 */
import { fetchText } from "../lib/http";
import { salaryFromStructured } from "../lib/salary";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { uniq } from "./util";
import { xmlBlocks, xmlRaw, xmlText, xmlTexts } from "./xml";

export function personioBase(c: SeedCompany): string {
  const tld = c.eu === false ? "com" : "de";
  return `https://${c.slug.toLowerCase()}.jobs.personio.${tld}`;
}

export function parsePersonio(xml: string, c: SeedCompany): RawJob[] {
  const base = personioBase(c);
  return xmlBlocks(xml, "position").map((p) => {
    const id = xmlText(p, "id");
    const emp = xmlText(p, "employmentType").toLowerCase();
    const sen = xmlText(p, "seniority").toLowerCase();
    const descs = xmlBlocks(p, "jobDescription").map((d) => `${xmlText(d, "name")}\n${htmlToText(xmlRaw(d, "value"))}`);
    const text = descs.length ? descs.join("\n") : htmlToText(xmlRaw(p, "jobDescriptionCombined"));
    const sal = xmlBlocks(p, "salaryInformation")[0];
    const add = xmlBlocks(p, "additionalOffices")[0] ?? "";
    const mainOffice = xmlText(p.replace(/<additionalOffices>[\s\S]*?<\/additionalOffices>/, ""), "office");
    return {
      source: "personio",
      companySlug: c.slug,
      company: c.name,
      id,
      title: cleanLine(xmlText(p, "name")),
      url: xmlText(p, "applyUrl") || `${base}/job/${id}`,
      locations: uniq([mainOffice, ...xmlTexts(add, "office")].map(cleanLine)),
      countryHints: [],
      department: uniq([xmlText(p, "department"), xmlText(p, "recruitingCategory")].map(cleanLine)).join(" / "),
      text,
      dates: [xmlText(p, "createdAt")],
      mode: null,
      hints: {
        intern: /intern|working_student|trainee|apprentice/.test(emp) || sen === "student",
        entry: sen === "entry-level",
        senior: sen === "executive",
      },
      salary: sal ? salaryFromStructured(xmlText(sal, "min") || undefined, xmlText(sal, "max") || undefined, xmlText(sal, "currencyCode"), xmlText(sal, "type")) : undefined,
    } satisfies RawJob;
  });
}

export const personio: Fetcher = async (c) => {
  const xml = await fetchText(`${personioBase(c)}/xml`);
  const jobs = parsePersonio(xml, c).filter((j) => j.title);
  return { total: jobs.length, jobs };
};
