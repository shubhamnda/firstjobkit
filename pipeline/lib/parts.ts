/** Splitting the crawl into parts (`--part i/N`) and putting the partial results back together. */
import type { SeedCompany } from "./types";

/** Board health: a board that 404s on 2 consecutive runs is skipped for 14 days. */
export interface Health {
  /** consecutive 404s */
  dead: number;
  lastStatus: string;
  lastChecked: string;
}

export interface AtsStats {
  tried: number;
  ok: number;
  dead: number;
  failed: number;
  raw: number;
  kept: number;
}

export interface CrawlReport {
  finishedAt: string;
  seconds: number;
  seedBoards: number;
  crawled: number;
  /** boards not started because CRAWL_DEADLINE_MIN was reached */
  notStarted: number;
  skippedDead: number;
  perAts: Record<string, AtsStats>;
  feeds: Record<string, { raw: number; kept: number; error: string }>;
  rawPostings: number;
  kept: number;
  drops: Record<string, number>;
  http: Record<string, number>;
  workableDetail: Record<string, unknown>;
  deadBoards: string[];
  failures: { board: string; error: string }[];
}

/** Stable key of a board: also the health-cache key. An explicit eu: false (Personio .com) is a different board. */
export const boardKey = (c: Pick<SeedCompany, "ats" | "slug" | "eu">) => `${c.ats}:${c.eu ? "eu:" : c.eu === false ? "com:" : ""}${c.slug}`;

/** FNV-1a: a stable hash, so a board always lands in the same part. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** 0-based part of a board key out of `n` parts. */
export const partOf = (key: string, n: number) => hash32(key.toLowerCase()) % n;

/** Combine the reports of every part into one. */
export function mergeReports(reports: CrawlReport[]): CrawlReport {
  const out: CrawlReport = {
    finishedAt: new Date().toISOString(),
    seconds: 0,
    seedBoards: 0,
    crawled: 0,
    notStarted: 0,
    skippedDead: 0,
    perAts: {},
    feeds: {},
    rawPostings: 0,
    kept: 0,
    drops: {},
    http: {},
    workableDetail: {},
    deadBoards: [],
    failures: [],
  };
  for (const r of reports) {
    out.seconds = Math.max(out.seconds, r.seconds);
    out.seedBoards = Math.max(out.seedBoards, r.seedBoards);
    out.crawled += r.crawled;
    out.notStarted += r.notStarted ?? 0;
    out.skippedDead += r.skippedDead;
    for (const [a, s] of Object.entries(r.perAts)) {
      const t = (out.perAts[a] ??= { tried: 0, ok: 0, dead: 0, failed: 0, raw: 0, kept: 0 });
      for (const k of Object.keys(t) as (keyof AtsStats)[]) t[k] += s[k];
    }
    Object.assign(out.feeds, r.feeds);
    out.rawPostings += r.rawPostings;
    out.kept += r.kept;
    for (const [k, v] of Object.entries(r.drops)) out.drops[k] = (out.drops[k] ?? 0) + v;
    for (const [k, v] of Object.entries(r.http)) out.http[k] = (out.http[k] ?? 0) + v;
    for (const [k, v] of Object.entries(r.workableDetail)) if (typeof v === "number") out.workableDetail[k] = ((out.workableDetail[k] as number) ?? 0) + v;
    out.deadBoards.push(...r.deadBoards);
    out.failures.push(...r.failures);
  }
  return out;
}
