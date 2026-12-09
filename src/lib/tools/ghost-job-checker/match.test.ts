// Run: node --test --experimental-strip-types src/lib/tools/ghost-job-checker/match.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const M = (await import("./match")) as typeof import("./match");
const { findJob } = (await import("./lookup")) as typeof import("./lookup");
const { createEngine, NotFoundError } = (await import("../../jobs/engine")) as typeof import("../../jobs/engine");
type CompactJob = import("../../jobs/schema").CompactJob;

let seq = 0;
const job = (extra: Partial<CompactJob> = {}): CompactJob => ({
  i: `j${++seq}`, t: "Analyst", c: "Acme", u: `https://acme.test/jobs/${seq}`, s: "greenhouse", l: "", co: [], r: [], w: "onsite", lv: "entry", ca: "data", d: "2026-12-01", v: "unknown", k: [], ...extra,
});

test("age in days and bands at their edges", () => {
  assert.equal(M.ageInDays("2026-12-09", "2026-12-09"), 0);
  assert.equal(M.ageInDays("2026-11-25", "2026-12-09"), 14);
  assert.equal(M.ageInDays("2026-11-24", "2026-12-09"), 15);
  assert.equal(M.ageInDays("2026-10-25", "2026-12-09"), 45);
  assert.equal(M.ageInDays("2026-10-24", "2026-12-09"), 46);
  assert.equal(M.ageInDays("2025-12-09", "2026-12-09"), 365);
  // a date after today counts as today
  assert.equal(M.ageInDays("2026-12-10", "2026-12-09"), 0);
  assert.equal(M.ageInDays("not a date", "2026-12-09"), 0);
  assert.equal(M.ageBand(0), "fresh");
  assert.equal(M.ageBand(14), "fresh");
  assert.equal(M.ageBand(15), "aging");
  assert.equal(M.ageBand(45), "aging");
  assert.equal(M.ageBand(46), "stale");
  assert.equal(M.ageBand(400), "stale");
});

test("searches to try, most precise first, without repeats", () => {
  assert.deepEqual(M.lookupQueries({ url: "https://jobs.smartrecruiters.com/RedBull/744000165337229-student-marketeer-munich", company: "", title: "" }), [
    "student marketeer munich red bull ",
    "student marketeer munich ",
    "red bull ",
  ]);
  assert.deepEqual(M.lookupQueries({ url: "https://job-boards.greenhouse.io/grahamcapital/jobs/1", company: "Graham Capital", title: "Summer Intern" }), [
    "grahamcapital ",
    "summer intern graham capital ",
    "graham capital ",
    "graha",
  ]);
  assert.deepEqual(M.lookupQueries({ url: "", company: "Acme", title: "Data Analyst" }), ["data analyst acme ", "acme "]);
  assert.deepEqual(M.lookupQueries({ url: "", company: "", title: "" }), []);
});

test("matches by link", () => {
  const a = job({ u: "https://boards.greenhouse.io/acme/jobs/123" });
  const b = job({ u: "https://boards.greenhouse.io/acme/jobs/124" });
  assert.deepEqual(M.matchByUrl([a, b, a], "https://job-boards.greenhouse.io/acme/jobs/123?utm_source=x"), [a]);
  assert.deepEqual(M.matchByUrl([a, b], "https://acme.com/careers"), []);
});

test("matches by company and title", () => {
  const jobs = [
    job({ c: "Acme Inc.", t: "Junior Data Analyst", d: "2026-11-01" }),
    job({ c: "Acme", t: "Data Analyst", d: "2026-12-01" }),
    job({ c: "Acme", t: "Data Engineer" }),
    job({ c: "Globex", t: "Data Analyst" }),
  ];
  const m = M.matchByTitle(jobs, "acme", "data analyst");
  // both titles hold every role word; the closer title first
  assert.deepEqual(m.map((x) => x.job.t), ["Data Analyst", "Junior Data Analyst"]);
  assert.equal(m[0].coverage, 1);
  assert.deepEqual(M.matchByTitle(jobs, "acme", ""), []);
  assert.deepEqual(M.matchByTitle(jobs, "", "data analyst"), []);
  assert.deepEqual(M.matchByTitle(jobs, "initech", "data analyst"), []);
});

