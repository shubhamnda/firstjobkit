import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcGratuity, countedYears, GRATUITY_LIMIT } from "./gratuity.ts";

test("covered employer: 15/26 and a part year over six months counts", () => {
  const r = calcGratuity({ monthlyWages: 26_000, years: 6, months: 7, covered: true });
  assert.equal(r.countedYears, 7);
  assert.equal(r.payable, 105_000);
  assert.equal(countedYears(6, 6, true), 6);
});

test("not yet five years: nothing due", () => {
  const r = calcGratuity({ monthlyWages: 50_000, years: 4, months: 11, covered: true });
  assert.equal(r.eligible, false);
  assert.equal(r.payable, 0);
  assert.ok(r.formula > 0);
});

test("fixed-term: due after one year", () => {
  const r = calcGratuity({ monthlyWages: 26_000, years: 1, months: 0, covered: true, fixedTerm: true });
  assert.equal(r.eligible, true);
  assert.equal(r.payable, 15_000);
});

test("not covered: 15/30 on completed years only", () => {
  const r = calcGratuity({ monthlyWages: 30_000, years: 10, months: 9, covered: false });
  assert.equal(r.countedYears, 10);
  assert.equal(r.payable, 150_000);
});

test("capped at the limit", () => {
  const r = calcGratuity({ monthlyWages: 500_000, years: 30, months: 0, covered: true });
  assert.equal(r.payable, GRATUITY_LIMIT);
  assert.equal(r.taxable, 0);
});
