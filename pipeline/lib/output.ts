/**
 * Writes public/data: the v2 search index (lib/index-builder.ts), the site files for build-time pages
 * (landing pages, home page), RSS feeds and meta.json (a small summary kept for older readers).
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { matchesFilters } from "../../src/lib/jobs/filter";
import { isEarly, type SiteFiles } from "../../src/lib/jobs/index-format";
import type { Category, CompactJob, JobsMeta, Level, Region, Source } from "../../src/lib/jobs/schema";
import { countPlaces } from "../../src/lib/jobs/places";
import { SEGMENTS, segmentFilters } from "../../src/lib/jobs/segments";
import { NO_REDISTRIBUTION } from "../feeds";
import { buildIndex, type BuildOptions } from "./index-builder";

const FEED_ITEMS = 100;
const CATEGORY_FEED_MIN = 150;

const LEVEL_LABEL: Record<Level, string> = { internship: "Internship", new_grad: "New grad", entry: "Entry level", apprenticeship: "Apprenticeship", mid: "Mid level", senior: "Senior", lead: "Lead and manager" };
const SEGMENT_JOBS = 60;
const SHOWCASE = 120;
const REGION_LABEL: Record<Region, string> = {
  north_america: "North America",
  latin_america: "Latin America",
  europe: "Europe",
  uk_ireland: "UK & Ireland",
  india: "India",
  asia_pacific: "Asia-Pacific",
  middle_east_africa: "Middle East & Africa",
  remote_global: "Remote (global)",
};
const CATEGORY_LABEL: Record<Category, string> = {
  software: "Software", data: "Data", ai_ml: "AI / ML", design: "Design", product: "Product", marketing: "Marketing",
  sales: "Sales", finance: "Finance", operations: "Operations", hardware: "Hardware & engineering", research: "Research",
  support: "Support", people: "People / HR", legal: "Legal", other: "Other",
};

function xml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}

function salaryText(j: CompactJob): string {
  if (!j.sa) return "";
  const f = (n?: number) => (n === undefined ? "" : n.toLocaleString("en-US"));
  const range = j.sa.min !== undefined && j.sa.max !== undefined && j.sa.min !== j.sa.max ? `${f(j.sa.min)}–${f(j.sa.max)}` : f(j.sa.max ?? j.sa.min);
  return `${j.sa.cur} ${range} / ${j.sa.per}`;
}

function rss(title: string, description: string, siteUrl: string, selfPath: string, jobs: CompactJob[], updatedAt: string): string {
  const items = jobs.slice(0, FEED_ITEMS).map((j) => {
    const bits = [LEVEL_LABEL[j.lv], j.l || (j.w === "remote" ? "Remote" : ""), j.w !== "onsite" ? j.w : "", salaryText(j), j.v === "yes" ? "Visa sponsorship" : ""].filter(Boolean);
    return [
      "<item>",
      `<title>${xml(`${j.t} — ${j.c}`)}</title>`,
      `<link>${xml(j.u)}</link>`,
      `<guid isPermaLink="false">firstjobkit-${j.i}</guid>`,
      `<pubDate>${new Date(`${j.d}T00:00:00Z`).toUTCString()}</pubDate>`,
      `<category>${xml(CATEGORY_LABEL[j.ca])}</category>`,
      `<description>${xml(bits.join(" · "))}</description>`,
      "</item>",
    ].join("");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    `<title>${xml(title)}</title>`,
    `<link>${xml(siteUrl)}</link>`,
    `<description>${xml(description)}</description>`,
    "<language>en</language>",
    `<lastBuildDate>${new Date(updatedAt).toUTCString()}</lastBuildDate>`,
    `<atom:link href="${xml(`${siteUrl.replace(/\/$/, "")}/data/${selfPath}`)}" rel="self" type="application/rss+xml"/>`,
    "<ttl>720</ttl>",
    ...items,
    "</channel>",
    "</rss>",
    "",
  ].join("\n");
}

/** Landing-page numbers and newest jobs, and the home page's showcase pool: one pass over the jobs. */
export function siteFiles(jobs: CompactJob[], today: string): SiteFiles {
  const segs = SEGMENTS.map((s) => ({ slug: s.slug, f: segmentFilters(s), total: 0, companies: new Set<string>(), jobs: [] as CompactJob[] }));
  for (const j of jobs) {
    for (const s of segs) {
      if (!matchesFilters(j, s.f, today)) continue;
      s.total++;
      s.companies.add(j.c.toLowerCase());
      if (s.jobs.length < SEGMENT_JOBS) s.jobs.push(j);
    }
  }
  // Showcase: newest first, one job per company, short titles, early-career first, regions mixed;
  // plus the newest job of every country so the home page can say how many countries are covered.
  const pick: CompactJob[] = [];
  const companies = new Set<string>();
  const perRegion = new Map<string, number>();
  for (const earlyPass of [true, false]) {
    for (const j of jobs) {
      if (pick.length >= SHOWCASE) break;
      if (earlyPass !== isEarly(j.lv) || companies.has(j.c) || j.t.length > 52) continue;
      const r = j.r[0] ?? "x";
      if ((perRegion.get(r) ?? 0) >= SHOWCASE / 3) continue;
      companies.add(j.c);
      perRegion.set(r, (perRegion.get(r) ?? 0) + 1);
      pick.push(j);
    }
  }
  const countries = new Set(pick.flatMap((j) => j.co));
  for (const j of jobs) {
    if (j.co.every((c) => countries.has(c))) continue;
    j.co.forEach((c) => countries.add(c));
    pick.push(j);
  }
  return {
    segments: Object.fromEntries(segs.map((s) => [s.slug, { total: s.total, companies: s.companies.size, jobs: s.jobs }])),
    showcase: pick,
    places: countPlaces(jobs, today),
  };
}

