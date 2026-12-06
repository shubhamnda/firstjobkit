/**
 * Shared job data contract between the crawler (pipeline/) and the website.
 * The pipeline writes these files into public/data/:
 *
 * public/data/meta.json      -> JobsMeta (summary: totals, counts, feeds, where the index is)
 * public/data/v2/index.json  -> the search index manifest (IndexManifest in ./index-format.ts)
 * public/data/v2/b/<build>/  -> the search index: CompactJob records, postings, cube, site files
 *                               (format: docs/SEARCH-INDEX.md; reader: ./engine.ts)
 * public/data/feeds/*.xml    -> RSS feeds (see meta.feeds)
 */

/**
 * Experience level. The first four are early-career (the original FirstJobKit scope);
 * mid / senior / lead cover everyone else, so the search serves every job seeker.
 * lead = staff, principal, manager, director, head of, VP and executive roles.
 */
export type Level = "internship" | "apprenticeship" | "new_grad" | "entry" | "mid" | "senior" | "lead";

/** The early-career levels, for the student-facing pages and filters. */
export const EARLY_LEVELS: Level[] = ["internship", "apprenticeship", "new_grad", "entry"];

export type Category =
  | "software"
  | "data"
  | "ai_ml"
  | "design"
  | "product"
  | "marketing"
  | "sales"
  | "finance"
  | "operations"
  | "hardware"
  | "research"
  | "support"
  | "people"
  | "legal"
  | "other";

export type WorkMode = "onsite" | "hybrid" | "remote";

export type Region =
  | "north_america"
  | "latin_america"
  | "europe"
  | "uk_ireland"
  | "india"
  | "asia_pacific"
  | "middle_east_africa"
  | "remote_global";

/**
 * Where a posting came from. ATS platforms are crawled per company board; feeds are public
 * job APIs that list many companies at once (each keeps its required attribution).
 */
export type Source =
  // ATS platforms (one board per company)
  | "greenhouse"
  | "lever"
  | "ashby"
  | "smartrecruiters"
  | "workable"
  | "recruitee"
  | "workday"
  | "icims"
  | "personio"
  | "teamtailor"
  | "bamboohr"
  | "breezy"
  | "jazzhr"
  | "jobvite"
  | "pinpoint"
  | "rippling"
  | "oracle"
  | "successfactors"
  | "comeet"
  // public job feeds (many companies per source)
  | "remotive"
  | "arbeitnow"
  | "himalayas"
  | "remoteok"
  | "jobicy"
  | "themuse"
  | "other";

/** Visa sponsorship signal read from the posting text. */
export type Visa = "yes" | "no" | "unknown";

/**
 * Compact job record. Short keys keep the static files small.
 * Every field except those marked optional is always present.
 */
export interface CompactJob {
  /** stable id: `${source}:${companySlug}:${sourceJobId}` hashed to 10 chars */
  i: string;
  /** title */
  t: string;
  /** company display name */
  c: string;
  /** apply URL on the company's own careers page / ATS */
  u: string;
  /** source ATS */
  s: Source;
  /** location text as shown, normalised (e.g. "Berlin, Germany") */
  l: string;
  /** ISO-3166 alpha-2 country codes (may be several, or [] if unknown / global remote) */
  co: string[];
  /** regions derived from countries */
  r: Region[];
  /** work mode */
  w: WorkMode;
  /** level */
  lv: Level;
  /** category */
  ca: Category;
  /** posted / updated date, YYYY-MM-DD */
  d: string;
  /** visa sponsorship signal */
  v: Visa;
  /**
   * Hidden experience requirement: the largest "N+ years" the description asks for.
   * Early-career postings only, present only when found. Flagged on the site when y >= 2.
   */
  y?: number;
  /** salary, when the posting states it */
  sa?: { min?: number; max?: number; cur: string; per: "year" | "month" | "hour" };
  /** up to 8 normalised skill tags, lowercase (e.g. "python", "sql", "figma") */
  k: string[];
  /** graduation years mentioned as eligible (e.g. [2026, 2027]); early-career postings only */
  gy?: number[];
}

export interface JobsMeta {
  /** ISO timestamp of the crawl */
  updatedAt: string;
  total: number;
  companies: number;
  /** v1 shard file names relative to /data; always [] since the v2 index (kept for older readers) */
  shards: string[];
  counts: {
    level: Record<Level, number>;
    region: Partial<Record<Region, number>>;
    category: Partial<Record<Category, number>>;
    source: Partial<Record<Source, number>>;
    visa: number;
  };
  /** RSS feeds: { title, path } with path relative to /data */
  feeds: { title: string; path: string }[];
  /** the v2 index build directory relative to /data, e.g. "v2/b/20261206-041700/" */
  index?: string;
}
