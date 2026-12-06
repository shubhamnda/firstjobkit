/**
 * Convert a v1 data directory (meta.json + jobs-<n>.json shards) into a crawl part (NDJSON), so
 * `pnpm merge` can turn it into the v2 index.
 *
 *   pnpm tsx pipeline/dev/v1-to-part.ts --in <v1 dir> --out pipeline/.cache/parts/part-99.ndjson
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { CompactJob, JobsMeta } from "../../src/lib/jobs/schema";

const argv = process.argv.slice(2);
const arg = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) throw new Error(`--${name} is required`);
  return resolve(argv[i + 1]);
};
const inDir = arg("in");
const out = arg("out");
const meta = JSON.parse(readFileSync(join(inDir, "meta.json"), "utf8")) as JobsMeta;
if (!meta.shards?.length) throw new Error(`${inDir} has no v1 shards`);
const jobs = meta.shards.flatMap((s) => JSON.parse(readFileSync(join(inDir, s), "utf8")) as CompactJob[]);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, jobs.map((j) => JSON.stringify(j)).join("\n") + "\n");
console.log(`${jobs.length} jobs (crawled ${meta.updatedAt}) -> ${out}`);
