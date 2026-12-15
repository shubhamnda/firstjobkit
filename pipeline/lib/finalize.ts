/** Crawl results -> the final job list: cross-source dedupe, newest first, per-company title cap. */
import type { CompactJob } from "../../src/lib/jobs/schema";
import { capRepeats, dedupeKey, preferOver } from "./normalize";
import { correctIndiana } from "./geo";
import { companyName, oracleSite } from "./company";

export interface Finalized {
  jobs: CompactJob[];
  /** postings merged into another copy (same id, or same company + title + location) */
  duplicates: number;
  /** postings over the per-company same-title cap */
  capped: number;
  /** distinct companies (source + name) with at least one job */
  companies: number;
}

/**
 * Newest first (by posting date). Within one day, jobs are grouped by category, region and level, then
 * company and title: searches usually narrow by those, so their results sit in fewer record files.
 * The order is total, so job ids are stable for the same input.
 */
export function compareJobs(a: CompactJob, b: CompactJob): number {
  if (a.d !== b.d) return a.d < b.d ? 1 : -1;
  if (a.ca !== b.ca) return a.ca < b.ca ? -1 : 1;
  const ra = a.r[0] ?? "";
  const rb = b.r[0] ?? "";
  if (ra !== rb) return ra < rb ? -1 : 1;
  if (a.lv !== b.lv) return a.lv < b.lv ? -1 : 1;
  if (a.c !== b.c) return a.c < b.c ? -1 : 1;
  if (a.t !== b.t) return a.t < b.t ? -1 : 1;
  return a.i < b.i ? -1 : a.i > b.i ? 1 : 0;
}

export function finalizeJobs(input: Iterable<CompactJob>, feedSources: ReadonlySet<string> = new Set()): Finalized {
  const byId = new Map<string, CompactJob>();
  let seen = 0;
  for (const raw of input) {
    seen++;
    const fixed = correctIndiana(raw);
    const c = companyName(fixed.c, fixed.u);
    const j = c === fixed.c ? fixed : { ...fixed, c };
    const prev = byId.get(j.i);
    if (!prev || preferOver(j, prev, feedSources)) byId.set(j.i, j);
  }
  // one Oracle server can list the same job on several career sites ("Cummins", "Cummins Veterans")
  const byServerId = new Map<string, CompactJob>();
  for (const j of byId.values()) {
    const o = oracleSite(j.u);
    const k = o ? `${o.code}|${o.id}` : j.i;
    const prev = byServerId.get(k);
    if (!prev || preferOver(j, prev, feedSources)) byServerId.set(k, j);
  }
  const byKey = new Map<string, CompactJob>();
  for (const j of byServerId.values()) {
    const k = dedupeKey(j);
    const prev = byKey.get(k);
    if (!prev || preferOver(j, prev, feedSources)) byKey.set(k, j);
  }
  byId.clear();
  byServerId.clear();
  const sorted = [...byKey.values()].sort(compareJobs);
  byKey.clear();
  const { jobs, capped } = capRepeats(sorted);
  const companies = new Set(jobs.map((j) => `${j.s}:${j.c.toLowerCase()}`)).size;
  return { jobs, duplicates: seen - sorted.length, capped, companies };
}
