// Run: node --test --experimental-strip-types src/lib/tools/job-decoder/decode.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { decodeJob, decodedToText } = (await import("./decode")) as typeof import("./decode");
const { SAMPLE_DECODER_JOB } = (await import("./sample")) as typeof import("./sample");

test("sample post decodes into a structured view", () => {
  const d = decodeJob(SAMPLE_DECODER_JOB);
  assert.equal(d.title, "Junior Digital Marketing Associate");
  assert.equal(d.level.level, "entry");
  assert.equal(d.years.headline?.min, 2);
  assert.ok(d.hiddenExperience);
  assert.ok(d.mustHaves.some((l) => l.includes("2+ years")));
  assert.ok(d.niceToHaves.some((l) => l.includes("SEO")));
  assert.equal(d.workMode.mode, "hybrid");
  assert.equal(d.sponsorship.status, "no-sponsorship");
  assert.equal(d.salaries[0]?.currency, "INR");
  assert.equal(d.salaries[0]?.min, 450000);
  assert.deepEqual(d.education.gradYears, [2024, 2025]);
  assert.equal(d.education.requirement.minimum, "bachelor");
  assert.ok(d.skills.tool.some((s) => s.name === "Canva"));
  assert.ok(d.skills.soft.some((s) => s.name === "Attention to detail"));
  const ids = d.redFlags.map((f) => f.id);
  assert.ok(ids.includes("overload"), ids.join(","));
  assert.ok(ids.includes("hidden-experience"));
  assert.ok(!ids.includes("fees"));
  assert.ok(decodedToText(d).includes("Questions to ask"));
});

test("scam-like post raises high flags", () => {
  const d = decodeJob("Data Entry Executive\nWork from home! Earn up to 50,000 per month. No interview. Pay a refundable registration fee of Rs 2000. Contact on WhatsApp +91 98765 43210. Our client is a reputed MNC.");
  const ids = d.redFlags.map((f) => f.id);
  for (const id of ["fees", "no-interview", "off-platform", "vague-company", "earnings-hype"]) assert.ok(ids.includes(id), `${id} missing: ${ids.join(",")}`);
  assert.equal(d.redFlags[0].severity, "high");
  assert.equal(d.workMode.mode, "remote");
  assert.equal(d.inferred, false);
});

test("post without headings infers requirements and asks about pay", () => {
  const d = decodeJob("Software Engineer\nWe need someone with 3+ years of experience in Java and a degree in Computer Science. Must know SQL.");
  assert.ok(d.mustHaves.length > 0);
  assert.ok(d.questions.some((q) => q.includes("pay range")));
  assert.ok(d.questions.some((q) => q.includes("visa")));
});
