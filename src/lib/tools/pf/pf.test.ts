import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { monthlySplit, projectPf } from "./pf.ts";

test("split on full basic, with pension", () => {
  const s = monthlySplit(40_000);
  assert.equal(s.employee, 4_800);
  assert.equal(s.eps, 2_083);
  assert.equal(s.employerPf, 2_717);
  assert.equal(s.toAccount, 7_517);
});

test("split capped at 25,000 and without pension", () => {
  const c = monthlySplit(40_000, { capped: true });
  assert.equal(c.employee, 3_000);
  assert.equal(c.employerPf, 917);
  const n = monthlySplit(20_000, { eps: false });
  assert.equal(n.employerPf, 2_400);
  assert.equal(n.toAccount, 4_800);
});

test("small basic: pension is 8.33%", () => {
  assert.equal(monthlySplit(10_000).eps, 833);
  assert.equal(monthlySplit(20_000).eps, 1_666);
});

test("projection: one year, no interest, no raise", () => {
  const p = projectPf({ basic: 20_000, age: 22, retireAge: 23, balance: 0, raisePct: 0, ratePct: 0, eps: false });
  assert.equal(p.years.length, 1);
  assert.equal(p.balance, 4_800 * 12);
});

test("projection: interest on the running balance", () => {
  const p = projectPf({ basic: 0, age: 30, retireAge: 31, balance: 100_000, raisePct: 0, ratePct: 12 });
  assert.ok(Math.abs(p.balance - 112_000) < 0.01);
  const q = projectPf({ basic: 20_000, age: 22, retireAge: 58, balance: 0, raisePct: 5, ratePct: 8.25 });
  assert.equal(q.years.length, 36);
  assert.ok(q.balance > q.contributed);
});
