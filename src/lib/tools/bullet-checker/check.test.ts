// Run: node --test --experimental-strip-types src/lib/tools/bullet-checker/check.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { checkBullet, checkBullets, splitBullets, rewriteTemplate } = (await import("./check")) as typeof import("./check");
const { verbInfo, pastOf, pickerVerbs } = (await import("./verbs")) as typeof import("./verbs");
const { SAMPLE_BULLETS } = (await import("./sample")) as typeof import("./sample");

const status = (r: ReturnType<typeof checkBullet>, id: string) => r.checks.find((c) => c.id === id)?.status;

test("verbs: forms and lookups", () => {
  assert.equal(pastOf("lead"), "led");
  assert.equal(pastOf("plan"), "planned");
  assert.equal(pastOf("analyse"), "analysed");
  assert.equal(pastOf("simplify"), "simplified");
  assert.equal(verbInfo("Managing")?.past, "managed");
  assert.equal(verbInfo("built")?.form, "past");
  assert.ok(pickerVerbs("lead").includes("Led"));
});

test("a strong bullet scores high", () => {
  const r = checkBullet("Built a Python script that cleaned survey data, cutting processing time from 3 days to 4 hours");
  assert.ok(r.score >= 90, `score ${r.score}`);
  assert.equal(status(r, "verb"), "ok");
  assert.equal(status(r, "number"), "ok");
  assert.equal(status(r, "result"), "ok");
});

test("a weak bullet gets specific fixes and a template without invented numbers", () => {
  const r = checkBullet("Responsible for managing the social media accounts for the student union");
  assert.equal(status(r, "verb"), "bad");
  assert.equal(status(r, "number"), "bad");
  assert.equal(status(r, "weak"), "warn");
  assert.ok(r.score < 50, `score ${r.score}`);
  assert.ok(r.template?.startsWith("Managed the social media accounts"), r.template ?? "");
  assert.ok(r.template?.includes("[how many"));
  assert.ok(!/\d/.test(r.template ?? ""));
  assert.equal(checkBullet("Built a Python script that cleaned survey data, cutting processing time from 3 days to 4 hours").template, null);
});

test("first person, buzzwords and tense", () => {
  assert.equal(status(checkBullet("I worked on the team website using React"), "person"), "bad");
  assert.equal(status(checkBullet("Results-driven team player who is passionate about data"), "buzz"), "warn");
  const present = checkBullet("Manage a team of 4 volunteers to run weekly food drives for 200 families", "present");
  assert.equal(status(present, "verb"), "ok");
  const past = checkBullet("Manage a team of 4 volunteers to run weekly food drives for 200 families", "past");
  assert.equal(status(past, "verb"), "warn");
});

test("lists: splitting and full-stop consistency", () => {
  assert.equal(splitBullets(SAMPLE_BULLETS).length, 6);
  const rs = checkBullets("Led a team of 5 to ship an app used by 300 students\nBuilt a budget tracker in Excel for 12 clubs.\nWrote 20 blog posts that grew traffic by 30%", "past");
  assert.ok(rs[1].checks.some((c) => c.id === "period"));
  assert.ok(!rs[0].checks.some((c) => c.id === "period"));
  assert.equal(rewriteTemplate("helped organise events", "past", false, false).startsWith("Organised events"), true);
});
