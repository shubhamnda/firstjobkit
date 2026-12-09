// Run: node --test --experimental-strip-types src/lib/tools/company-hiring/aggregate.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const A = (await import("./aggregate")) as typeof import("./aggregate");
const { lookupCompany } = (await import("./lookup")) as typeof import("./lookup");
const { companyKey } = (await import("../job-index/names")) as typeof import("../job-index/names");
const { createEngine, NotFoundError } = (await import("../../jobs/engine")) as typeof import("../../jobs/engine");
type CompactJob = import("../../jobs/schema").CompactJob;

let seq = 0;
const job = (extra: Partial<CompactJob> = {}): CompactJob => ({
  i: `j${++seq}`, t: "Analyst", c: "Acme", u: `https://acme.test/${seq}`, s: "greenhouse", l: "Berlin, Germany", co: ["DE"], r: ["europe"], w: "onsite", lv: "entry", ca: "data", d: "2026-12-01", v: "unknown", k: [], ...extra,
});

test("company choices group spellings and put the exact match first", () => {
  const jobs = [
    job({ c: "Kong Inc." }), job({ c: "Kong" }), job({ c: "Kong" }),
    job({ c: "Hong Kong Telecom" }), job({ c: "Hong Kong Telecom" }), job({ c: "Hong Kong Telecom" }), job({ c: "Hong Kong Telecom" }),
    job({ c: "Globex" }),
  ];
  const c = A.companyChoices(jobs, "kong");
  assert.deepEqual(c.map((x) => [x.key, x.name, x.jobs, x.exact]), [
    ["kong", "Kong", 3, true],
    ["hong kong telecom", "Hong Kong Telecom", 4, false],
  ]);
  const r = A.resolveCompany(c);
  assert.equal(r.kind, "one");
  if (r.kind === "one") {
    assert.equal(r.company.name, "Kong");
    assert.equal(r.others.length, 1);
  }
  assert.equal(A.jobsOf(jobs, "kong").length, 3);
});

test("several matches without an exact one ask which company", () => {
  const jobs = [job({ c: "Bosch Group" }), job({ c: "Bosch Group" }), job({ c: "Robert Bosch Krankenhaus GmbH" })];
  const r = A.resolveCompany(A.companyChoices(jobs, "Bosch"));
  assert.equal(r.kind, "choose");
  if (r.kind === "choose") assert.deepEqual(r.choices.map((x) => x.name), ["Bosch Group", "Robert Bosch Krankenhaus GmbH"]);
  // one match that is not exact is used
  const one = A.resolveCompany(A.companyChoices([job({ c: "Bosch Group" })], "bosch"));
  assert.equal(one.kind, "one");
  assert.equal(A.resolveCompany(A.companyChoices(jobs, "Siemens")).kind, "none");
  assert.equal(A.resolveCompany(A.companyChoices(jobs, "   ")).kind, "none");
});

test("case and accents do not matter", () => {
  const jobs = [job({ c: "Société Générale" }), job({ c: "SOCIETE GENERALE S.A." })];
  const c = A.companyChoices(jobs, "societe generale");
  assert.equal(c.length, 1);
  assert.equal(c[0].jobs, 2);
  assert.ok(c[0].exact);
});

test("summary counts by hand", () => {
  const jobs = [
    job({ lv: "internship", w: "remote", co: [], l: "Remote", ca: "software", d: "2026-12-06" }),
    job({ lv: "internship", w: "hybrid", co: ["IN"], l: "Bengaluru, Karnataka, India", ca: "data", d: "2026-12-01", sa: { min: 30000, cur: "INR", per: "month" } }),
    job({ lv: "entry", w: "onsite", co: ["IN"], l: "bengaluru, karnataka, india", ca: "data", d: "2026-11-20", v: "yes" }),
    job({ lv: "senior", w: "onsite", co: ["US", "CA"], l: "New York · Toronto", ca: "sales", d: "2026-10-01" }),
    job({ lv: "lead", w: "onsite", co: [], l: "", ca: "sales", d: "2026-11-29" }),
  ];
  const s = A.summarizeCompany("Acme", jobs, "2026-12-06");
  assert.equal(s.total, 5);
  assert.deepEqual(s.byLevel.map((b) => [b.key, b.n]), [["internship", 2], ["entry", 1], ["senior", 1], ["lead", 1]]);
  assert.deepEqual(s.byMode.map((b) => [b.key, b.n]), [["onsite", 3], ["hybrid", 1], ["remote", 1]]);
  assert.deepEqual(s.byCategory.map((b) => [b.key, b.n]), [["data", 2], ["sales", 2], ["software", 1]]);
  assert.deepEqual(s.byCountry.map((b) => [b.key, b.n]), [["IN", 2], ["CA", 1], ["none", 1], ["remote", 1], ["US", 1]]);
  assert.equal(s.byCountry.find((b) => b.key === "IN")?.label, "India");
  // the two Bengaluru spellings are one place, labelled by the first spelling seen most
  assert.equal(s.byLocation[0].n, 2);
  assert.equal(s.byLocation[0].label, "Bengaluru, Karnataka, India");
  assert.ok(s.byLocation.some((b) => b.label === "New York"));
  assert.ok(s.byLocation.some((b) => b.label === "Location not stated"));
  assert.equal(s.earlyCareer, 3);
  assert.equal(s.withSalary, 1);
  assert.equal(s.visaYes, 1);
  assert.equal(s.newest, "2026-12-06");
  assert.equal(s.oldest, "2026-10-01");
  // 6 Dec (0 days), 1 Dec (5), 29 Nov (7) are within 7 days; 20 Nov (16) within 30; 1 Oct (66) is older
  assert.equal(s.last7, 3);
  assert.equal(s.last30, 4);
  assert.deepEqual(s.newestRoles.map((j) => j.d), ["2026-12-06", "2026-12-01", "2026-11-29", "2026-11-20", "2026-10-01"]);
});

