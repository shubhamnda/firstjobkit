/**
 * Measures the search index: what representative searches transfer on a cold cache and how long they take.
 *
 *   pnpm tsx pipeline/dev/bench.ts [--dir public/data]
 *
 * Transfer is the sum of the fetched files after compression (brotli quality 4 and gzip level 6, as a CDN
 * compresses on the fly); time is the engine's own time with files read from disk (add network latency).
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { createEngine, NotFoundError, type Engine } from "../../src/lib/jobs/engine";
import { EMPTY_FILTERS, type JobFilters } from "../../src/lib/jobs/filter";
import { EARLY_LEVELS } from "../../src/lib/jobs/schema";

const argv = process.argv.slice(2);
const dir = resolve(argv[argv.indexOf("--dir") + 1] && argv.includes("--dir") ? argv[argv.indexOf("--dir") + 1] : "public/data");

export function fsEngine(dataDir: string): Engine {
  return createEngine(async (path) => {
    try {
      return JSON.parse(readFileSync(join(dataDir, "v2", path), "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new NotFoundError(path);
      throw e;
    }
  });
}

const sizes = new Map<string, { raw: number; br: number; gz: number }>();
function size(path: string) {
  let s = sizes.get(path);
  if (!s) {
    const buf = readFileSync(join(dir, "v2", path));
    s = { raw: buf.length, br: brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length, gz: gzipSync(buf, { level: 6 }).length };
    sizes.set(path, s);
  }
  return s;
}

const f = (p: Partial<JobFilters>): JobFilters => ({ ...EMPTY_FILTERS, ...p });
const CASES: [string, JobFilters][] = [
  ["initial /jobs/ view (no filters)", f({})],
  ["early career + Europe (filters only)", f({ lv: EARLY_LEVELS, r: ["europe"] })],
  ["\"software engineer\" + remote", f({ q: "software engineer", w: ["remote"] })],
  ["\"python\" + Germany + senior", f({ q: "python", co: "DE", lv: ["senior"] })],
  ["\"data analy\" (prefix) + internship + visa", f({ q: "data analy", lv: ["internship"], visa: true })],
  ["\"kotlin\" + new grad (sparse)", f({ q: "kotlin", lv: ["new_grad", "entry"] })],
  ["United States + mid + last 7 days", f({ co: "US", lv: ["mid"], days: 7 })],
];

async function main() {
  const m = JSON.parse(readFileSync(join(dir, "v2", "index.json"), "utf8"));
  console.log(`index ${dir}: ${m.total.toLocaleString("en")} jobs, ${m.files.total} files, ${(m.files.bytes / 1e6).toFixed(0)} MB raw\n`);
  console.log("query".padEnd(46), "files", "  raw KB", " br4 KB", " gz KB", "    ms", " total", "exact");
  for (const [name, filters] of CASES) {
    const e = fsEngine(dir);
    const t = performance.now();
    const r = await e.search(filters.q, filters, 0);
    const ms = performance.now() - t;
    const paths = ["index.json", ...e.fetched()];
    const tot = paths.reduce((a, p) => ({ raw: a.raw + size(p).raw, br: a.br + size(p).br, gz: a.gz + size(p).gz }), { raw: 0, br: 0, gz: 0 });
    console.log(
      name.padEnd(46),
      String(paths.length).padStart(5),
      (tot.raw / 1024).toFixed(0).padStart(8),
      (tot.br / 1024).toFixed(0).padStart(7),
      (tot.gz / 1024).toFixed(0).padStart(6),
      ms.toFixed(0).padStart(6),
      `${r.exact ? "" : "~"}${r.total}`.padStart(8),
      `${r.jobs.length} shown`,
    );
  }
  // saved jobs lookup
  const e = fsEngine(dir);
  const sample = JSON.parse(readFileSync(join(dir, "v2", m.base, "r", `${Math.floor(m.shards / 2)}.json`), "utf8")).slice(0, 5).map((j: { i: string }) => j.i);
  const t = performance.now();
  const got = await e.getJobsByIds(sample);
  const paths = ["index.json", ...e.fetched()];
  const br = paths.reduce((a, p) => a + size(p).br, 0);
  if (m.suggest) {
    const sz = size(`${m.base}${m.suggest}`);
    console.log("search-box suggestions (first focus)".padEnd(46), "    1", (sz.raw / 1024).toFixed(0).padStart(8), (sz.br / 1024).toFixed(0).padStart(7), (sz.gz / 1024).toFixed(0).padStart(6));
  }
  console.log("saved jobs: 5 ids".padEnd(46), String(paths.length).padStart(5), "".padStart(8), (br / 1024).toFixed(0).padStart(7), "".padStart(6), (performance.now() - t).toFixed(0).padStart(6), `${got.length}`.padStart(8));
}

if (import.meta.url === `file://${process.argv[1]}`) main();
