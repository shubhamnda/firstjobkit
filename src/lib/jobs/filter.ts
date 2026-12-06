import { DAY_OPTIONS, asksExperience, jobTokens, parseQuery } from "./index-format";
import type { Category, CompactJob, Level, Region, WorkMode } from "./schema";

/** Every filter the job search offers. Serialised to the URL so searches can be shared and saved. */
export interface JobFilters {
  q: string;
  lv: Level[];
  r: Region[];
  w: WorkMode[];
  ca: Category[];
  co: string; // ISO2 country or ""
  visa: boolean; // only postings that mention sponsorship
  noExp: boolean; // hide early-career postings that ask for 2+ years
  salary: boolean; // only postings with a stated salary
  days: number; // posted within N days of the last update; 0 = any (one of DAY_OPTIONS)
  gy: number; // graduation year; 0 = any
}

export const EMPTY_FILTERS: JobFilters = {
  q: "",
  lv: [],
  r: [],
  w: [],
  ca: [],
  co: "",
  visa: false,
  noExp: false,
  salary: false,
  days: 0,
  gy: 0,
};

const LIST_KEYS = ["lv", "r", "w", "ca"] as const;

export function filtersToParams(f: JobFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  for (const k of LIST_KEYS) if (f[k].length) p.set(k, f[k].join(","));
  if (f.co) p.set("co", f.co);
  if (f.visa) p.set("visa", "1");
  if (f.noExp) p.set("noexp", "1");
  if (f.salary) p.set("salary", "1");
  if (f.days) p.set("days", String(f.days));
  if (f.gy) p.set("gy", String(f.gy));
  return p;
}

/** Snap any day count to the nearest offered option at or above it (so old links keep working). */
export function snapDays(n: number): number {
  if (!n || n < 0) return 0;
  return DAY_OPTIONS.find((d) => d >= n) ?? 0;
}

export function paramsToFilters(p: URLSearchParams): JobFilters {
  const list = <T extends string>(k: string) => (p.get(k)?.split(",").filter(Boolean) ?? []) as T[];
  return {
    q: p.get("q") ?? "",
    lv: list<Level>("lv"),
    r: list<Region>("r"),
    w: list<WorkMode>("w"),
    ca: list<Category>("ca"),
    co: (p.get("co") ?? "").toUpperCase(),
    visa: p.get("visa") === "1",
    noExp: p.get("noexp") === "1",
    salary: p.get("salary") === "1",
    days: snapDays(Number(p.get("days")) || 0),
    gy: Number(p.get("gy")) || 0,
  };
}

export function activeFilterCount(f: JobFilters): number {
  return (
    (f.q.trim() ? 1 : 0) +
    f.lv.length + f.r.length + f.w.length + f.ca.length +
    (f.co ? 1 : 0) + (f.visa ? 1 : 0) + (f.noExp ? 1 : 0) + (f.salary ? 1 : 0) + (f.days ? 1 : 0) + (f.gy ? 1 : 0)
  );
}

/** Whole days between two YYYY-MM-DD dates (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/**
 * Reference implementation of the search semantics on one job, used by the pipeline (landing pages)
 * and by tests to check the engine. `today` is the crawl date (YYYY-MM-DD) that "posted within N days"
 * counts from. Keyword: every word must be a token of the job, the last word may be a prefix.
 */
export function matchesFilters(j: CompactJob, f: JobFilters, today: string, tokens?: string[]): boolean {
  if (f.lv.length && !f.lv.includes(j.lv)) return false;
  if (f.w.length && !f.w.includes(j.w)) return false;
  if (f.ca.length && !f.ca.includes(j.ca)) return false;
  if (f.r.length && !j.r.some((x) => f.r.includes(x))) return false;
  if (f.co && !j.co.includes(f.co)) return false;
  if (f.visa && j.v !== "yes") return false;
  if (f.noExp && asksExperience(j)) return false;
  if (f.salary && !j.sa) return false;
  if (f.days && daysBetween(j.d, today) > f.days) return false;
  if (f.gy && j.gy?.length && !j.gy.includes(f.gy)) return false;
  if (f.q.trim()) {
    const { words, prefix } = parseQuery(f.q);
    if (words.length || prefix) {
      const toks = tokens ?? jobTokens(j);
      for (const w of words) if (!toks.includes(w)) return false;
      if (prefix && !toks.some((t) => t.startsWith(prefix))) return false;
    }
  }
  return true;
}