/** RSS feeds: one pass, each feed keeps its newest FEED_ITEMS. */
function writeFeeds(outDir: string, jobs: CompactJob[], siteUrl: string, updatedAt: string): JobsMeta["feeds"] {
  const feedDir = join(outDir, "feeds");
  rmSync(feedDir, { recursive: true, force: true });
  mkdirSync(feedDir, { recursive: true });
  interface FeedDef { file: string; title: string; desc: string; test: (j: CompactJob) => boolean; min?: number; items: CompactJob[]; n: number }
  const defs: FeedDef[] = [];
  const def = (file: string, title: string, desc: string, test: (j: CompactJob) => boolean, min = 1) => defs.push({ file, title, desc, test, min, items: [], n: 0 });
  def("all.xml", "FirstJobKit — all jobs", "Newest jobs at every level worldwide, from company career pages.", () => true);
  def("all-early-career.xml", "FirstJobKit — early-career jobs", "Newest internships, new-grad, entry-level and apprenticeship jobs worldwide.", (j) => isEarly(j.lv));
  def("all-internships.xml", "FirstJobKit — internships", "Newest internships worldwide.", (j) => j.lv === "internship");
  def("all-new-grad.xml", "FirstJobKit — new grad jobs", "Newest new-graduate roles worldwide.", (j) => j.lv === "new_grad");
  def("all-entry-level.xml", "FirstJobKit — entry-level jobs", "Newest entry-level roles worldwide.", (j) => j.lv === "entry");
  def("all-apprenticeships.xml", "FirstJobKit — apprenticeships", "Newest apprenticeships worldwide.", (j) => j.lv === "apprenticeship");
  def("all-mid-level.xml", "FirstJobKit — mid-level jobs", "Newest mid-level roles worldwide.", (j) => j.lv === "mid");
  def("all-senior.xml", "FirstJobKit — senior jobs", "Newest senior roles worldwide.", (j) => j.lv === "senior");
  def("all-lead-manager.xml", "FirstJobKit — lead and manager jobs", "Newest lead, manager and director roles worldwide.", (j) => j.lv === "lead");
  def("visa-sponsorship.xml", "FirstJobKit — jobs with visa sponsorship", "Jobs whose posting says visa sponsorship is available.", (j) => j.v === "yes");
  for (const r of Object.keys(REGION_LABEL) as Region[]) {
    const slug = r.replace(/_/g, "-");
    def(`region-${slug}.xml`, `FirstJobKit — ${REGION_LABEL[r]}`, `Newest jobs in ${REGION_LABEL[r]}.`, (j) => j.r.includes(r));
    def(`region-${slug}-internships.xml`, `FirstJobKit — internships in ${REGION_LABEL[r]}`, `Newest internships in ${REGION_LABEL[r]}.`, (j) => j.lv === "internship" && j.r.includes(r), 50);
  }
  for (const c of Object.keys(CATEGORY_LABEL) as Category[]) {
    if (c === "other") continue;
    def(`category-${c.replace(/_/g, "-")}.xml`, `FirstJobKit — ${CATEGORY_LABEL[c]}`, `Newest ${CATEGORY_LABEL[c]} jobs.`, (j) => j.ca === c, CATEGORY_FEED_MIN);
  }
  for (const j of jobs) {
    // feeds whose terms forbid passing their jobs on stay out of RSS
    if (NO_REDISTRIBUTION.has(j.s)) continue;
    for (const d of defs)
      if (d.test(j)) {
        d.n++;
        if (d.items.length < FEED_ITEMS) d.items.push(j);
      }
  }
  const feeds: JobsMeta["feeds"] = [];
  for (const d of defs) {
    if (!d.n || d.n < (d.min ?? 1)) continue;
    const path = `feeds/${d.file}`;
    writeFileSync(join(outDir, path), rss(d.title, d.desc, siteUrl, path, d.items, updatedAt));
    feeds.push({ title: d.title, path });
  }
  return feeds;
}

export interface OutputResult {
  meta: JobsMeta;
  index: ReturnType<typeof buildIndex>["manifest"];
}

/**
 * Write everything for `jobs` (deduplicated, newest first) into outDir (public/data).
 * Older formats (v1 jobs-<n>.json shards) are removed.
 */
export function writeOutput(outDir: string, jobs: CompactJob[], companiesWithJobs: number, siteUrl: string, opts: Partial<BuildOptions> = {}): OutputResult {
  mkdirSync(outDir, { recursive: true });
  for (const f of readdirSync(outDir)) if (/^jobs-\d+\.json$/.test(f)) rmSync(join(outDir, f));
  const updatedAt = opts.updatedAt ?? new Date().toISOString();

  const feeds = writeFeeds(outDir, jobs, siteUrl, updatedAt);
  const { manifest, buildDir } = buildIndex(jobs, outDir, { ...opts, updatedAt, companies: companiesWithJobs });
  mkdirSync(join(buildDir, "site"), { recursive: true });
  writeFileSync(join(buildDir, "site", "site.json"), JSON.stringify(siteFiles(jobs, updatedAt.slice(0, 10))));

  const c = manifest.counts;
  const meta: JobsMeta = {
    updatedAt,
    total: jobs.length,
    companies: companiesWithJobs,
    shards: [],
    counts: {
      level: c.level as JobsMeta["counts"]["level"],
      region: c.region as JobsMeta["counts"]["region"],
      category: c.category as JobsMeta["counts"]["category"],
      source: c.sources as Partial<Record<Source, number>>,
      visa: c.visa,
    },
    feeds,
    index: `v2/${manifest.base}`,
  };
  writeFileSync(join(outDir, "meta.json"), JSON.stringify(meta, null, 2) + "\n");
  return { meta, index: manifest };
}
