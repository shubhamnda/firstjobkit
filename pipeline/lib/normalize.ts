/** RawJob -> CompactJob (or a drop reason). */
import { createHash } from "node:crypto";
import type { CompactJob } from "../../src/lib/jobs/schema";
import { categorize } from "./category";
import { classifyLevel, classifyTitle, experiencedLevel } from "./classify";
import { parseLocations, workMode } from "./geo";
import { extractSalary } from "./salary";
import { extractSkills } from "./skills";
import { isoDate } from "./text";
import type { RawJob } from "./types";
import { detectVisa } from "./visa";

export const MAX_AGE_DAYS = 60;

export function jobId(source: string, slug: string, id: string): string {
  return createHash("sha1").update(`${source}:${slug.toLowerCase()}:${id}`).digest("hex").slice(0, 10);
}

/** Most recent posted/updated date. */
export function bestDate(dates: RawJob["dates"]): string | null {
  let best: string | null = null;
  for (const d of dates) {
    const iso = isoDate(d ?? null);
    if (iso && (!best || iso > best)) best = iso;
  }
  return best;
}

export function tooOld(date: string | null, now: Date): boolean {
  if (!date) return false;
  const age = (now.getTime() - new Date(`${date}T00:00:00Z`).getTime()) / 86_400_000;
  return age > MAX_AGE_DAYS;
}

/** Cheap pre-check used before fetching per-posting details (SmartRecruiters, Workable). */
export function worthDetail(title: string, hints: RawJob["hints"], dates: RawJob["dates"], now: Date): boolean {
  if (tooOld(bestDate(dates), now)) return false;
  const tv = classifyTitle(title);
  if (tv.excluded) return false;
  if (tv.level) return true;
  return !!(hints.intern || hints.entry) && !hints.senior;
}

function displayLocation(locs: string[]): string {
  const uniq: string[] = [];
  const pieces = locs.flatMap((l) => l.split(/\s*;\s*/));
  for (const l of pieces) {
    const parts: string[] = [];
    for (const p of l.split(/\s*,\s*/)) {
      const q = p.replace(/\s+/g, " ").trim();
      if (!q || /^[.\-\d\s]+$/.test(q)) continue;
      if (parts.length && parts[parts.length - 1].toLowerCase() === q.toLowerCase()) continue;
      parts.push(q);
    }
    const c = parts.join(", ");
    if (c && !uniq.some((u) => u.toLowerCase() === c.toLowerCase())) uniq.push(c);
  }
  if (!uniq.length) return "";
  const head = uniq.slice(0, 3).join(" · ");
  return uniq.length > 3 ? `${head} +${uniq.length - 3} more` : head;
}

/** `undated`: the source gave no date, so `d` is today; crawl.ts replaces it with the first-seen date. */
export type NormResult = { job: CompactJob; undated?: boolean } | { drop: string };

/** Which levels the crawl keeps: every level (default) or only early-career postings. */
export type LevelScope = "all" | "early";

export function normalize(r: RawJob, now: Date, scope: LevelScope = "all"): NormResult {
  if (!r.title || !r.url) return { drop: "missing-title-or-url" };
  const d = bestDate(r.dates);
  if (tooOld(d, now)) return { drop: "too-old" };

  let cls = classifyLevel(r.title, r.text, r.hints, now);
  if (!cls.level) return { drop: "requires-5plus-years" };

  const ca = categorize(r.title, r.department);
  // A bare structured ATS flag ("entry level") on a role we can't place in a graduate-type category is too
  // weak to call it early-career: such postings are classified like any experienced role instead.
  if (cls.early && cls.reason.startsWith("structured") && ca === "other") {
    const x = experiencedLevel(r.title, r.hints);
    cls = { level: x.level, reason: x.reason, early: false };
  }
  if (scope === "early" && !cls.early) return { drop: "not-entry-level" };
  const level = cls.level!;

  const geo = parseLocations(r.locations, r.countryHints);
  const mode = workMode(geo, r.mode ?? null);
  let regions = geo.regions;
  if (mode === "remote" && !geo.countries.length && !regions.length) regions = ["remote_global"];

  const job: CompactJob = {
    i: jobId(r.source, r.companySlug, r.id),
    t: r.title.slice(0, 200),
    c: r.company,
    u: r.url,
    s: r.source,
    l: displayLocation(r.locations) || (mode === "remote" ? "Remote" : ""),
    co: geo.countries,
    r: regions,
    w: mode,
    lv: level,
    ca,
    d: d ?? now.toISOString().slice(0, 10),
    v: detectVisa(r.text),
    k: extractSkills(r.title, r.text),
  };
  // "Asks N+ years" and graduation years only matter for early-career postings
  if (cls.early && cls.y !== undefined) job.y = cls.y;
  const sa = r.salary ?? extractSalary(r.text);
  if (sa) job.sa = sa;
  if (cls.early && cls.gy?.length) job.gy = cls.gy;
  return d ? { job } : { job, undated: true };
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\((m|w|d|f|h|x|all genders?|m\/w\/d|f\/m\/d|h\/f|f\/h)[^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Company name without legal suffixes, so "Acme, Inc." from one source equals "Acme" from another. */
export function companyKey(name: string): string {
  return fold(name)
    .replace(/\b(inc|incorporated|llc|l l c|ltd|limited|plc|corp|corporation|co|company|gmbh|ag|sa|sas|sarl|srl|spa|bv|b v|nv|ab|as|oy|kg|se|pte|pty|lp|llp|group|holdings?)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Normalised dedupe key across sources: same company + title + location -> one posting. */
export function dedupeKey(j: CompactJob): string {
  return `${companyKey(j.c) || fold(j.c)}|${fold(j.t)}|${fold(j.l)}`;
}

/** True when `a` should replace `b` as the kept copy of a duplicate: newer wins, then a company's own ATS over a feed. */
export function preferOver(a: CompactJob, b: CompactJob, feedSources: ReadonlySet<string>): boolean {
  if (a.d !== b.d) return a.d > b.d;
  const fa = feedSources.has(a.s);
  const fb = feedSources.has(b.s);
  if (fa !== fb) return !fa;
  return a.i < b.i;
}

/** Max postings one company may have with the same base title (staffing firms post one role in 1,000+ cities). */
export const MAX_SAME_TITLE = 20;

function baseTitle(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/\s[-–|@]\s|:|\(|,/)[0]
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Keep at most MAX_SAME_TITLE postings per company + base title. Input must be sorted newest first. */
export function capRepeats(jobs: CompactJob[]): { jobs: CompactJob[]; capped: number } {
  const seen = new Map<string, number>();
  const out: CompactJob[] = [];
  for (const j of jobs) {
    const k = `${j.c.toLowerCase()}|${baseTitle(j.t)}`;
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    if (n <= MAX_SAME_TITLE) out.push(j);
  }
  return { jobs: out, capped: jobs.length - out.length };
}
