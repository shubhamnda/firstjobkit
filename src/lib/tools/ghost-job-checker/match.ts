/**
 * Ghost job checker, part one: how old a listed job is, and how to find it in the index from a link or
 * from a company and job title. Pure functions; the page runs the searches.
 */
import { daysBetween } from "@/lib/jobs/filter";
import type { CompactJob } from "@/lib/jobs/schema";
import { companyKey, exactQuery, titleCoverage, titleSimilarity } from "@/lib/tools/job-index/names";
import { postingKeys, sameJobUrl, urlHints } from "./url";

export type AgeBand = "fresh" | "aging" | "stale";

/** Days from a YYYY-MM-DD date to `today` (0 for a date in the future). */
export function ageInDays(date: string, today: string): number {
  const d = daysBetween(date, today);
  return Number.isFinite(d) ? Math.max(0, d) : 0;
}

/** fresh: up to 14 days, aging: 15 to 45 days, stale: 46 days or more. */
export function ageBand(days: number): AgeBand {
  if (days <= 14) return "fresh";
  if (days <= 45) return "aging";
  return "stale";
}

export const BAND: Record<AgeBand, { name: string; tag: string; line: string }> = {
  fresh: {
    name: "Fresh",
    tag: "tag tag--ok",
    line: "Posted or updated in the last two weeks. Recent posts are the most likely to be actively filled.",
  },
  aging: {
    name: "Aging",
    tag: "tag tag--warn",
    line: "Listed for 15 to 45 days. Many roles take this long to fill, so it may still be open. Apply soon, and follow up if you hear nothing.",
  },
  stale: {
    name: "Stale",
    tag: "tag tag--bad",
    line: "Listed for more than 45 days without an update. It may be filled, on hold or kept up to collect applications. Apply if it fits, but do not wait on it.",
  },
};

/**
 * Searches to try, most precise first, to find a job from its link and anything typed. Each is an
 * engine query; the last ones are broad fallbacks for links whose words do not match the job's
 * (a board name like "grahamcapitalmanagement" is searched by its first letters as a prefix).
 */
export function lookupQueries(input: { url: string; company: string; title: string }): string[] {
  const h = input.url.trim() ? urlHints(input.url) : { company: "", title: "" };
  const titleWords = h.title.split(" ").filter(Boolean);
  const companyWords = h.company.split(" ").filter(Boolean);
  const q = (...parts: string[]) => exactQuery(parts.filter(Boolean).join(" "));
  const list = [
    q(h.title, h.company),
    q(input.title, input.company),
    q(h.title),
    q(h.company),
    q(input.company),
    titleWords.length > 3 ? q(titleWords.slice(0, 3).join(" ")) : "",
    companyWords.length === 1 && companyWords[0].length >= 6 ? companyWords[0].slice(0, 5) : "",
  ].filter(Boolean);
  return [...new Set(list)];
}

/** Jobs whose link points to the same posting as `url`. */
export function matchByUrl(jobs: CompactJob[], url: string): CompactJob[] {
  const seen = new Set<string>();
  return jobs.filter((j) => {
    if (seen.has(j.i) || !sameJobUrl(j.u, url)) return false;
    seen.add(j.i);
    return true;
  });
}

export interface TitleMatch {
  job: CompactJob;
  /** share of the typed title's role words in the job title */
  coverage: number;
  similarity: number;
}

/**
 * Jobs of the typed company whose title matches the typed title: every role word typed is in the
 * title (or nearly so for long titles), best matches first, then newest.
 */
export function matchByTitle(jobs: CompactJob[], company: string, title: string, max = 5): TitleMatch[] {
  const key = companyKey(company);
  if (!key || !title.trim()) return [];
  return jobs
    .filter((j) => companyKey(j.c) === key)
    .map((job) => ({ job, coverage: titleCoverage(title, job.t), similarity: titleSimilarity(title, job.t) }))
    .filter((m) => m.coverage >= 0.75)
    .sort((a, b) => b.coverage - a.coverage || b.similarity - a.similarity || (a.job.d < b.job.d ? 1 : a.job.d > b.job.d ? -1 : 0))
    .slice(0, max);
}

/** Similar title: at least this Jaccard similarity of role words. */
export const SIMILAR = 0.6;

/**
 * Other open roles of the same company with the same or a similar title, newest first. Many of them can
 * mean the role is reposted, or simply hired for in several places or teams.
 */
export function similarRoles(job: CompactJob, companyJobs: CompactJob[]): { same: CompactJob[]; similar: CompactJob[] } {
  const key = companyKey(job.c);
  const norm = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
  const same: CompactJob[] = [];
  const similar: CompactJob[] = [];
  const seen = new Set<string>([job.i]);
  for (const j of companyJobs) {
    if (seen.has(j.i) || companyKey(j.c) !== key) continue;
    seen.add(j.i);
    if (norm(j.t) === norm(job.t)) same.push(j);
    else if (titleSimilarity(job.t, j.t) >= SIMILAR) similar.push(j);
  }
  return { same, similar };
}

/** For "Try an example link": the oldest job whose link carries a posting id (so it is found again), else the first. */
export function pickExample(jobs: CompactJob[]): CompactJob | null {
  const withId = jobs.filter((j) => postingKeys(j.u).length > 0);
  const pool = withId.length ? withId : jobs;
  let best: CompactJob | null = null;
  for (const j of pool) if (!best || j.d < best.d) best = j;
  return best;
}
