// Run: node --test --experimental-strip-types src/lib/tools/job-index/collect.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { collectJobs } = (await import("./collect")) as typeof import("./collect");
const { companyKey, companyMatches, exactQuery, foldName, titleCoverage, titleSimilarity, titleWords } = (await import("./names")) as typeof import("./names");
const { EMPTY_FILTERS } = (await import("../../jobs/filter")) as typeof import("../../jobs/filter");
type CompactJob = import("../../jobs/schema").CompactJob;
type SearchResult = import("../../jobs/engine").SearchResult;

const job = (n: number): CompactJob => ({
  i: `id${n}`, t: `Job ${n}`, c: "Acme", u: `https://acme.test/jobs/${n}`, s: "greenhouse", l: "", co: [], r: [], w: "onsite", lv: "entry", ca: "software", d: "2026-12-01", v: "unknown", k: [],
});
const facets = { lv: {}, w: {}, r: {} } as SearchResult["facets"];

/**
 * A fake engine over `n` matching jobs, 100 per record file. With `budget`, one call finds at most
 * `budget` more hits than the previous call (like a keyword search stopping on its byte budget).
 */
function fakeEngine(n: number, opts: { budget?: number } = {}) {
  const log: string[] = [];
  let reach = 0;
  const calls: number[] = [];
  return {
    calls,
    fetched: () => [...log],
    async search(_q: string, _f: unknown, page = 0, size = 20): Promise<SearchResult> {
      calls.push(size);
      const want = (page + 1) * size;
      reach = opts.budget ? Math.min(n, want, reach + opts.budget) : Math.min(n, want);
      const jobs = Array.from({ length: reach }, (_, i) => job(i));
      for (let f = 0; f <= Math.floor((reach - 1) / 100); f++) if (!log.includes(`b/x/r/${f}.json`)) log.push(`b/x/r/${f}.json`);
      const exact = !opts.budget || reach === n;
      return { jobs, total: exact ? n : n + 1000, exact, facets, hasMore: reach < n || n > want, plan: opts.budget ? "stream" : "cube" };
    },
  };
}

test("reads every job when fewer than max match", async () => {
  const e = fakeEngine(130);
  const r = await collectJobs(e, "", EMPTY_FILTERS, { max: 1000, step: 100 });
  assert.equal(r.jobs.length, 130);
  assert.equal(r.total, 130);
  assert.ok(r.complete);
  assert.ok(!r.capped);
  assert.ok(!r.sizeLimited);
});

test("stops at max and says it was capped", async () => {
  const e = fakeEngine(5000);
  const progress: number[] = [];
  const r = await collectJobs(e, "", EMPTY_FILTERS, { max: 1000, step: 250, onProgress: (p) => progress.push(p.read) });
  assert.equal(r.jobs.length, 1000);
  assert.equal(r.total, 5000);
  assert.ok(r.capped);
  assert.ok(!r.complete);
  assert.deepEqual(e.calls, [250, 500, 750, 1000]);
  assert.deepEqual(progress, [250, 500, 750, 1000]);
});

test("a search that stops on its budget is called again without skipping jobs", async () => {
  const e = fakeEngine(600, { budget: 150 });
  const r = await collectJobs(e, "x ", EMPTY_FILTERS, { max: 1000, step: 400 });
  assert.equal(r.jobs.length, 600);
  assert.deepEqual(r.jobs.map((j) => j.i), Array.from({ length: 600 }, (_, i) => `id${i}`));
  assert.ok(r.complete);
  assert.ok(r.exact);
});

test("stops at the record-file budget", async () => {
  const e = fakeEngine(5000);
  const r = await collectJobs(e, "", EMPTY_FILTERS, { max: 2000, step: 250, maxRecordFiles: 5 });
  assert.ok(r.sizeLimited);
  assert.ok(!r.complete);
  assert.ok(!r.capped);
  assert.equal(r.jobs.length, 500);
});

test("stops when cancelled", async () => {
  const e = fakeEngine(5000);
  let calls = 0;
  const r = await collectJobs(e, "", EMPTY_FILTERS, { max: 2000, step: 100, cancelled: () => ++calls > 2 });
  assert.ok(r.cancelled);
  assert.equal(r.jobs.length, 200);
});

test("no match at all", async () => {
  const r = await collectJobs(fakeEngine(0), "zzz ", EMPTY_FILTERS, { max: 1000 });
  assert.equal(r.jobs.length, 0);
  assert.equal(r.total, 0);
  assert.ok(r.complete);
});

test("company names compare without case, accents, punctuation or legal form", () => {
  assert.equal(foldName("Hims & Hers"), "hims and hers");
  assert.equal(foldName("  ÅURA  "), "aura");
  assert.equal(companyKey("Kong Inc."), "kong");
  assert.equal(companyKey("Proxima Fusion GmbH"), "proxima fusion");
  assert.equal(companyKey("J.S. Held LLC"), "j s held");
  assert.equal(companyKey("DEPT®"), companyKey("dept"));
  assert.equal(companyKey("Société Générale S.A."), "societe generale");
  assert.equal(companyKey("Ferrari S.p.A."), "ferrari");
  assert.equal(companyKey("ASML Netherlands B.V."), "asml netherlands");
  assert.equal(companyKey("J.S. Held"), "j s held");
  // a name that is only a legal word keeps it
  assert.equal(companyKey("Co"), "co");
  assert.equal(companyKey(""), "");
  assert.equal(companyKey("!!!"), "");
});

test("typed company names match by word starts", () => {
  assert.ok(companyMatches("bosch", "Bosch Group"));
  assert.ok(companyMatches("red b", "Red Bull"));
  assert.ok(companyMatches("redbull", "Red Bull"));
  assert.ok(companyMatches("RED BULL", "Red Bull GmbH"));
  assert.ok(companyMatches("societe", "Société Générale"));
  // any word of the name may match; the exact company is preferred later
  assert.ok(companyMatches("kong", "Hong Kong Telecom"));
  assert.ok(!companyMatches("acme", "Globex"));
  assert.ok(!companyMatches("red bull x", "Red Bull"));
  assert.ok(!companyMatches("", "Acme"));
});

test("exact queries use the index tokens with a trailing space", () => {
  assert.equal(exactQuery("Red Bull"), "red bull ");
  assert.equal(exactQuery("Hims & Hers"), "hims hers ");
  assert.equal(exactQuery("  "), "");
  assert.equal(exactQuery("C++"), "c++ ");
  assert.equal(exactQuery("a"), "");
});

test("titles compare by role words", () => {
  assert.deepEqual(titleWords("Senior Software Engineer II (Remote)"), ["software", "engineer"]);
  assert.deepEqual(titleWords("Intern"), ["intern"]);
  assert.equal(titleSimilarity("Software Engineer", "Senior Software Engineer"), 1);
  // {software, engineer, data} vs {software, engineer, cloud}: 2 / 4
  assert.equal(titleSimilarity("Software Engineer - Data", "Software Engineer - Cloud"), 0.5);
  assert.equal(titleSimilarity("", "Engineer"), 0);
  assert.equal(titleCoverage("data analyst", "Junior Data Analyst (Hybrid)"), 1);
  assert.equal(titleCoverage("data analyst", "Data Engineer"), 0.5);
  assert.equal(titleCoverage("", "Data Engineer"), 0);
});
