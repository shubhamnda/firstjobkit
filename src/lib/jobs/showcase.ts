import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isEarly, type IndexManifest, type SegmentSummary, type SiteFiles } from "./index-format";
import type { PlaceCount } from "./places";
import type { CompactJob, JobsMeta } from "./schema";

/**
 * Build-time reader of the crawl for server-rendered pages (home page, landing pages, sitemap).
 * It never loads every job: the pipeline precomputes what these pages show into the index's site
 * file (landing-page numbers and newest jobs, a showcase pool for the home page).
 * Everything returns null before the first crawl.
 */
const DATA = path.join(process.cwd(), "public", "data");

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

let cached: Promise<{ meta: JobsMeta; manifest: IndexManifest; site: SiteFiles } | null> | null = null;

function readAll() {
  cached ??= (async () => {
    const [meta, manifest] = await Promise.all([readJson<JobsMeta>(path.join(DATA, "meta.json")), readJson<IndexManifest>(path.join(DATA, "v2", "index.json"))]);
    if (!meta || !manifest) return null;
    const site = await readJson<SiteFiles>(path.join(DATA, "v2", manifest.base, "site", "site.json"));
    return site ? { meta, manifest, site } : null;
  })().then((r) => {
    if (!r) cached = null; // no crawl yet: look again next time instead of remembering "none"
    return r;
  });
  return cached;
}

/**
 * The crawl summary and the home page's showcase pool (the newest varied jobs plus the newest job of
 * every country, so `new Set(jobs.flatMap((j) => j.co)).size` is the number of countries covered).
 */
export async function readCrawl(): Promise<{ meta: JobsMeta; jobs: CompactJob[] } | null> {
  const all = await readAll();
  return all ? { meta: all.meta, jobs: all.site.showcase } : null;
}

/** Jobs per place for the home page globe; empty before the first crawl that counts them. */
export async function readPlaces(): Promise<PlaceCount[]> {
  return (await readAll())?.site.places ?? [];
}

/** Numbers and newest jobs of one landing page (see SEGMENTS). */
export async function readSegment(slug: string): Promise<(SegmentSummary & { updatedAt: string }) | null> {
  const all = await readAll();
  const seg = all?.site.segments[slug];
  return all && seg ? { ...seg, updatedAt: all.manifest.updatedAt } : null;
}

/** A varied, recent set for the home page: about two thirds early-career roles, the rest any level; different companies and regions. */
export function pickShowcase(jobs: CompactJob[], n: number): CompactJob[] {
  const recent = [...jobs].sort((a, b) => b.d.localeCompare(a.d));
  const out: CompactJob[] = [];
  const companies = new Set<string>();
  const regionCount = new Map<string, number>();
  for (const [earlyOnly, upTo] of [[true, Math.ceil((n * 2) / 3)], [false, n]] as const) {
    for (const j of recent) {
      if (out.length >= upTo) break;
      if ((earlyOnly && !isEarly(j.lv)) || companies.has(j.c) || j.t.length > 52) continue;
      const r = j.r[0] ?? "x";
      if ((regionCount.get(r) ?? 0) >= Math.ceil(n / 3)) continue;
      companies.add(j.c);
      regionCount.set(r, (regionCount.get(r) ?? 0) + 1);
      out.push(j);
    }
  }
  return out;
}

/** The richest job for the open pane: has skills, ideally salary and a clear level. */
export function pickFeatured(jobs: CompactJob[]): CompactJob | undefined {
  const score = (j: CompactJob) => (j.sa ? 3 : 0) + Math.min(j.k.length, 6) * 0.5 + (j.v === "yes" ? 2 : 0) + (j.lv === "new_grad" ? 1 : 0) + (j.t.length < 44 ? 1 : 0);
  return [...jobs].sort((a, b) => score(b) - score(a) || b.d.localeCompare(a.d))[0];
}
