/**
 * Comeet (now Spark Hire Recruit): the hosted careers page embeds every open position as JSON.
 *
 *   GET https://www.comeet.com/jobs/{company}/{uid}    -> `COMPANY_POSITIONS_DATA = [...]`
 *
 * Seed slug: `{company}/{uid}` (e.g. `gett/A0.002`). One request per board, with descriptions.
 */
import { fetchText, HttpError } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import { arr, enc, jsonAfter, modeOf, str, uniq, type J } from "./util";

export function comeetBoard(slug: string): { company: string; uid: string } | null {
  const m = slug.trim().match(/^([A-Za-z0-9_.-]+)\/([0-9A-F]{2}\.[0-9A-F]{3})\/?$/i);
  return m ? { company: m[1], uid: m[2].toUpperCase() } : null;
}

export function mapComeet(p: J, c: SeedCompany): RawJob {
  const loc: J = p.location ?? {};
  const details = arr(p.custom_fields?.details).sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  const exp = str(p.experience_level).toLowerCase();
  const emp = str(p.employment_type).toLowerCase();
  const city = cleanLine(loc.city);
  const country = str(loc.country);
  return {
    source: "comeet",
    companySlug: c.slug,
    company: cleanLine(p.company_name) || c.name,
    id: str(p.uid),
    title: cleanLine(p.name),
    url: str(p.url_comeet_hosted_page) || str(p.url_active_page) || str(p.url_recruit_hosted_page),
    locations: uniq([cleanLine(loc.name) || [city, cleanLine(loc.state)].filter(Boolean).join(", ")]),
    countryHints: uniq([country]),
    department: cleanLine(p.department),
    text: details
      .filter((d) => d.value)
      .map((d) => `${str(d.name)}\n${htmlToText(str(d.value))}`)
      .join("\n"),
    dates: [p.time_updated],
    mode: modeOf(p.workplace_type) ?? (loc.is_remote === true ? "remote" : null),
    hints: {
      intern: /intern|student/.test(emp) || /intern|student/.test(exp),
      entry: /entry|junior/.test(exp),
      senior: /senior|lead|manager|director|executive/.test(exp),
    },
  };
}

export const comeet: Fetcher = async (c) => {
  const b = comeetBoard(c.slug);
  if (!b) throw new HttpError(400, `bad comeet slug "${c.slug}" (want company/UID)`);
  const html = await fetchText(`https://www.comeet.com/jobs/${enc(b.company)}/${enc(b.uid)}`);
  const data = jsonAfter<J[]>(html, /COMPANY_POSITIONS_DATA\s*=/);
  if (!data) {
    // the page exists but carries no positions block: treat as an empty board
    if (/COMPANY_DATA\s*=/.test(html)) return { total: 0, jobs: [] };
    throw new HttpError(-1, "comeet: positions data not found");
  }
  let company: string | undefined;
  const jobs = arr(data)
    .filter((p) => p.is_internal !== true)
    .map((p) => {
      company ??= cleanLine(p.company_name) || undefined;
      return mapComeet(p, c);
    })
    .filter((j) => j.title && j.url);
  return { company, total: jobs.length, jobs };
};
