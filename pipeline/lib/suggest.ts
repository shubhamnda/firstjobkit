/**
 * Search suggestions for the job search box: the most common job titles, skills, companies and
 * places in today's jobs, each with its job count. Written once per build as `suggest.json`
 * (~40 KB compressed) and loaded the first time someone focuses the search box.
 */
import type { CompactJob } from "../../src/lib/jobs/schema";
import type { SuggestFile, SuggestKind } from "../../src/lib/jobs/suggest-format";

const LIMITS: Record<SuggestKind, number> = { t: 1500, s: 400, c: 1500, l: 600 };
const POPULAR = 10;

/** "Senior Software Engineer II - Payments (Remote)" -> "Senior Software Engineer II" */
export function baseTitle(title: string): string {
  return title
    .replace(/\s*[([{].*$/, "")
    .split(/\s+[-–—|/]\s+|,\s+|:\s+/)[0]
    .replace(/\s+/g, " ")
    .trim();
}

function topOf(counts: Map<string, { label: string; n: number; labels: Map<string, number> }>, limit: number) {
  return [...counts.values()]
    .filter((v) => v.n >= 2 || counts.size < 50)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map((v) => {
      // the most used spelling of the key
      let best = v.label;
      let max = 0;
      for (const [l, n] of v.labels) if (n > max) [best, max] = [l, n];
      return [best, v.n] as [string, number];
    });
}

export function buildSuggestions(jobs: CompactJob[]): SuggestFile {
  const maps: Record<SuggestKind, Map<string, { label: string; n: number; labels: Map<string, number> }>> = {
    t: new Map(),
    s: new Map(),
    c: new Map(),
    l: new Map(),
  };
  const add = (kind: SuggestKind, raw: string) => {
    const label = raw.trim();
    if (label.length < 2 || label.length > 60) return;
    const key = label.toLowerCase();
    const m = maps[kind];
    const e = m.get(key) ?? { label, n: 0, labels: new Map<string, number>() };
    e.n++;
    e.labels.set(label, (e.labels.get(label) ?? 0) + 1);
    m.set(key, e);
  };
  for (const j of jobs) {
    add("t", baseTitle(j.t));
    for (const k of new Set(j.k)) add("s", k);
    add("c", j.c);
    // places: each "City, Region, Country" part on its own, once per job
    const places = new Set<string>();
    for (const loc of j.l.split(/\s*[;·|]\s*/)) {
      for (const part of loc.split(/\s*,\s*/)) if (part && !/^\d/.test(part) && !/remote|hybrid|multiple|locations?$/i.test(part)) places.add(part);
    }
    for (const p of places) add("l", p);
  }
  const t = topOf(maps.t, LIMITS.t);
  // skills are stored lowercase: show them with a capital ("python" -> "Python", keeps "SQL", "AWS")
  const s = topOf(maps.s, LIMITS.s).map(([l, n]) => [l.charAt(0).toUpperCase() + l.slice(1), n] as [string, number]);
  return {
    version: 1,
    t,
    s,
    c: topOf(maps.c, LIMITS.c),
    l: topOf(maps.l, LIMITS.l),
    // clear multi-word titles read better as chips than one-word ones ("Stage", "Associate")
    popular: [...t.filter(([l]) => l.includes(" ") && l.split(" ").length <= 3 && l.length <= 28 && /^[\x20-\x7e]+$/.test(l)).slice(0, POPULAR - 3).map(([l]) => l), ...s.slice(0, 3).map(([l]) => l)],
  };
}
