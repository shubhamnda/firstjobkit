/**
 * All-levels classification, normalisation, dedupe and crawl partitioning. Run: pnpm test:pipeline
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyLevel } from "./lib/classify";
import { finalizeJobs } from "./lib/finalize";
import { companyKey, normalize, worthDetail } from "./lib/normalize";
import { boardKey, partOf } from "./lib/parts";
import type { RawJob } from "./lib/types";
import type { CompactJob } from "../src/lib/jobs/schema";

const NOW = new Date("2026-12-05T00:00:00Z");
const lv = (title: string, text = "", hints = {}) => classifyLevel(title, text, hints, NOW).level;

test("experienced levels from title cues", () => {
  for (const t of ["Senior Software Engineer", "Sr. Data Scientist", "Software Engineer III", "Senior Product Manager", "Solutions Architect", "Expert SAP Consultant"])
    assert.equal(lv(t), "senior", t);
  for (const t of [
    "Staff Engineer, Infrastructure",
    "Lead Product Designer",
    "Principal Architect",
    "Engineering Manager",
    "Director of Sales",
    "Head of Marketing",
    "VP, Finance",
    "Chief of Staff",
    "Associate Director, Clinical Operations",
    "Store Manager",
    "Team Leader Customer Service",
    "Abteilungsleiter Vertrieb (m/w/d)",
  ])
    assert.equal(lv(t), "lead", t);
  for (const t of ["Software Engineer", "Software Engineer II", "SDE-2, Payments", "Data Analyst 2", "Product Manager", "Account Manager", "Mid-Level Backend Engineer", "University Recruiter", "Investment Banking Associate"])
    assert.equal(lv(t), "mid", t);
  assert.equal(lv("Lead Generation Specialist"), "mid");
  assert.equal(lv("Software Engineer", "", { level: "senior" }), "senior");
});

test("early-career rules are unchanged and win", () => {
  assert.equal(lv("Junior Frontend Developer"), "entry");
  assert.equal(lv("Software Engineering Intern, Summer 2027"), "internship");
  assert.equal(lv("Senior Intern Coordinator"), "senior");
  // an early-career title asking 5+ years is still dropped
  assert.equal(lv("Junior Developer", "Requires 5+ years of experience in Java."), null);
  // years are only an early-career signal
  const s = classifyLevel("Senior Engineer", "You have 8+ years of experience.", {}, NOW);
  assert.equal(s.level, "senior");
  assert.equal(s.early, false);
});

const raw = (over: Partial<RawJob>): RawJob => ({
  source: "greenhouse",
  companySlug: "acme",
  company: "Acme",
  id: "1",
  title: "Senior Data Engineer",
  url: "https://example.com/1",
  locations: ["Berlin, Germany"],
  countryHints: [],
  department: "Engineering",
  text: "You have 6+ years of experience. Graduating class of 2027 welcome.",
  dates: ["2026-12-01T00:00:00Z"],
  hints: {},
  ...over,
});

test("normalize keeps every level, y and gy only for early-career", () => {
  const n = normalize(raw({}), NOW);
  assert.ok("job" in n);
  assert.equal(n.job.lv, "senior");
  assert.equal(n.job.y, undefined);
  assert.equal(n.job.gy, undefined);
  const e = normalize(raw({ title: "Junior Data Engineer", text: "2+ years of experience. Class of 2027." }), NOW);
  assert.ok("job" in e);
  assert.equal(e.job.lv, "entry");
  assert.equal(e.job.y, 2);
  assert.deepEqual(e.job.gy, [2027]);
  assert.deepEqual(normalize(raw({}), NOW, "early"), { drop: "not-entry-level" });
  // detail requests are still only spent on early-career-looking postings
  assert.equal(worthDetail("Senior Data Engineer", {}, ["2026-12-01"], NOW), false);
  assert.equal(worthDetail("Data Engineering Intern", {}, ["2026-12-01"], NOW), true);
});

const job = (over: Partial<CompactJob>): CompactJob => ({
  i: "aaaaaaaaaa", t: "Data Engineer", c: "Acme", u: "https://x", s: "greenhouse", l: "Berlin, Germany", co: ["DE"], r: ["europe"],
  w: "onsite", lv: "mid", ca: "data", d: "2026-12-01", v: "unknown", k: [], ...over,
});

test("cross-source dedupe keeps the newest, then the company's own ATS", () => {
  assert.equal(companyKey("Acme, Inc."), companyKey("ACME GmbH"));
  const feeds = new Set(["remotive"]);
  const f = finalizeJobs(
    [
      job({ i: "1111111111", s: "remotive", c: "Acme Inc.", d: "2026-12-02" }),
      job({ i: "2222222222", s: "greenhouse", d: "2026-12-02" }),
      job({ i: "3333333333", s: "lever", d: "2026-12-01" }),
      job({ i: "4444444444", t: "Data Analyst", d: "2026-11-30" }),
    ],
    feeds,
  );
  assert.deepEqual(f.jobs.map((j) => j.i), ["2222222222", "4444444444"]);
  assert.equal(f.duplicates, 2);
});

test("partitioning is stable and covers every board once", () => {
  const boards = Array.from({ length: 2000 }, (_, k) => boardKey({ ats: "greenhouse", slug: `co${k}` }));
  const counts = [0, 0, 0, 0];
  for (const b of boards) counts[partOf(b, 4)]++;
  assert.equal(counts.reduce((a, b) => a + b, 0), 2000);
  for (const c of counts) assert.ok(c > 400 && c < 600, String(counts));
  assert.equal(partOf("greenhouse:Stripe", 8), partOf("greenhouse:stripe", 8));
});
