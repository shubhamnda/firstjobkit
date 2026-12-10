import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { applyHike, hikePct, toRupees } from "./hike.ts";

test("hike arithmetic", () => {
  assert.equal(applyHike(600_000, 10), 660_000);
  assert.equal(hikePct(600_000, 900_000), 50);
  assert.equal(hikePct(0, 100), 0);
  assert.equal(toRupees(6), 600_000);
  assert.equal(toRupees(650_000), 650_000);
});
