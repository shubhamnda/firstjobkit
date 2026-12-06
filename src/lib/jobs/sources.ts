import type { Source } from "./schema";

/**
 * Public job feeds the crawler reads (pipeline/feeds), as the site shows them: each feed job carries a
 * "via <feed>" credit linking to the provider, worded as the provider asks, and the feeds are credited
 * in job rows. Kept in step with pipeline/feeds/index.ts by a pipeline test.
 *
 * - Links to the providers are plain links (no rel="nofollow"): Remote OK asks for a followed link.
 *   Never show a provider's logo (Remote OK forbids using its logo).
 * - `redistribute: false`: the provider forbids passing its jobs on (RSS feeds, Telegram digests,
 *   JobPosting structured data). The pipeline keeps those jobs out of all of them.
 * - Arbeitnow is free for non-commercial use only. If FirstJobKit ever charges users (paid plans,
 *   ads beyond the labelled sponsor slots), switch the Arbeitnow feed off or license it.
 */
export interface FeedSource {
  name: string;
  homepage: string;
  /** the credit text the provider asks for */
  attribution: string;
  redistribute: boolean;
}

export const FEED_SOURCES: Partial<Record<Source, FeedSource>> = {
  remotive: { name: "Remotive", homepage: "https://remotive.com", attribution: "Source: Remotive", redistribute: false },
  remoteok: { name: "Remote OK", homepage: "https://remoteok.com", attribution: "Source: Remote OK", redistribute: true },
  himalayas: { name: "Himalayas", homepage: "https://himalayas.app", attribution: "Source: Himalayas (himalayas.app)", redistribute: false },
  jobicy: { name: "Jobicy", homepage: "https://jobicy.com", attribution: "Source: Jobicy (jobicy.com)", redistribute: true },
  arbeitnow: { name: "Arbeitnow", homepage: "https://www.arbeitnow.com", attribution: "Source: Arbeitnow (arbeitnow.com)", redistribute: true },
};

export const feedSource = (s: Source): FeedSource | undefined => FEED_SOURCES[s];

/** May this job be passed on outside the site (RSS, digests, structured data)? */
export const mayRedistribute = (s: Source) => FEED_SOURCES[s]?.redistribute ?? true;
