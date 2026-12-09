// Run: node --test --experimental-strip-types src/lib/tools/skills-in-demand/count.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const S = (await import("./count")) as typeof import("./count");
const { collectJobs } = (await import("../job-index/collect")) as typeof import("../job-index/collect");
const { createEngine, NotFoundError } = (await import("../../jobs/engine")) as typeof import("../../jobs/engine");
const { matchesFilters } = (await import("../../jobs/filter")) as typeof import("../../jobs/filter");
const { EARLY_LEVELS } = (await import("../../jobs/schema")) as typeof import("../../jobs/schema");
type CompactJob = import("../../jobs/schema").CompactJob;

const job = (k: string[], extra: Partial<CompactJob> = {}): CompactJob => ({
  i: Math.random().toString(16).slice(2, 12), t: "Analyst", c: "Acme", u: "https://acme.test/1", s: "greenhouse", l: "", co: [], r: [], w: "onsite", lv: "entry", ca: "data", d: "2026-12-01", v: "unknown", k, ...extra,
});

test("counts each skill once per post and ranks by posts", () => {
  const r = S.countSkills([job(["sql", "python"]), job(["sql", "SQL", "excel"]), job(["python", "sql"]), job([])]);
  assert.equal(r.sample, 4);
  assert.equal(r.withSkills, 3);
  assert.equal(r.distinct, 3);
  assert.deepEqual(r.skills.map((s) => [s.skill, s.jobs]), [["sql", 3], ["python", 2], ["excel", 1]]);
  // shares of all 4 sampled posts, including the one with no tags
  assert.equal(r.skills[0].share, 0.75);
  assert.equal(r.skills[1].share, 0.5);
  assert.equal(r.skills[2].share, 0.25);
  assert.equal(r.skills[0].label, "SQL");
});

test("ties are ordered by name", () => {
  const r = S.countSkills([job(["tableau", "excel"]), job(["excel", "tableau"])]);
  assert.deepEqual(r.skills.map((s) => s.label), ["Excel", "Tableau"]);
});

test("no jobs, no skills", () => {
  const r = S.countSkills([]);
  assert.equal(r.sample, 0);
  assert.equal(r.withSkills, 0);
  assert.deepEqual(r.skills, []);
});

test("shares format as whole percents", () => {
  assert.equal(S.formatShare(0.4449), "44%");
  assert.equal(S.formatShare(0.445), "45%");
  assert.equal(S.formatShare(1), "100%");
  assert.equal(S.formatShare(0.004), "<1%");
  assert.equal(S.formatShare(0), "0%");
  assert.equal(S.formatShare(Number.NaN), "0%");
});

test("skill labels", () => {
  assert.equal(S.skillLabel("power bi"), "Power BI");
  assert.equal(S.skillLabel("c++"), "C++");
  assert.equal(S.skillLabel("ci/cd"), "CI/CD");
  assert.equal(S.skillLabel("project management"), "Project management");
  assert.equal(S.skillLabel("  Python "), "Python");
  assert.equal(S.skillLabel(""), "");
});

test("input becomes the job search filters", () => {
  const f = S.inputFilters({ category: "data", level: "early", region: "india", keyword: " react " });
  assert.deepEqual(f.ca, ["data"]);
  assert.deepEqual(f.lv, EARLY_LEVELS);
  assert.deepEqual(f.r, ["india"]);
  assert.equal(f.q, "react");
  assert.deepEqual(S.inputFilters({ category: "", level: "any", region: "", keyword: "" }).lv, []);
  assert.deepEqual(S.inputFilters({ ...S.DEFAULT_INPUT, level: "senior" }).lv, ["senior"]);
  assert.equal(S.inputQuery({ ...S.DEFAULT_INPUT, keyword: "react" }), "react ");
  assert.equal(S.inputQuery(S.DEFAULT_INPUT), "");
});

