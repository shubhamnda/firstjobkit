// Run: node --test --experimental-strip-types src/lib/tools/ats-checker/analyze.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { analyzeMatch, reportToText } = (await import("./analyze")) as typeof import("./analyze");
const { SAMPLE_JOB, SAMPLE_RESUME } = (await import("./sample")) as typeof import("./sample");

const NOW = new Date(2026, 5, 1);

test("sample: sensible score and missing terms", () => {
  const r = analyzeMatch(SAMPLE_JOB, SAMPLE_RESUME, NOW);
  assert.ok(r.score >= 50 && r.score <= 90, `score ${r.score}`);
  const must = r.mustMissing.map((t) => t.label);
  assert.ok(must.includes("Power BI"), `must missing: ${must.join(", ")}`);
  assert.ok(!must.includes("SQL"));
  assert.ok(r.matched.some((t) => t.label === "SQL"));
  assert.ok(r.niceMissing.some((t) => t.label === "A/B testing"));
  assert.equal(r.title.jd, "Junior Data Analyst");
  assert.equal(r.title.match, "exact");
  assert.equal(r.years.required?.min, 1);
  assert.ok((r.years.resume ?? 0) >= 1.5);
  assert.equal(r.degree.required, "bachelor");
  assert.equal(r.degree.resume, "bachelor");
  // the company blurb and benefits are not keywords
  assert.ok(!r.terms.some((t) => /benefit|equal/.test(t.label)));
  assert.ok(reportToText(r).includes("Missing must-haves"));
  for (const t of r.terms) for (const s of t.spans) assert.ok(r.jdText.slice(s.start, s.end).length > 0);
});

test("an unrelated resume scores low", () => {
  const r = analyzeMatch(SAMPLE_JOB, "Sam Lee\nsam@example.com\nExperience\nLine cook, 2023 - Present\n- Prepared 200 meals a night\nSkills\nKnife skills, food safety");
  assert.ok(r.score < 40, `score ${r.score}`);
  assert.equal(r.band.tone, "bad");
});

test("post without headings: skills count as must-haves", () => {
  const r = analyzeMatch("Marketing Intern\nWe need someone who knows SEO, Canva and Google Analytics to help with our blog.", "Used Canva for posters.");
  assert.ok(r.notes.length > 0);
  assert.deepEqual(r.mustMissing.map((t) => t.label).sort(), ["Google Analytics", "SEO"]);
  assert.ok(r.matched.some((t) => t.label === "Canva"));
});
