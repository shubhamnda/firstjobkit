/**
 * Finds a company's jobs in the index: searches its name, keeps the jobs whose company matches
 * (exact first, "did you mean" when several match), reading at most COMPANY_MAX jobs.
 */
import { EMPTY_FILTERS } from "@/lib/jobs/filter";
import type { CompactJob } from "@/lib/jobs/schema";
import { collectJobs, type CollectProgress, type CollectResult, type JobSource } from "@/lib/tools/job-index/collect";
import { exactQuery } from "@/lib/tools/job-index/names";
import { COMPANY_MAX, companyChoices, jobsOf, resolveCompany, type Resolution } from "./aggregate";

/** Record files one company check may read (a few hundred jobs each). */
export const COMPANY_FILE_BUDGET = 60;

export interface CompanyLookup {
  resolution: Resolution;
  /** the chosen company's jobs, newest first ([] unless resolution.kind is "one") */
  jobs: CompactJob[];
  /** the search that found them */
  read: Omit<CollectResult, "jobs">;
}

export interface LookupOptions {
  max?: number;
  maxRecordFiles?: number;
  onProgress?: (p: CollectProgress) => void;
  cancelled?: () => boolean;
}

export async function lookupCompany(src: JobSource, typed: string, opts: LookupOptions = {}): Promise<CompanyLookup> {
  const exact = exactQuery(typed);
  const empty: CompanyLookup = {
    resolution: { kind: "none" },
    jobs: [],
    read: { total: 0, exact: true, complete: true, capped: false, sizeLimited: false, cancelled: false },
  };
  if (!exact) return empty;
  const run = (q: string) =>
    collectJobs(src, q, EMPTY_FILTERS, {
      max: opts.max ?? COMPANY_MAX,
      maxRecordFiles: opts.maxRecordFiles ?? COMPANY_FILE_BUDGET,
      step: 400,
      onProgress: opts.onProgress,
      cancelled: opts.cancelled,
    });
  let r = await run(exact);
  let choices = companyChoices(r.jobs, typed);
  if (!choices.length && !r.cancelled) {
    // a partly typed name: let the last word be a prefix ("canon" finds "Canonical")
    r = await run(exact.trimEnd());
    choices = companyChoices(r.jobs, typed);
  }
  const resolution = resolveCompany(choices);
  const { jobs, ...read } = r;
  return { resolution, jobs: resolution.kind === "one" ? jobsOf(jobs, resolution.company.key) : [], read };
}
