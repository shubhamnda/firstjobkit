// Run: node --test --experimental-strip-types src/lib/tools/ats-checker/quick.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { quickScan } = (await import("./quick")) as typeof import("./quick");
const { SAMPLE_RESUME } = (await import("./sample")) as typeof import("./sample");

test("quick scan of the sample resume finds sections and bullets", () => {
  const r = quickScan(SAMPLE_RESUME);
  assert.ok(r.checks.find((c) => c.id === "email")?.ok);
  assert.ok(r.bullets.count >= 3, `bullets ${r.bullets.count}`);
  assert.ok(r.score >= 50 && r.score <= 100, `score ${r.score}`);
});

test("quick scan flags a thin resume", () => {
  const r = quickScan("Asha Rao\nResponsible for many things at college.");
  assert.equal(r.checks.find((c) => c.id === "email")?.ok, false);
  assert.ok(r.score < 50, `score ${r.score}`);
});
