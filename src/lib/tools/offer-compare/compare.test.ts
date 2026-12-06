import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { newOffer, valueOffer, bestIndex } from "./compare.ts";

const near = (a: number, b: number, label: string) => assert.ok(Math.abs(a - b) < 0.001, `${label}: expected ${b}, got ${a}`);

test("values an offer with bonus, equity weight, benefits and one-time pay", () => {
  const o = { ...newOffer("a", "A", "USD"), base: 100_000, bonusTargetPct: 10, bonusPayoutPct: 80, equityAnnual: 20_000, health: 5_000, learning: 1_000, signOn: 10_000, relocation: 5_000 };
  const v = valueOffer(o, { currency: "USD", equityWeightPct: 50 });
  near(v.bonus, 8_000, "bonus 10% x 80%");
  near(v.equity, 10_000, "equity at 50%");
  near(v.steadyState, 124_000, "steady");
  near(v.firstYear, 139_000, "first year");
  near(v.perHour, 124_000 / 2_080, "per hour");
  near(v.nonCashShare, 16_000 / 124_000, "non-cash");
});

test("converts currency and adjusts for cost of living and commute", () => {
  const o = { ...newOffer("b", "B", "EUR"), fxRate: 1.1, base: 50_000, colIndex: 125, commuteMinutes: 60, officeDays: 5 };
  const v = valueOffer(o, { currency: "USD", equityWeightPct: 100 });
  near(v.base, 55_000, "fx");
  near(v.adjusted, 44_000, "100/125");
  near(v.commuteHoursPerWeek, 5, "commute hours");
  near(v.perHourWithCommute, 55_000 / (45 * 52), "per hour with commute");
  assert.equal(bestIndex([1, 3, 2]), 1);
  assert.equal(bestIndex([0, 0]), -1);
});
