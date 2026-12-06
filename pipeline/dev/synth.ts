/**
 * Synthetic job generator for testing the search index at scale (no network).
 *
 *   pnpm tsx pipeline/dev/synth.ts --n 3000000 [--templates public/data] [--out pipeline/.cache/synth] [--seed 1]
 *
 * Real postings (a v1 or v2 public/data directory) are used as templates for titles, locations, skills,
 * salaries and categories; companies, levels, dates, URLs and extra title words are generated so the
 * vocabulary, URL entropy and level mix look like a crawl of every level. Writes the full output
 * (index, site files, feeds) with the same code as the crawler and prints the index statistics.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import type { CompactJob, Level, JobsMeta } from "../../src/lib/jobs/schema";
import { isEarly } from "../../src/lib/jobs/index-format";
import { finalizeJobs } from "../lib/finalize";
import { writeOutput } from "../lib/output";

const argv = process.argv.slice(2);
const arg = (name: string, d: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const N = Number(arg("n", "100000"));
const templatesDir = resolve(arg("templates", "public/data"));
const outDir = resolve(arg("out", "pipeline/.cache/synth"));
let seed = Number(arg("seed", "1"));
const today = arg("today", "2026-12-06");

/** mulberry32 */
function rnd(): number {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];

/** Read template jobs from a v1 (meta.shards) or v2 (index records) data directory. */
export function readTemplates(dir: string): CompactJob[] {
  const meta = existsSync(join(dir, "meta.json")) ? (JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as JobsMeta) : null;
  if (meta?.shards?.length) return meta.shards.flatMap((s) => JSON.parse(readFileSync(join(dir, s), "utf8")) as CompactJob[]);
  const idx = JSON.parse(readFileSync(join(dir, "v2", "index.json"), "utf8")) as { base: string; shards: number };
  const out: CompactJob[] = [];
  for (let s = 0; s < idx.shards; s++) out.push(...(JSON.parse(readFileSync(join(dir, "v2", idx.base, "r", `${s}.json`), "utf8")) as CompactJob[]));
  return out;
}

const SYL = ["ka", "lo", "ri", "zen", "tra", "vo", "mi", "nex", "qua", "dor", "fi", "sol", "ver", "ta", "plex", "ion", "gra", "bel", "cor", "dy", "xo", "lum", "sa", "tek", "ny", "ar", "os", "via", "pha", "ro"];
const word = (k = 2 + Math.floor(rnd() * 2)) => Array.from({ length: k }, () => pick(SYL)).join("");
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const LEVEL_MIX: [Level, number][] = [
  ["internship", 0.04], ["apprenticeship", 0.01], ["new_grad", 0.03], ["entry", 0.12], ["mid", 0.42], ["senior", 0.27], ["lead", 0.11],
];
function level(): Level {
  let x = rnd();
  for (const [l, p] of LEVEL_MIX) if ((x -= p) < 0) return l;
  return "mid";
}
const EARLY_WORDS = /\b(intern(ship)?|junior|jr\.?|graduate|new grad|entry[- ]level|trainee|apprentice(ship)?|working student|werkstudent(in)?|praktikum|stage|co-?op|summer|2026|2027)\b/gi;
const LEAD_PREFIX = ["Lead ", "Staff ", "Principal ", "Head of ", "Director, ", "Manager, ", "VP, "];

