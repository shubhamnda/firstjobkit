/**
 * Reads many jobs from the site's static job index (docs/SEARCH-INDEX.md) for the tools that count
 * or group jobs: skills in demand, company hiring check, ghost job checker.
 *
 * It asks the engine for a growing first page, the way the /jobs page's "Show more" does, so no job is
 * skipped when a keyword search stops early on its byte budget. It stops at `max` jobs, at the end of
 * the matches, or after `maxRecordFiles` new record files, so a sparse search stays quick on a large index.
 * No React, no fetch of its own: give it any engine (the browser one, or one with a disk loader in tests).
 */
import type { Engine } from "@/lib/jobs/engine";
import type { JobFilters } from "@/lib/jobs/filter";
import type { CompactJob } from "@/lib/jobs/schema";

export type JobSource = Pick<Engine, "search" | "fetched">;

export interface CollectProgress {
  /** jobs read so far */
  read: number;
  /** jobs this run will read at most: min(max, matching jobs) */
  target: number;
  /** matching jobs in the index (an estimate when `exact` is false) */
  total: number;
  exact: boolean;
}

export interface CollectOptions {
  /** most jobs to read */
  max: number;
  /** jobs added per engine call */
  step?: number;
  /** stop after this many new record files (each holds a few hundred jobs) */
  maxRecordFiles?: number;
  onProgress?: (p: CollectProgress) => void;
  /** checked between engine calls; return true to stop early (a newer request replaced this one) */
  cancelled?: () => boolean;
}

export interface CollectResult {
  /** the jobs read, newest first */
  jobs: CompactJob[];
  /** matching jobs in the index; an estimate when `exact` is false */
  total: number;
  exact: boolean;
  /** every matching job was read */
  complete: boolean;
  /** stopped at `max` with more matches left */
  capped: boolean;
  /** stopped at the record-file budget with more matches left */
  sizeLimited: boolean;
  cancelled: boolean;
}

const RECORD_FILE = /(^|\/)r\/\d+\.json$/;
const recordFiles = (paths: string[]) => paths.reduce((n, p) => n + (RECORD_FILE.test(p) ? 1 : 0), 0);

export async function collectJobs(src: JobSource, query: string, filters: JobFilters, opts: CollectOptions): Promise<CollectResult> {
  const max = Math.max(1, Math.floor(opts.max));
  const step = Math.max(20, Math.floor(opts.step ?? 250));
  const fileBudget = opts.maxRecordFiles ?? Infinity;
  const filesAtStart = recordFiles(src.fetched());
  let limit = Math.min(step, max);
  let jobs: CompactJob[] = [];
  let total = 0;
  let exact = true;
  let hasMore = true;
  let stalls = 0;
  let sizeLimited = false;
  let cancelled = false;

  for (;;) {
    if (opts.cancelled?.()) {
      cancelled = true;
      break;
    }
    const fetchedBefore = src.fetched().length;
    const r = await src.search(query, filters, 0, limit);
    const progressed = r.jobs.length > jobs.length || src.fetched().length > fetchedBefore;
    jobs = r.jobs;
    total = Math.max(r.total, r.jobs.length);
    exact = r.exact;
    hasMore = r.hasMore;
    opts.onProgress?.({ read: Math.min(jobs.length, max), target: Math.min(max, total), total, exact });
    if (!hasMore || jobs.length >= max) break;
    if (recordFiles(src.fetched()) - filesAtStart >= fileBudget) {
      sizeLimited = true;
      break;
    }
    if (jobs.length < limit) {
      // a keyword search stopped on its byte budget: the same call goes on from the cached lists
      stalls = progressed ? 0 : stalls + 1;
      if (stalls >= 2) break;
      continue;
    }
    stalls = 0;
    limit = Math.min(max, limit + step);
  }

  jobs = jobs.slice(0, max);
  const complete = !hasMore && !cancelled;
  return {
    jobs,
    total: complete ? jobs.length : total,
    exact: complete ? true : exact,
    complete,
    capped: !complete && !sizeLimited && !cancelled && jobs.length >= max,
    sizeLimited,
    cancelled,
  };
}
