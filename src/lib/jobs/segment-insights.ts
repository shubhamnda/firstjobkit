import type { CompactJob } from "./schema";

/**
 * Plain facts about the newest jobs on a landing page: where they are, who posts the most, how many
 * are remote or state a salary. Gives every landing page its own text from its own data.
 */
export interface SegmentInsights {
  /** jobs the facts are drawn from */
  n: number;
  places: string[];
  companies: string[];
  remote: number;
  hybrid: number;
  salary: number;
  /** early-career jobs that ask for 2+ years */
  asksYears: number;
  /** posted in the 7 days before `asOf` */
  lastWeek: number;
}

function top(values: string[], k: number): string[] {
  const count = new Map<string, number>();
  for (const v of values) if (v) count.set(v, (count.get(v) ?? 0) + 1);
  return [...count.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, k)
    .map(([v]) => v);
}

/** The town or city of a shown location ("Pune, Maharashtra, India" -> "Pune"); "" for remote-only. */
export function placeOf(l: string): string {
  const first = l.split(/[,;·|]/)[0]?.trim() ?? "";
  if (!first || /^(remote|anywhere|hybrid|multiple locations?)\b/i.test(first)) return "";
  return first.length > 32 ? "" : first;
}

export function segmentInsights(jobs: CompactJob[], asOf: Date): SegmentInsights {
  const weekAgo = new Date(asOf.getTime() - 7 * 864e5).toISOString().slice(0, 10);
  return {
    n: jobs.length,
    places: top(jobs.map((j) => placeOf(j.l)), 4),
    companies: top(jobs.map((j) => j.c), 4),
    remote: jobs.filter((j) => j.w === "remote").length,
    hybrid: jobs.filter((j) => j.w === "hybrid").length,
    salary: jobs.filter((j) => !!j.sa).length,
    asksYears: jobs.filter((j) => (j.y ?? 0) >= 2).length,
    lastWeek: jobs.filter((j) => j.d >= weekAgo).length,
  };
}

/** "A, B and C" */
export function listJoin(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
