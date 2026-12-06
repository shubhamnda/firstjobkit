/**
 * Merge the partial results of `pnpm crawl --part i/N` into the site data.
 *
 *   pnpm merge [--parts-dir pipeline/.cache/parts] [--out public/data] [--min-jobs 1000]
 *
 * Reads every part-<i>.ndjson (one CompactJob per line), dedupes across parts and sources, applies the
 * per-company title cap, sorts newest first, and writes the v2 index, site files, RSS feeds and meta.json.
 * Also folds part-<i>.health.json into pipeline/.cache/health.json, part-<i>.seen.json (first-seen dates of
 * undated postings) into pipeline/.cache/first-seen.json, and writes the combined run report.
 *
 * Env: SITE_URL (RSS links).
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { CompactJob } from "../src/lib/jobs/schema";
import { FEEDS } from "./feeds";
import { finalizeJobs } from "./lib/finalize";
import { writeOutput } from "./lib/output";
import { mergeReports, type CrawlReport, type Health } from "./lib/parts";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const CACHE = join(HERE, ".cache");
const argv = process.argv.slice(2);
const arg = (name: string): string | undefined => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const partsDir = resolve(ROOT, arg("parts-dir") ?? "pipeline/.cache/parts");
const outDir = resolve(ROOT, arg("out") ?? "public/data");
const minJobs = Number(arg("min-jobs") ?? 1);
const siteUrl = process.env.SITE_URL || "https://firstjobkit.site";

async function* readJobs(file: string): AsyncGenerator<CompactJob> {
  const rl = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  for await (const line of rl) if (line.trim()) yield JSON.parse(line) as CompactJob;
}

async function main() {
  const t0 = Date.now();
  if (!existsSync(partsDir)) throw new Error(`No parts directory: ${partsDir}`);
  const files = readdirSync(partsDir);
  const parts = files.filter((f) => /^part-\d+\.ndjson$/.test(f)).sort();
  if (!parts.length) throw new Error(`No part-*.ndjson in ${partsDir}`);

  const all: CompactJob[] = [];
  for (const p of parts) {
    let n = 0;
    for await (const j of readJobs(join(partsDir, p))) {
      all.push(j);
      n++;
    }
    console.log(`  ${p}: ${n} jobs`);
  }
  const fin = finalizeJobs(all, new Set(FEEDS.map((f) => f.id)));
  all.length = 0;
  console.log(`merged ${parts.length} parts: ${fin.jobs.length} jobs (${fin.duplicates} duplicates, ${fin.capped} over the title cap) in ${Math.round((Date.now() - t0) / 1000)}s`);
  if (fin.jobs.length < minJobs) {
    console.error(`Only ${fin.jobs.length} jobs (minimum ${minJobs}) — refusing to overwrite existing data.`);
    process.exit(1);
  }

  const { meta, index } = writeOutput(outDir, fin.jobs, fin.companies, siteUrl);
  console.log(`index: ${index.files.total} files (${index.files.records} record, ${index.files.blocks} term, ${index.files.parts} part, ${index.files.idmap} id), ${(index.files.bytes / 1e6).toFixed(1)} MB · feeds: ${meta.feeds.length}`);
  console.log("level:", meta.counts.level);

  // health: the restored cache, updated with every part's boards
  mkdirSync(CACHE, { recursive: true });
  const healthFile = join(CACHE, "health.json");
  const health: Record<string, Health> = existsSync(healthFile) ? JSON.parse(readFileSync(healthFile, "utf8")) : {};
  for (const f of files.filter((x) => /^part-\d+\.health\.json$/.test(x))) Object.assign(health, JSON.parse(readFileSync(join(partsDir, f), "utf8")));
  writeFileSync(healthFile, JSON.stringify(health));
  // first-seen dates of undated postings: every part's, for jobs still listed
  const listed = new Set(fin.jobs.map((j) => j.i));
  const seen: Record<string, string> = {};
  for (const f of files.filter((x) => /^part-\d+\.seen\.json$/.test(x)))
    for (const [i, d] of Object.entries(JSON.parse(readFileSync(join(partsDir, f), "utf8")) as Record<string, string>)) if (listed.has(i)) seen[i] = d;
  writeFileSync(join(CACHE, "first-seen.json"), JSON.stringify(seen));

  const reports = files.filter((x) => /^part-\d+\.report\.json$/.test(x)).map((f) => JSON.parse(readFileSync(join(partsDir, f), "utf8")) as CrawlReport);
  const report = { ...mergeReports(reports), parts: parts.length, keptAfterDedupe: fin.jobs.length, duplicates: fin.duplicates, capped: fin.capped };
  writeFileSync(join(CACHE, "last-run.json"), JSON.stringify(report, null, 2));
  console.log(`done in ${Math.round((Date.now() - t0) / 1000)}s · report: ${join(CACHE, "last-run.json")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
