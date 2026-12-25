import { test } from "node:test";
import assert from "node:assert/strict";
import type * as Insights from "./segment-insights";
import type { CompactJob } from "./schema";

const { listJoin, placeOf, segmentInsights } = (await import(new URL("./segment-insights.ts", import.meta.url).href)) as typeof Insights;

const job = (over: Partial<CompactJob>): CompactJob => ({
  i: "0000000000", t: "Intern", c: "Acme", u: "https://example.com", s: "greenhouse", l: "Pune, India",
  co: ["IN"], r: ["india"], w: "onsite", lv: "internship", ca: "software", d: "2026-12-10", v: "unknown", k: [],
  ...over,
} as CompactJob);

test("placeOf keeps the town and skips remote", () => {
  assert.equal(placeOf("Pune, Maharashtra, India"), "Pune");
  assert.equal(placeOf("Remote - India"), "");
  assert.equal(placeOf(""), "");
});

test("segment insights count places, companies and work modes", () => {
  const jobs = [
    job({ l: "Pune, India", c: "Acme" }),
    job({ l: "Pune, India", c: "Acme", w: "remote", sa: { min: 1, cur: "INR", per: "month" } }),
    job({ l: "Bengaluru, India", c: "Beta", w: "hybrid", y: 3, d: "2026-11-01" }),
  ];
  const x = segmentInsights(jobs, new Date("2026-12-14T00:00:00Z"));
  assert.equal(x.n, 3);
  assert.deepEqual(x.places, ["Pune"]);
  assert.deepEqual(x.companies, ["Acme"]);
  assert.equal(x.remote, 1);
  assert.equal(x.hybrid, 1);
  assert.equal(x.salary, 1);
  assert.equal(x.asksYears, 1);
  assert.equal(x.lastWeek, 2);
});

test("segment insights name the common skills, levels and visa offers", () => {
  const jobs = [
    job({ k: ["python", "sql"], lv: "entry", v: "yes" }),
    job({ k: ["python", "aws"], lv: "entry" }),
    job({ k: ["sql", "python"], lv: "senior" }),
  ];
  const x = segmentInsights(jobs, new Date("2026-12-14T00:00:00Z"));
  assert.deepEqual(x.skills, ["python", "sql"]);
  assert.deepEqual(x.levels, [["entry", 2], ["senior", 1]]);
  assert.equal(x.visa, 1);
});

test("listJoin", () => {
  assert.equal(listJoin(["a"]), "a");
  assert.equal(listJoin(["a", "b", "c"]), "a, b and c");
});
