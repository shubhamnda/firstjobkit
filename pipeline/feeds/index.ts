/**
 * Public job feeds: APIs that list many companies' postings at once (no per-company board).
 * Contract between the sources work (adds feeds here) and crawl.ts (runs every feed after the
 * boards and classifies the results like any other posting).
 *
 * Rules for every feed:
 * - Free, no key required (a feed that needs a key reads it from env and is skipped without one).
 * - Its terms allow showing the postings with a link back; `attribution` is shown on /credits
 *   and in each job's source label, exactly as the provider asks.
 * - `fetch` returns RawJob[] with `source` = the feed id and `companySlug` = slugified company name.
 */
import type { Source } from "../../src/lib/jobs/schema";
import type { RawJob } from "../lib/types";
import { arbeitnow } from "./arbeitnow";
import { himalayas } from "./himalayas";
import { jobicy } from "./jobicy";
import { remoteok } from "./remoteok";
import { remotive } from "./remotive";

export interface Feed {
  id: Source;
  /** display name, e.g. "Remotive" */
  name: string;
  /** the provider's home page, linked from /credits */
  homepage: string;
  /** the attribution text the provider requires */
  attribution: string;
  fetch(): Promise<RawJob[]>;
}

/**
 * Registered feeds. Not included: The Muse (its API and API docs answer automated clients with a
 * Cloudflare challenge, so its terms could not be read or the API used).
 * Remotive and Himalayas forbid passing their jobs on to Google Jobs / other boards, including
 * through RSS feeds or JobPosting structured data: keep feed jobs out of those outputs
 * (see NO_REDISTRIBUTION).
 */
export const FEEDS: Feed[] = [remotive, remoteok, himalayas, jobicy, arbeitnow];

/** Feeds whose terms forbid re-publishing their jobs (RSS, JobPosting JSON-LD, Telegram digests, …). */
export const NO_REDISTRIBUTION: ReadonlySet<Source> = new Set<Source>(["remotive", "himalayas"]);