export function synthesize(templates: CompactJob[], n: number): CompactJob[] {
  const companies = Array.from({ length: Math.max(50, Math.floor(n / 10)) }, (_, k) => {
    const base = pick(templates).c.split(/\s+/)[0];
    const name = rnd() < 0.7 ? `${cap(word())} ${base}` : `${base} ${cap(word())}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "") + k;
    const s = pick(["greenhouse", "greenhouse", "lever", "ashby", "smartrecruiters", "workable", "recruitee", "workday"] as const);
    return { name, slug, s };
  });
  const t0 = Date.parse(`${today}T00:00:00Z`);
  const out: CompactJob[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const tpl = pick(templates);
    const co = companies[Math.floor(companies.length * rnd() ** 2)];
    const lv = level();
    let t = tpl.t;
    if (!isEarly(lv)) {
      t = t.replace(EARLY_WORDS, "").replace(/\s*[-–,(|:]\s*$/g, "").replace(/\(\s*\)/g, "").replace(/\s+/g, " ").trim() || "Software Engineer";
      if (lv === "senior") t = `Senior ${t}`;
      if (lv === "lead") t = `${pick(LEAD_PREFIX)}${t}`;
    }
    if (rnd() < 0.25) t = `${t} - ${cap(word())}`;
    const id = Math.floor(rnd() * 1e9);
    const u =
      co.s === "lever"
        ? `https://jobs.lever.co/${co.slug}/${createHash("md5").update(String(id)).digest("hex").replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5")}`
        : co.s === "ashby"
          ? `https://jobs.ashbyhq.com/${co.slug}/${createHash("md5").update(String(id)).digest("hex").slice(0, 24)}`
          : `https://job-boards.greenhouse.io/${co.slug}/jobs/${id}`;
    const d = new Date(t0 - Math.floor(60 * rnd() ** 1.6) * 86_400_000).toISOString().slice(0, 10);
    const j: CompactJob = {
      i: createHash("sha1").update(`synth:${i}`).digest("hex").slice(0, 10),
      t: t.slice(0, 200),
      c: co.name,
      u,
      s: co.s,
      l: tpl.l,
      co: tpl.co,
      r: tpl.r,
      w: tpl.w,
      lv,
      ca: tpl.ca,
      d,
      v: tpl.v,
      k: tpl.k,
    };
    if (isEarly(lv) && tpl.y) j.y = tpl.y;
    if (tpl.sa) j.sa = tpl.sa;
    if (isEarly(lv) && tpl.gy) j.gy = tpl.gy;
    out[i] = j;
  }
  return out;
}

function dirStats(dir: string) {
  let files = 0;
  let bytes = 0;
  let largest = { path: "", bytes: 0 };
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else {
        files++;
        bytes += st.size;
        if (st.size > largest.bytes) largest = { path: p, bytes: st.size };
      }
    }
  };
  walk(dir);
  return { files, bytes, largest };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const t0 = Date.now();
  const templates = readTemplates(templatesDir);
  console.log(`templates: ${templates.length} jobs from ${templatesDir}`);
  const jobs = synthesize(templates, N);
  console.log(`generated ${jobs.length} jobs in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  const t1 = Date.now();
  const fin = finalizeJobs(jobs);
  jobs.length = 0;
  console.log(`finalized ${fin.jobs.length} jobs (${fin.duplicates} duplicates, ${fin.capped} capped) in ${((Date.now() - t1) / 1000).toFixed(1)}s`);
  const t2 = Date.now();
  const { index } = writeOutput(outDir, fin.jobs, fin.companies, "https://firstjobkit.site", { updatedAt: `${today}T04:17:00.000Z` });
  const secs = (Date.now() - t2) / 1000;
  const st = dirStats(join(outDir, "v2"));
  console.log(`wrote index in ${secs.toFixed(1)}s · heap ${(process.memoryUsage().heapUsed / 1e9).toFixed(2)} GB, rss ${(process.memoryUsage().rss / 1e9).toFixed(2)} GB`);
  console.log(
    `v2: ${st.files} files (${index.files.records} records, ${index.files.blocks} term blocks, ${index.files.parts} parts, ${index.files.idmap} id map, + cube, site, manifest) · ${(st.bytes / 1e6).toFixed(0)} MB · largest ${st.largest.path.replace(outDir + "/", "")} ${(st.largest.bytes / 1e6).toFixed(2)} MB · shard size ${index.shardSize}`,
  );
}
