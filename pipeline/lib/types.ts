import type { Source, WorkMode } from "../../src/lib/jobs/schema";
import type { Ats } from "./ats-url";
import type { LevelHints } from "./classify";
import type { Salary } from "./salary";

export interface SeedCompany {
  ats: Ats;
  slug: string;
  name: string;
  eu?: boolean;
}

/** A posting as fetched, before classification. `text` is plain text and is never written out. */
export interface RawJob {
  source: Source;
  companySlug: string;
  company: string;
  id: string;
  title: string;
  url: string;
  locations: string[];
  /** ISO2 codes or country names from structured fields */
  countryHints: string[];
  department: string;
  text: string;
  /** posted / updated timestamps (any parseable form) */
  dates: (string | number | null | undefined)[];
  mode?: WorkMode | null;
  hints: LevelHints;
  salary?: Salary;
}

/**
 * Called by fetchers that need a second request per posting for the description (SmartRecruiters,
 * Workable, Workday, BambooHR, …). True = worth a detail request: the posting looks early-career, so its
 * description decides the level, "asks N+ years" and graduation years. False = skip the detail request,
 * but still return the posting from its list data: every level is kept, and experienced postings are
 * classified from the title and structured fields.
 */
export type Prefilter = (title: string, hints: LevelHints, dates: (string | number | null | undefined)[]) => boolean;

export interface BoardResult {
  company?: string;
  /** postings on the board (before any filtering) */
  total: number;
  jobs: RawJob[];
}

export type Fetcher = (c: SeedCompany, prefilter: Prefilter) => Promise<BoardResult>;
