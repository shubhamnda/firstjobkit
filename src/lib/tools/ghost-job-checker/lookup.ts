/**
 * Finds a job in the index from its link and/or company and title, and the company's other roles with
 * a similar title. Runs the searches with any engine (the browser one, or a disk one in tests).
 */
import type { CompactJob } from "@/lib/jobs/schema";
import { EMPTY_FILTERS } from "@/lib/jobs/filter";
import { lookupCompany } from "@/lib/tools/company-hiring/lookup";
import { collectJobs, type JobSource } from "@/lib/tools/job-index/collect";
import { lookupQueries, matchByTitle, matchByUrl, similarRoles } from "./match";
import { parseUrl } from "./url";

export interface FindInput {
  url: string;
  company: string;
  title: string;
}

export interface Found {
  job: CompactJob;
  /** other open roles at the company with the same title */
  same: CompactJob[];
  /** other open roles at the company with a similar title */
  similar: CompactJob[];
  /** the company's roles read (for "N of its M open roles") */
  companyRoles: number;
}

export interface FindResult {
  /** "url": the link matched a listed job; "title": matched by company and title; "none": not found */
  how: "url" | "title" | "none";
  found: Found[];
  /** a link was given but is not a web address */
  badUrl: boolean;
}

/** Jobs and record files read per search when looking for a link, and record files for all of them together. */
const URL_SEARCH_MAX = 1000;
const URL_SEARCH_FILES = 16;
const URL_TOTAL_FILES = 48;
const recordFiles = (src: JobSource) => src.fetched().filter((p) => /(^|\/)r\/\d+\.json$/.test(p)).length;

export async function findJob(src: JobSource, input: FindInput, opts: { cancelled?: () => boolean; onStep?: (label: string) => void; max?: number } = {}): Promise<FindResult> {
  const url = input.url.trim();
  const badUrl = !!url && !parseUrl(url);
  let how: FindResult["how"] = "none";
  let matches: CompactJob[] = [];

  if (url && !badUrl) {
    opts.onStep?.("Looking for the link");
    const filesAtStart = recordFiles(src);
    for (const q of lookupQueries({ url, company: input.company, title: input.title })) {
      if (opts.cancelled?.() || recordFiles(src) - filesAtStart >= URL_TOTAL_FILES) break;
      const r = await collectJobs(src, q, EMPTY_FILTERS, { max: URL_SEARCH_MAX, maxRecordFiles: URL_SEARCH_FILES, step: 500, cancelled: opts.cancelled });
      matches = matchByUrl(r.jobs, url);
      if (matches.length) {
        how = "url";
        break;
      }
    }
  }

  if (!matches.length && input.company.trim() && input.title.trim() && !opts.cancelled?.()) {
    opts.onStep?.("Looking for the company and title");
    const c = await lookupCompany(src, input.company, { cancelled: opts.cancelled });
    if (c.resolution.kind === "one") {
      matches = matchByTitle(c.jobs, c.resolution.company.name, input.title, opts.max ?? 5).map((m) => m.job);
      if (matches.length) how = "title";
    }
  }

  const found: Found[] = [];
  const byCompany = new Map<string, CompactJob[]>();
  for (const job of matches.slice(0, opts.max ?? 5)) {
    if (opts.cancelled?.()) break;
    opts.onStep?.("Counting similar roles");
    let roles = byCompany.get(job.c);
    if (!roles) {
      roles = (await lookupCompany(src, job.c, { cancelled: opts.cancelled })).jobs;
      byCompany.set(job.c, roles);
    }
    const { same, similar } = similarRoles(job, roles);
    found.push({ job, same, similar, companyRoles: roles.length });
  }
  return { how: found.length ? how : "none", found, badUrl };
}
