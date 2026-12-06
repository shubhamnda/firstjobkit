/**
 * Search index builder + engine: every search must give the same jobs, order, counts and facets as the
 * reference filter (src/lib/jobs/filter.ts matchesFilters). Run: pnpm test:pipeline
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createEngine, NotFoundError } from "../src/lib/jobs/engine";
import { EMPTY_FILTERS, matchesFilters, type JobFilters } from "../src/lib/jobs/filter";
import { jobTokens, parseQuery, tokenize, type IndexManifest } from "../src/lib/jobs/index-format";
import { EARLY_LEVELS, type CompactJob } from "../src/lib/jobs/schema";
import { buildIndex } from "./lib/index-builder";
import { compareJobs } from "./lib/finalize";
import { synthesize } from "./dev/synth";

const UPDATED = "2026-12-06T04:17:00.000Z";
const TODAY = UPDATED.slice(0, 10);

// a small but varied data set: synthetic jobs from a handful of hand-written templates
const TEMPLATES: CompactJob[] = [
  { i: "", t: "Software Engineering Intern", c: "Acme", u: "", s: "greenhouse", l: "Berlin, Germany", co: ["DE"], r: ["europe"], w: "onsite", lv: "internship", ca: "software", d: "", v: "yes", k: ["python", "go"], gy: [2027] },
  { i: "", t: "Junior Data Analyst", c: "Globex", u: "", s: "lever", l: "Bengaluru, India", co: ["IN"], r: ["india"], w: "hybrid", lv: "entry", ca: "data", d: "", v: "unknown", k: ["sql", "python"], y: 3 },
  { i: "", t: "Product Designer", c: "Initech", u: "", s: "ashby", l: "Remote", co: [], r: ["remote_global"], w: "remote", lv: "mid", ca: "design", d: "", v: "no", k: ["figma"], sa: { min: 90000, max: 120000, cur: "USD", per: "year" } },
  { i: "", t: "Graduate Mechanical Engineer 2026", c: "Umbrella", u: "", s: "workable", l: "London, UK", co: ["GB"], r: ["uk_ireland"], w: "onsite", lv: "new_grad", ca: "hardware", d: "", v: "unknown", k: ["cad"], gy: [2026] },
  { i: "", t: "Account Executive", c: "Hooli", u: "", s: "smartrecruiters", l: "New York, NY · Toronto, ON", co: ["US", "CA"], r: ["north_america"], w: "hybrid", lv: "mid", ca: "sales", d: "", v: "unknown", k: ["salesforce"] },
  { i: "", t: "Machine Learning Engineer", c: "Vandelay", u: "", s: "greenhouse", l: "Singapore", co: ["SG"], r: ["asia_pacific"], w: "onsite", lv: "senior", ca: "ai_ml", d: "", v: "yes", k: ["pytorch", "python", "c++"] },
  { i: "", t: "Werkstudent Marketing (m/w/d)", c: "Stark", u: "", s: "recruitee", l: "München, Deutschland", co: ["DE"], r: ["europe"], w: "hybrid", lv: "internship", ca: "marketing", d: "", v: "unknown", k: [] },
];

function dataset(n: number): CompactJob[] {
  return synthesize(TEMPLATES, n).sort(compareJobs);
}

function engineFor(dir: string) {
  return createEngine(async (path) => {
    try {
      return JSON.parse(readFileSync(join(dir, "v2", path), "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new NotFoundError(path);
      throw e;
    }
  });
}

const f = (p: Partial<JobFilters>): JobFilters => ({ ...EMPTY_FILTERS, ...p });
const CASES: JobFilters[] = [
  f({}),
  f({ lv: ["internship"] }),
  f({ lv: [...EARLY_LEVELS], r: ["europe"] }),
  f({ lv: ["mid", "senior"], w: ["remote", "hybrid"], ca: ["design", "sales"] }),
  f({ r: ["north_america", "europe"], salary: true }),
  f({ visa: true, days: 7 }),
  f({ noExp: true }),
  f({ gy: 2027 }),
  f({ gy: 2026, lv: [...EARLY_LEVELS] }),
  f({ q: "engineer" }),
  f({ q: "engin" }),
  f({ q: "python sql" }),
  f({ q: "data analy", r: ["india"] }),
  f({ q: "c++" }),
  f({ q: "germany", lv: ["internship"] }),
  f({ q: "munchen" }),
  f({ co: "DE" }),
  f({ co: "US", w: ["hybrid"] }),
  f({ co: "CA", q: "account" }),
  f({ q: "nosuchword" }),
  f({ q: "python", noExp: true, gy: 2027, days: 14 }),
];

test("tokenizer and query parsing", () => {
  assert.deepEqual(tokenize("Senior C++ / C# Engineer (m/w/d) in São Paulo"), ["senior", "c++", "c#", "engineer", "sao", "paulo"]);
  assert.deepEqual(parseQuery("data eng"), { words: ["data"], prefix: "eng" });
  assert.deepEqual(parseQuery("data engineer "), { words: ["data", "engineer"], prefix: null });
  assert.deepEqual(parseQuery("  "), { words: [], prefix: null });
});

test("engine matches the reference filter (results, order, totals, facets)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "fjk-index-"));
  try {
    const jobs = dataset(3000);
    // tiny files so lists are split into parts and terms into many blocks
    const { manifest } = buildIndex(jobs, dir, { updatedAt: UPDATED, companies: 10, shardSize: 100, bigTermBytes: 2000, partBytes: 4000, blockBytes: 3000 });
    assert.equal(manifest.total, jobs.length);
    assert.ok(manifest.files.parts > 10 && manifest.files.blocks > 10, JSON.stringify(manifest.files));
    const toks = jobs.map(jobTokens);
    for (const c of CASES) {
      const e = engineFor(dir);
      const ref = jobs.filter((j, k) => matchesFilters(j, c, TODAY, toks[k]));
      const r = await e.search(c.q, c, 0, 40);
      const label = JSON.stringify(c);
      assert.deepEqual(r.jobs.map((j) => j.i), ref.slice(0, 40).map((j) => j.i), label);
      if (r.exact) assert.equal(r.total, ref.length, label);
      else assert.ok(Math.abs(r.total - ref.length) <= Math.max(5, ref.length * 0.35), `${label} estimate ${r.total} vs ${ref.length}`);
      for (const [dim, key] of [["lv", "lv"], ["w", "w"]] as const) {
        const counts: Record<string, number> = {};
        jobs.forEach((j, k) => {
          if (matchesFilters(j, { ...c, [dim]: [] }, TODAY, toks[k])) counts[j[key]] = (counts[j[key]] ?? 0) + 1;
        });
        for (const [v, n] of Object.entries(r.facets[dim])) if (r.exact) assert.equal(n, counts[v] ?? 0, `${label} facet ${dim}=${v}`);
      }
      const rc: Record<string, number> = {};
      jobs.forEach((j, k) => {
        if (matchesFilters(j, { ...c, r: [] }, TODAY, toks[k])) for (const x of j.r) rc[x] = (rc[x] ?? 0) + 1;
      });
      if (r.exact) for (const [v, n] of Object.entries(r.facets.r)) assert.equal(n, rc[v] ?? 0, `${label} facet r=${v}`);
      assert.equal(r.hasMore, ref.length > 40 || !r.exact, label);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("paging, lookups by id, new-since counts and stale builds", async () => {
  const dir = mkdtempSync(join(tmpdir(), "fjk-index-"));
  try {
    const jobs = dataset(1500);
    buildIndex(jobs, dir, { updatedAt: UPDATED, companies: 10, shardSize: 64 });
    const e = engineFor(dir);
    const all = await e.search("", EMPTY_FILTERS, 0, 1500);
    assert.deepEqual(all.jobs.map((j) => j.i), jobs.map((j) => j.i));
    const p2 = await e.search("", EMPTY_FILTERS, 2, 20);
    assert.deepEqual(p2.jobs.map((j) => j.i), jobs.slice(40, 60).map((j) => j.i));

    const ids = [jobs[1400].i, "ffffffffff", jobs[3].i, jobs[777].i];
    assert.deepEqual((await e.getJobsByIds(ids)).map((j) => j.i), [jobs[1400].i, jobs[3].i, jobs[777].i]);

    const since = jobs[300].d;
    for (const c of [f({}), f({ lv: ["internship"] }), f({ q: "python", w: ["onsite"] }), f({ noExp: true, ca: ["data"] })]) {
      const want = jobs.filter((j) => j.d > since && matchesFilters(j, c, TODAY)).length;
      assert.equal(await e.countNew(c, since), want, JSON.stringify(c));
    }

    // a new build replaces the old one: the engine notices the missing files and reloads the manifest
    const before = (JSON.parse(readFileSync(join(dir, "v2", "index.json"), "utf8")) as IndexManifest).build;
    buildIndex(jobs.slice(0, 1000), dir, { updatedAt: "2026-12-07T04:17:00.000Z", companies: 10, shardSize: 64 });
    // (cube.json was never fetched from the old build, so this search hits the missing file)
    const r = await e.search("", f({ lv: ["internship"] }), 0, 5);
    assert.equal(r.total, jobs.slice(0, 1000).filter((j) => j.lv === "internship").length);
    assert.notEqual((await e.manifest()).build, before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
