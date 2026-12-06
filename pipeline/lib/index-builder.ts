/**
 * Builds the static search index (format: docs/SEARCH-INDEX.md, shared code: src/lib/jobs/index-format.ts).
 *
 *   <out>/v2/index.json                  manifest (small, re-fetched on every visit)
 *   <out>/v2/b/<build>/r/<n>.json        job records, `shardSize` per file, newest first (job id = rank)
 *   <out>/v2/b/<build>/t/<n>.json        term blocks: sorted terms -> inline postings or part references
 *   <out>/v2/b/<build>/p/<n>.json        parts of long posting lists, in id order
 *   <out>/v2/b/<build>/id/<n>.json       id map: stable job id ("i") -> job id, for saved jobs
 *   <out>/v2/b/<build>/cube.json         exact counts per filter combination
 *
 * Memory: postings are built in typed arrays (two Int32Arrays of ~(tokens + filters) per job),
 * so 3M jobs fit in a few GB of heap.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  A_EXP2,
  CATEGORIES,
  LEVELS,
  MODES,
  REGIONS,
  T,
  ageBucket,
  cubeKey,
  isAttributed,
  isEarly,
  jobTokens,
  packAttr,
  type CubeFile,
  type IndexManifest,
  type PartFile,
  type PartRef,
  type TermEntry,
} from "../../src/lib/jobs/index-format";
import { daysBetween } from "../../src/lib/jobs/filter";
import type { CompactJob } from "../../src/lib/jobs/schema";
import { buildSuggestions } from "./suggest";

export interface BuildOptions {
  /** ISO timestamp of the crawl */
  updatedAt: string;
  companies: number;
  /** jobs per record file; default grows with the job count so record files stay ≤ ~5,000 */
  shardSize?: number;
  /** an inline posting list longer than this (bytes of JSON) moves to part files */
  bigTermBytes?: number;
  /** target JSON size of one part file */
  partBytes?: number;
  /** target JSON size of one term block */
  blockBytes?: number;
  /** keep these old build directories (default: remove every older build) */
  keepBuilds?: number;
}

export interface BuildResult {
  manifest: IndexManifest;
  /** absolute path of the new build directory (site files can be added next to the index) */
  buildDir: string;
}

const digits = (n: number) => (n < 10 ? 1 : n < 100 ? 2 : n < 1000 ? 3 : n < 10000 ? 4 : n < 100000 ? 5 : n < 1000000 ? 6 : n < 10000000 ? 7 : 8);

/** Growable Int32 buffer. */
class IntBuf {
  a: Int32Array;
  n = 0;
  constructor(cap = 1 << 16) {
    this.a = new Int32Array(cap);
  }
  push(v: number) {
    if (this.n === this.a.length) {
      const b = new Int32Array(this.a.length * 2);
      b.set(this.a);
      this.a = b;
    }
    this.a[this.n++] = v;
  }
}

export function buildId(updatedAt: string): string {
  return updatedAt.replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
}

/** Filter terms of one job (attributes cover them for keyword searches; these lists drive filter-only searches). */
function filterTerms(j: CompactJob, gyYears: number[]): string[] {
  const out = [T.level(j.lv), T.mode(j.w), T.category(j.ca)];
  if (isEarly(j.lv)) out.push(T.early);
  for (const r of j.r) out.push(T.region(r));
  for (const c of j.co) out.push(T.country(c));
  if (j.v === "yes") out.push(T.visa);
  if (j.sa) out.push(T.salary);
  if (isEarly(j.lv) && (j.y ?? 0) >= 2) out.push(T.exp2);
  if (j.gy?.length) for (const y of gyYears) if (!j.gy.includes(y)) out.push(T.notGy(y));
  return out;
}

/**
 * Write the index for `jobs`, which must already be deduplicated and sorted newest first.
 * Returns the manifest; `<out>/v2/index.json` is written last so readers never see a half-built index.
 */