test("summary of no jobs", () => {
  const s = A.summarizeCompany("Acme", [], "2026-12-06");
  assert.equal(s.total, 0);
  assert.equal(s.newest, "");
  assert.deepEqual(s.byLevel, []);
  assert.deepEqual(s.newestRoles, []);
});

test("newest roles are capped and places are limited", () => {
  const jobs = Array.from({ length: 50 }, (_, i) => job({ l: `City ${i % 12}`, d: `2026-11-${String((i % 28) + 1).padStart(2, "0")}` }));
  const s = A.summarizeCompany("Acme", jobs, "2026-12-06", { topPlaces: 5, newestCount: 20 });
  assert.equal(s.newestRoles.length, 20);
  assert.equal(s.newestRoles[0].d, "2026-11-28");
  assert.equal(s.byLocation.length, 5);
});

test("first place of a multi-place location", () => {
  assert.equal(A.firstPlace("London, United Kingdom · London, England, United Kingdom"), "London, United Kingdom");
  assert.equal(A.firstPlace(""), "");
});

test("roles CSV", () => {
  const csv = A.rolesToCsv([job({ t: 'Analyst, "Data"', l: "Pune, India", d: "2026-12-01", u: "https://acme.test/x" })]);
  const [head, row] = csv.trim().split("\n");
  assert.equal(head, "Title,Company,Location,Level,Work mode,Field,Posted or updated,Link");
  assert.equal(row, '"Analyst, ""Data""",Acme,"Pune, India",Entry level,On-site,Data and analytics,2026-12-01,https://acme.test/x');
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

test("real index: a company's jobs match a full scan of the records", { skip: !hasData && "no public/data/v2" }, async () => {
  const engine = diskEngine();
  const m = await engine.manifest();
  const all: CompactJob[] = readdirSync(new URL(`${m.base}r/`, DATA)).flatMap((f) => read(`${m.base}r/${f}`) as CompactJob[]);
  // the companies with the most jobs in this crawl, plus the example company
  const counts = new Map<string, number>();
  for (const j of all) counts.set(companyKey(j.c), (counts.get(companyKey(j.c)) ?? 0) + 1);
  const names = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => all.find((j) => companyKey(j.c) === k)!.c);
  for (const name of [...names, A.EXAMPLE_COMPANY]) {
    const key = companyKey(name);
    const expected = all.filter((j) => companyKey(j.c) === key);
    if (!expected.length) continue; // the example company is not in every crawl
    const r = await lookupCompany(engine, name);
    assert.equal(r.resolution.kind, "one", name);
    if (r.resolution.kind !== "one") continue;
    assert.equal(r.resolution.company.key, key);
    assert.ok(r.read.complete, `${name}: read every match`);
    assert.deepEqual(new Set(r.jobs.map((j) => j.i)), new Set(expected.map((j) => j.i)), name);

    const s = A.summarizeCompany(r.resolution.company.name, r.jobs, m.updatedAt.slice(0, 10));
    assert.equal(s.total, expected.length);
    assert.equal(s.byLevel.reduce((n, b) => n + b.n, 0), s.total);
    assert.equal(s.byMode.reduce((n, b) => n + b.n, 0), s.total);
    assert.equal(s.byCategory.reduce((n, b) => n + b.n, 0), s.total);
    assert.equal(s.newest, expected.map((j) => j.d).sort().at(-1));
    assert.ok(s.last7 <= s.last30 && s.last30 <= s.total);
    assert.ok(s.newestRoles.length === Math.min(20, s.total));
  }
});

test("real index: unknown company and partial names", { skip: !hasData && "no public/data/v2" }, async () => {
  const engine = diskEngine();
  const none = await lookupCompany(engine, "Zzqx Nonexistent Holdings");
  assert.equal(none.resolution.kind, "none");
  assert.deepEqual(none.jobs, []);
  const empty = await lookupCompany(engine, "");
  assert.equal(empty.resolution.kind, "none");
});

test("real index: a capped read says so", { skip: !hasData && "no public/data/v2" }, async () => {
  const engine = diskEngine();
  // "engineer" matches far more than 50 jobs
  const r = await lookupCompany(engine, "engineer", { max: 50 });
  assert.ok(!r.read.complete);
  assert.ok(r.read.capped || r.read.sizeLimited);
});