test("same and similar roles at the company", () => {
  const me = job({ c: "Acme", t: "Software Engineer, Backend" });
  const jobs = [
    me,
    job({ c: "Acme", t: "Software Engineer, Backend", l: "Pune" }),
    job({ c: "ACME Inc", t: "software engineer,  backend" }),
    job({ c: "Acme", t: "Senior Software Engineer - Backend" }),
    job({ c: "Acme", t: "Software Engineer, Frontend" }),
    job({ c: "Globex", t: "Software Engineer, Backend" }),
  ];
  const r = M.similarRoles(me, jobs);
  assert.equal(r.same.length, 2);
  // "Senior Software Engineer - Backend" has the same role words; "Frontend" shares 2 of 4 (0.5 < 0.6)
  assert.deepEqual(r.similar.map((j) => j.t), ["Senior Software Engineer - Backend"]);
  assert.deepEqual(M.similarRoles(me, []), { same: [], similar: [] });
});

test("example job: the oldest with a posting id", () => {
  const a = job({ u: "https://acme.com/careers", d: "2026-10-01" });
  const b = job({ u: "https://boards.greenhouse.io/acme/jobs/1", d: "2026-11-01" });
  const c = job({ u: "https://boards.greenhouse.io/acme/jobs/2", d: "2026-11-20" });
  assert.equal(M.pickExample([c, a, b]), b);
  assert.equal(M.pickExample([a]), a);
  assert.equal(M.pickExample([]), null);
});

// ── real index data (public/data, the latest local crawl) ─────────────────────

const DATA = new URL("../../../../public/data/v2/", import.meta.url);
const hasData = existsSync(new URL("index.json", DATA));
const read = (path: string) => JSON.parse(readFileSync(new URL(path, DATA), "utf8"));
const diskEngine = () =>
  createEngine(async (path) => {
    try {
      return read(path);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new NotFoundError(path);
      throw e;
    }
  });

test("real index: jobs are found from their own links", { skip: !hasData && "no public/data/v2" }, async () => {
  const engine = diskEngine();
  const m = await engine.manifest();
  const all: CompactJob[] = readdirSync(new URL(`${m.base}r/`, DATA)).flatMap((f) => read(`${m.base}r/${f}`) as CompactJob[]);
  // links whose board or slug names the company or title (SmartRecruiters, Himalayas)
  const sample = [...all.filter((j) => j.s === "smartrecruiters").slice(0, 4), ...all.filter((j) => j.s === "himalayas").slice(0, 2)];
  assert.ok(sample.length > 0);
  for (const j of sample) {
    const r = await findJob(engine, { url: j.u, company: "", title: "" });
    assert.equal(r.how, "url", j.u);
    assert.ok(r.found.some((f) => f.job.i === j.i), j.u);
  }
  // a link with no words in it is found once the company is typed
  const wk = all.find((j) => j.s === "workable");
  if (wk) {
    const alone = await findJob(engine, { url: wk.u, company: "", title: "" });
    assert.equal(alone.how, "none");
    const helped = await findJob(engine, { url: wk.u, company: wk.c, title: "" });
    assert.ok(helped.found.some((f) => f.job.i === wk.i), wk.u);
  }
});

test("real index: company and title, with similar roles counted", { skip: !hasData && "no public/data/v2" }, async () => {
  const engine = diskEngine();
  const m = await engine.manifest();
  const all: CompactJob[] = readdirSync(new URL(`${m.base}r/`, DATA)).flatMap((f) => read(`${m.base}r/${f}`) as CompactJob[]);
  const target = all.find((j) => j.c === "Bosch Group") ?? all[0];
  const r = await findJob(engine, { url: "", company: target.c, title: target.t });
  assert.equal(r.how, "title");
  const f = r.found.find((x) => x.job.i === target.i);
  assert.ok(f, "the job itself is among the matches");
  const companyJobs = all.filter((j) => j.c === target.c);
  assert.equal(f.companyRoles, companyJobs.length);
  assert.equal(f.same.length, companyJobs.filter((j) => j.i !== target.i && j.t.toLowerCase().replace(/\s+/g, " ").trim() === target.t.toLowerCase().replace(/\s+/g, " ").trim()).length);

  const none = await findJob(engine, { url: "https://example.invalid/jobs/zzzz-not-listed", company: "Zzqx Nonexistent", title: "Analyst" });
  assert.equal(none.how, "none");
  assert.deepEqual(none.found, []);
  const bad = await findJob(engine, { url: "not a link at all", company: "", title: "" });
  assert.ok(bad.badUrl);
});
