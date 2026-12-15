import { test } from "node:test";
import assert from "node:assert/strict";
import type { CompactJob } from "../src/lib/jobs/schema";
import { UNNAMED, companyName, oracleSite, stripLabel } from "./lib/company";
import { finalizeJobs } from "./lib/finalize";

const ora = (code: string, site = "CX_1", id = "1") => `https://${code}.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/${site}/job/${id}`;

test("Oracle server codes become the employer's name", () => {
  assert.equal(companyName("Eeho", ora("eeho", "CX_45001")), "Oracle");
  assert.equal(companyName("Kotak Additional", ora("hcbt", "CX_1001")), "Kotak Mahindra Bank");
  assert.equal(companyName("JPMC Candidate Experience page", ora("jpmc")), "JPMorgan Chase");
  assert.equal(companyName("Edyo", ora("edyo", "CX")), "Pike");
  assert.equal(companyName("Burfords Candidate Experience site", ora("edyo", "CX_1")), "Burford's Construction");
});

test("a code nobody has named yet is never shown as a company", () => {
  assert.equal(companyName("Zzzz", ora("zzzz")), UNNAMED);
  assert.equal(companyName("Fa Zzzz Saasfaprod1", ora("fa-zzzz-saasfaprod1")), UNNAMED);
  assert.equal(companyName("zzzz.fa.us2.oraclecloud.com", ora("zzzz")), UNNAMED);
  assert.equal(companyName("Acme", ora("zzzz")), "Acme");
});

test("career page labels are removed", () => {
  const cases: [string, string][] = [
    ["Clean Harbors External", "Clean Harbors"],
    ["Pearson Candidate Experience Site", "Pearson"],
    ["Cheniere Candidate Experience External Site", "Cheniere"],
    ["Molina Talent Acquisition", "Molina"],
    ["Crawford Job Listings - Global", "Crawford"],
    ["Chartwell Career Site French", "Chartwell"],
    ["Toshiba Global Commerce Solutions - External", "Toshiba Global Commerce Solutions"],
    ["Careers at KKR", "KKR"],
    ["Atmos Energy Corporation (External Career Site)", "Atmos Energy Corporation"],
    ["Indie Campers | LinkedIn", "Indie Campers"],
    ["PCC External Site Minimal Template", "PCC"],
  ];
  for (const [raw, want] of cases) assert.equal(companyName(raw, "https://example.com/1"), want, raw);
});

test("real names are left alone", () => {
  for (const x of [
    "Careers In Travel", "Join Parachute", "Love Recruitment", "Faraday Future", "Recorded Future", "LinkedIn", "Career Team", "Job&Talent",
    "Mission Support & Test Services, LLC (MSTS)", "Center for Employment Opportunities", "Electrolux Professional", "Constructor", "toString",
    "The Kroger Co.", "ARCO Design/Build", "Korn Ferry Client Opportunities", "San Francisco Campus for Jewish Living", "Talent Acquisition", "Student",
  ])
    assert.equal(companyName(x, "https://example.com/1"), x);
});

test("a label with nothing else in it is not a name", () => {
  for (const x of ["Internal Job Board", "Career Page"]) assert.equal(stripLabel(x), "", x);
});

test("the same Oracle job on two career sites is listed once, under the right name", () => {
  const job = (i: string, c: string, u: string, t = "Elite Banker"): CompactJob =>
    ({ i, t, c, u, s: "oracle", l: "Kolkata, India", co: ["IN"], r: ["india"], w: "onsite", lv: "entry", ca: "finance", d: "2026-12-10", v: "unknown", k: [] }) as unknown as CompactJob;
  const fin = finalizeJobs([job("1", "Hcbt", ora("hcbt", "CX", "77")), job("2", "Kotak Additional", ora("hcbt", "CX_1001", "77")), job("3", "Hcbt", ora("hcbt", "CX", "78"), "Branch Manager")]);
  assert.equal(fin.jobs.length, 2);
  assert.deepEqual([...new Set(fin.jobs.map((j) => j.c))], ["Kotak Mahindra Bank"]);
  assert.equal(oracleSite("https://example.com/job/1"), null);
});