test("skill links open the job search with the same filters", () => {
  assert.equal(S.skillSearchHref("python", { category: "data", level: "early", region: "", keyword: "" }), "/jobs/?q=python&lv=internship%2Capprenticeship%2Cnew_grad%2Centry&ca=data");
  assert.equal(S.skillSearchHref("c++", { category: "software", level: "any", region: "europe", keyword: "" }), "/jobs/?q=c%2B%2B&r=europe&ca=software");
  // the keyword is kept, and not repeated when it is the skill
  assert.equal(S.skillSearchHref("typescript", { ...S.DEFAULT_INPUT, keyword: "react" }), "/jobs/?q=react+typescript&ca=software");
  assert.equal(S.skillSearchHref("react", { ...S.DEFAULT_INPUT, keyword: "React" }), "/jobs/?q=react&ca=software");
});

test("CSV export quotes what needs quoting", () => {
  const r = S.countSkills([job(["a/b testing", "excel"]), job(["excel"])]);
  const csv = S.skillsToCsv(r);
  assert.equal(csv, "Rank,Skill,Posts listing it,Share of sampled posts\n1,Excel,2,100%\n2,A/B testing,1,50%\n");
  assert.equal(S.skillsToCsv(r, 1).split("\n").length, 3);
  const odd = S.countSkills([job(['say "hi", ok'])]);
  assert.ok(S.skillsToCsv(odd).includes('"Say ""hi"", ok"'));
});

test("very many tags stay fast and exact", () => {
  const jobs = Array.from({ length: 5000 }, (_, i) => job([`s${i % 50}`, `t${i % 7}`, "common"]));
  const r = S.countSkills(jobs);
  assert.equal(r.skills[0].skill, "common");
  assert.equal(r.skills[0].jobs, 5000);
  assert.equal(r.distinct, 58);
  assert.equal(r.skills.find((s) => s.skill === "t0")?.jobs, 715); // ceil(5000 / 7)
});

// ── real index data (public/data, the latest local crawl) ─────────────────────

const DATA = new URL("../../../../public/data/v2/", import.meta.url);
const hasData = existsSync(new URL("index.json", DATA));
const diskEngine = () =>
  createEngine(async (path) => {
    try {
      return JSON.parse(readFileSync(new URL(path, DATA), "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new NotFoundError(path);
      throw e;
    }
  });

test("real index: counts skills over the newest matching jobs", { skip: !hasData && "no public/data/v2" }, async () => {
  const engine = diskEngine();
  const m = await engine.manifest();
  const today = m.updatedAt.slice(0, 10);
  for (const input of [S.EXAMPLE_INPUT, { ...S.DEFAULT_INPUT, keyword: "python" }, { category: "software" as const, level: "any" as const, region: "europe" as const, keyword: "" }]) {
    const f = S.inputFilters(input);
    const read = await collectJobs(engine, S.inputQuery(input), f, { max: S.SAMPLE_MAX, maxRecordFiles: 30 });
    assert.ok(read.jobs.length > 0, JSON.stringify(input));
    assert.ok(read.jobs.length <= S.SAMPLE_MAX);
    // every sampled job matches the filters, newest first, no duplicates
    for (const j of read.jobs) assert.ok(matchesFilters(j, { ...f, q: S.inputQuery(input) }, today), `${j.t} does not match ${JSON.stringify(input)}`);
    for (let k = 1; k < read.jobs.length; k++) assert.ok(read.jobs[k - 1].d >= read.jobs[k].d);
    assert.equal(new Set(read.jobs.map((j) => j.i)).size, read.jobs.length);

    const r = S.countSkills(read.jobs);
    assert.equal(r.sample, read.jobs.length);
    // recount the top skill by hand
    const top = r.skills[0];
    assert.equal(top.jobs, read.jobs.filter((j) => j.k.includes(top.skill)).length);
    assert.ok(r.skills.every((s, i) => i === 0 || r.skills[i - 1].jobs >= s.jobs));
    if (input.keyword === "python") assert.equal(top.skill, "python");
  }
});

test("real index: a filter with few matches reads them all", { skip: !hasData && "no public/data/v2" }, async () => {
  const engine = diskEngine();
  const input = { category: "design" as const, level: "internship" as const, region: "india" as const, keyword: "" };
  const read = await collectJobs(engine, "", S.inputFilters(input), { max: S.SAMPLE_MAX });
  assert.ok(read.complete);
  assert.equal(read.total, read.jobs.length);
  assert.ok(!read.capped);
});