export function buildIndex(jobs: CompactJob[], outDir: string, opts: BuildOptions): BuildResult {
  const N = jobs.length;
  const build = buildId(opts.updatedAt);
  const v2 = join(outDir, "v2");
  const base = `b/${build}/`;
  const dir = join(v2, base);
  rmSync(dir, { recursive: true, force: true });
  for (const sub of ["r", "t", "p", "id"]) mkdirSync(join(dir, sub), { recursive: true });
  const today = opts.updatedAt.slice(0, 10);
  const shardSize = opts.shardSize ?? Math.max(500, Math.ceil(N / 5000 / 50) * 50);
  const bigTermBytes = opts.bigTermBytes ?? 40_000;
  const partBytes = opts.partBytes ?? 240_000;
  const blockBytes = opts.blockBytes ?? 160_000;
  let fileCount = 0;
  let byteCount = 0;
  const write = (rel: string, data: unknown) => {
    const s = JSON.stringify(data);
    writeFileSync(join(dir, rel), s);
    fileCount++;
    byteCount += Buffer.byteLength(s);
  };

  // ── search-box suggestions ──
  write("suggest.json", buildSuggestions(jobs));

  // ── records ──
  const shards = Math.max(1, Math.ceil(N / shardSize));
  for (let s = 0; s < shards; s++) write(`r/${s}.json`, jobs.slice(s * shardSize, (s + 1) * shardSize));

  // ── counts, attributes, cube ──
  const counts: IndexManifest["counts"] = {
    level: Object.fromEntries(LEVELS.map((l) => [l, 0])),
    mode: Object.fromEntries(MODES.map((m) => [m, 0])),
    region: Object.fromEntries(REGIONS.map((r) => [r, 0])),
    category: Object.fromEntries(CATEGORIES.map((c) => [c, 0])),
    country: {},
    gy: {},
    visa: 0,
    salary: 0,
    exp2: 0,
    sources: {},
  };
  const attrs = new Int32Array(N);
  const cube = new Map<number, number>();
  const dates: [string, number][] = [];
  for (let id = 0; id < N; id++) {
    const j = jobs[id];
    const a = packAttr(j);
    attrs[id] = a;
    if (!dates.length || dates[dates.length - 1][0] !== j.d) dates.push([j.d, id]);
    const key = cubeKey(a, ageBucket(daysBetween(j.d, today)));
    cube.set(key, (cube.get(key) ?? 0) + 1);
    counts.level[j.lv]++;
    counts.mode[j.w]++;
    counts.category[j.ca]++;
    for (const r of j.r) counts.region[r]++;
    for (const c of j.co) counts.country[c] = (counts.country[c] ?? 0) + 1;
    for (const y of j.gy ?? []) counts.gy[y] = (counts.gy[y] ?? 0) + 1;
    if (j.v === "yes") counts.visa++;
    if (j.sa) counts.salary++;
    if (a & A_EXP2) counts.exp2++;
    counts.sources[j.s] = (counts.sources[j.s] ?? 0) + 1;
  }
  const gyYears = Object.keys(counts.gy).map(Number).sort();
  {
    const keys = [...cube.keys()].sort((x, y) => x - y);
    const k: number[] = [];
    let prev = 0;
    for (const x of keys) {
      k.push(x - prev);
      prev = x;
    }
    const cubeFile: CubeFile = { k, n: keys.map((x) => cube.get(x)!) };
    write("cube.json", cubeFile);
  }

  // ── postings: one tokenize pass into a flat term-id list, then counting sort into posting lists ──
  const termId = new Map<string, number>();
  const termNames: string[] = [];
  const flat = new IntBuf(1 << 20);
  const jobStart = new Int32Array(N + 1);
  for (let id = 0; id < N; id++) {
    jobStart[id] = flat.n;
    const j = jobs[id];
    for (const t of [...jobTokens(j), ...filterTerms(j, gyYears)]) {
      let tid = termId.get(t);
      if (tid === undefined) {
        tid = termNames.length;
        termId.set(t, tid);
        termNames.push(t);
      }
      flat.push(tid);
    }
  }
  jobStart[N] = flat.n;
  const T_COUNT = termNames.length;
  const df = new Int32Array(T_COUNT);
  for (let i = 0; i < flat.n; i++) df[flat.a[i]]++;
  const start = new Int32Array(T_COUNT + 1);
  for (let t = 0; t < T_COUNT; t++) start[t + 1] = start[t] + df[t];
  const fill = start.slice(0, T_COUNT);
  const postings = new Int32Array(flat.n);
  for (let id = 0; id < N; id++) for (let i = jobStart[id]; i < jobStart[id + 1]; i++) postings[fill[flat.a[i]]++] = id;
  flat.a = new Int32Array(0); // release

  // ── term blocks and parts ──
  const order = termNames.map((_, i) => i).sort((x, y) => (termNames[x] < termNames[y] ? -1 : termNames[x] > termNames[y] ? 1 : 0));
  const blocks: string[] = [];
  let block: Record<string, TermEntry> = {};
  let blockSize = 0;
  let blockFirst: string | null = null;
  let partNo = 0;
  const flushBlock = () => {
    if (blockFirst === null) return;
    write(`t/${blocks.length}.json`, block);
    blocks.push(blockFirst);
    block = {};
    blockSize = 0;
    blockFirst = null;
  };
  const filterDf: Record<string, number> = {};
  for (const tid of order) {
    const name = termNames[tid];
    const lo = start[tid];
    const hi = start[tid + 1];
    const n = hi - lo;
    const withAttr = isAttributed(name);
    if (name.includes(":")) filterDf[name] = n;
    // JSON size inline (exact) and as parts (attributes dictionary-encoded: ~3 bytes each)
    let bytes = 0;
    let partEst = 0;
    let prev = 0;
    for (let i = lo; i < hi; i++) {
      const dl = digits(postings[i] - prev) + 1;
      bytes += dl;
      partEst += dl;
      if (withAttr) {
        bytes += digits(attrs[postings[i]]) + 1;
        partEst += 3;
      }
      prev = postings[i];
    }
    let entry: TermEntry;
    if (bytes <= bigTermBytes) {
      const d: number[] = new Array(n);
      prev = 0;
      for (let i = lo; i < hi; i++) {
        d[i - lo] = postings[i] - prev;
        prev = postings[i];
      }
      entry = withAttr ? { n, d, a: Array.from(postings.subarray(lo, hi), (id) => attrs[id]) } : { n, d };
    } else {
      const per = Math.max(1000, Math.floor((n * partBytes) / partEst));
      const p: PartRef[] = [];
      for (let s = lo; s < hi; s += per) {
        const e = Math.min(hi, s + per);
        const d: number[] = new Array(e - s);
        let pv = 0;
        for (let i = s; i < e; i++) {
          d[i - s] = postings[i] - pv;
          pv = postings[i];
        }
        let file: PartFile = [d];
        if (withAttr) {
          const freq = new Map<number, number>();
          for (let i = s; i < e; i++) freq.set(attrs[postings[i]], (freq.get(attrs[postings[i]]) ?? 0) + 1);
          const dict = [...freq.keys()].sort((x, y) => freq.get(y)! - freq.get(x)!);
          const at = new Map(dict.map((v, k) => [v, k]));
          file = [d, Array.from(postings.subarray(s, e), (id) => at.get(attrs[id])!), dict];
        }
        const json = JSON.stringify(file);
        writeFileSync(join(dir, `p/${partNo}.json`), json);
        fileCount++;
        byteCount += json.length;
        p.push([postings[s], postings[e - 1], e - s, partNo, json.length]);
        partNo++;
      }
      entry = { n, p };
      bytes = 20 * p.length;
    }
    if (blockFirst !== null && blockSize + bytes > blockBytes) flushBlock();
    if (blockFirst === null) blockFirst = name;
    block[name] = entry;
    blockSize += bytes + name.length + 8;
  }
  flushBlock();

  // ── id map ──
  // ~4,000 ids per bucket, at most 512 buckets
  const idShift = Math.max(3, Math.min(12, 12 - Math.ceil(Math.log2(Math.max(1, N / 4000)))));
  const idBuckets = 1 << (12 - idShift);
  const buckets: Record<string, number>[] = Array.from({ length: idBuckets }, () => ({}));
  for (let id = 0; id < N; id++) buckets[parseInt(jobs[id].i.slice(0, 3), 16) >> idShift][jobs[id].i] = id;
  buckets.forEach((b, k) => write(`id/${k}.json`, b));

  const manifest: IndexManifest = {
    version: 2,
    build,
    base,
    updatedAt: opts.updatedAt,
    total: N,
    companies: opts.companies,
    shardSize,
    shards,
    idBuckets,
    idShift,
    dates,
    blocks,
    counts,
    df: filterDf,
    suggest: "suggest.json",
    files: { records: shards, blocks: blocks.length, parts: partNo, idmap: idBuckets, total: fileCount + 1, bytes: byteCount },
  };
  writeFileSync(join(v2, "index.json"), JSON.stringify(manifest));

  // remove older builds
  const builds = readdirSync(join(v2, "b")).filter((b) => b !== build).sort().reverse();
  for (const old of builds.slice(opts.keepBuilds ?? 0)) rmSync(join(v2, "b", old), { recursive: true, force: true });
  return { manifest, buildDir: dir };
}
