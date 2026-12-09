/**
 * Company hiring check: find a company among the jobs the index returned for its name, then sum up
 * its open roles (levels, work modes, places, fields, how recent). Pure functions over CompactJob.
 */
import { daysBetween } from "@/lib/jobs/filter";
import { CATEGORY_LABEL, LEVEL_LABEL, MODE_LABEL, countryName } from "@/lib/jobs/labels";
import type { Category, CompactJob, Level, WorkMode } from "@/lib/jobs/schema";
import { EARLY_LEVELS } from "@/lib/jobs/schema";
import { companyKey, companyMatches, foldName } from "@/lib/tools/job-index/names";

/** Most of one company's jobs read for a check. */
export const COMPANY_MAX = 2000;
/** A company that is in most crawls (a large, steady careers board), for "Try an example". */
export const EXAMPLE_COMPANY = "Canonical";

export interface CompanyChoice {
  /** companyKey of the name: every spelling of the company shares it */
  key: string;
  /** the spelling most of its jobs use */
  name: string;
  /** jobs of it among the jobs read */
  jobs: number;
  /** its key equals the typed name's key */
  exact: boolean;
}

/**
 * The companies among `jobs` whose name matches what was typed (every typed word starts a word of the
 * name), one entry per company key, exact matches first, then by job count.
 */
export function companyChoices(jobs: CompactJob[], typed: string): CompanyChoice[] {
  const want = companyKey(typed);
  if (!want) return [];
  const groups = new Map<string, { names: Map<string, number>; jobs: number }>();
  for (const j of jobs) {
    if (!j.c || !companyMatches(typed, j.c)) continue;
    const key = companyKey(j.c);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { names: new Map(), jobs: 0 }));
    g.jobs++;
    g.names.set(j.c, (g.names.get(j.c) ?? 0) + 1);
  }
  const out: CompanyChoice[] = [];
  for (const [key, g] of groups) {
    const name = [...g.names.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    out.push({ key, name, jobs: g.jobs, exact: key === want });
  }
  return out.sort((a, b) => Number(b.exact) - Number(a.exact) || b.jobs - a.jobs || a.name.localeCompare(b.name));
}

export type Resolution =
  | { kind: "none" }
  /** one company: the exact match, or the only one found */
  | { kind: "one"; company: CompanyChoice; others: CompanyChoice[] }
  /** several companies and none is an exact match: "did you mean" */
  | { kind: "choose"; choices: CompanyChoice[] };

/** Pick the company: an exact match wins (others offered as "did you mean"); one match is used; several are offered. */
export function resolveCompany(choices: CompanyChoice[]): Resolution {
  if (!choices.length) return { kind: "none" };
  const exact = choices.find((c) => c.exact);
  if (exact) return { kind: "one", company: exact, others: choices.filter((c) => c !== exact).slice(0, 6) };
  if (choices.length === 1) return { kind: "one", company: choices[0], others: [] };
  return { kind: "choose", choices: choices.slice(0, 8) };
}

/** The jobs of one company (by key), newest first as the index returns them. */
export function jobsOf(jobs: CompactJob[], key: string): CompactJob[] {
  return jobs.filter((j) => companyKey(j.c) === key);
}

export interface Bucket {
  key: string;
  label: string;
  n: number;
}

export interface CompanySummary {
  name: string;
  total: number;
  byLevel: Bucket[];
  byMode: Bucket[];
  byCategory: Bucket[];
  byCountry: Bucket[];
  byLocation: Bucket[];
  /** internship, apprenticeship, new grad and entry level roles */
  earlyCareer: number;
  /** roles that state pay */
  withSalary: number;
  /** roles that mention visa sponsorship */
  visaYes: number;
  /** newest posted / updated date, YYYY-MM-DD ("" when there are no jobs) */
  newest: string;
  oldest: string;
  /** roles posted or updated within 7 and 30 days of `today` */
  last7: number;
  last30: number;
  /** the newest roles, newest first */
  newestRoles: CompactJob[];
}

const LEVEL_ORDER: Level[] = ["internship", "apprenticeship", "new_grad", "entry", "mid", "senior", "lead"];

function tally<K extends string>(keys: K[], label: (k: K) => string): Bucket[] {
  const m = new Map<K, number>();
  for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m.entries()].map(([key, n]) => ({ key, label: label(key), n })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
}

/** The first place of a location ("London, United Kingdom · Paris" -> "London, United Kingdom"). */
export function firstPlace(l: string): string {
  return l.split(" · ")[0].trim();
}

/** Group places that differ only in case, accents or punctuation; label each by its most used spelling. */
function places(jobs: CompactJob[], top: number): Bucket[] {
  const groups = new Map<string, { n: number; spell: Map<string, number> }>();
  for (const j of jobs) {
    const raw = firstPlace(j.l) || "Location not stated";
    const key = foldName(raw) || "not stated";
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { n: 0, spell: new Map() }));
    g.n++;
    g.spell.set(raw, (g.spell.get(raw) ?? 0) + 1);
  }
  return [...groups.entries()]
    .map(([key, g]) => ({ key, label: [...g.spell.entries()].sort((a, b) => b[1] - a[1])[0][0], n: g.n }))
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
    .slice(0, top);
}

/** Sum up one company's roles. `today` (YYYY-MM-DD) is the day "last 7 / 30 days" counts back from. */
export function summarizeCompany(name: string, jobs: CompactJob[], today: string, opts: { topPlaces?: number; newestCount?: number } = {}): CompanySummary {
  const sorted = [...jobs].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.t.localeCompare(b.t)));
  const countries: string[] = [];
  for (const j of jobs) {
    if (j.co.length) for (const c of new Set(j.co)) countries.push(c);
    else countries.push(j.w === "remote" ? "remote" : "none");
  }
  const age = (d: string) => daysBetween(d, today);
  return {
    name,
    total: jobs.length,
    byLevel: tally(jobs.map((j) => j.lv), (k) => LEVEL_LABEL[k]).sort((a, b) => LEVEL_ORDER.indexOf(a.key as Level) - LEVEL_ORDER.indexOf(b.key as Level)),
    byMode: tally<WorkMode>(jobs.map((j) => j.w), (k) => MODE_LABEL[k]),
    byCategory: tally<Category>(jobs.map((j) => j.ca), (k) => CATEGORY_LABEL[k]),
    byCountry: tally(countries, (k) => (k === "remote" ? "Remote, no country stated" : k === "none" ? "Country not stated" : countryName(k))).slice(0, opts.topPlaces ?? 8),
    byLocation: places(jobs, opts.topPlaces ?? 8),
    earlyCareer: jobs.filter((j) => EARLY_LEVELS.includes(j.lv)).length,
    withSalary: jobs.filter((j) => !!j.sa).length,
    visaYes: jobs.filter((j) => j.v === "yes").length,
    newest: sorted[0]?.d ?? "",
    oldest: sorted[sorted.length - 1]?.d ?? "",
    last7: jobs.filter((j) => age(j.d) <= 7).length,
    last30: jobs.filter((j) => age(j.d) <= 30).length,
    newestRoles: sorted.slice(0, opts.newestCount ?? 20),
  };
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV of a company's roles: title, location, level, work mode, field, posted, link. */
export function rolesToCsv(jobs: CompactJob[]): string {
  const rows = [["Title", "Company", "Location", "Level", "Work mode", "Field", "Posted or updated", "Link"]];
  for (const j of jobs) rows.push([j.t, j.c, j.l, LEVEL_LABEL[j.lv], MODE_LABEL[j.w], CATEGORY_LABEL[j.ca], j.d, j.u]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
}
