import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { convertPay, convertStipend, lpaToMonthly, monthlyToLpa, DEFAULT_PATTERN } from "./convert.ts";

const near = (a: number, b: number, label: string) => assert.ok(Math.abs(a - b) < 0.001, `${label}: expected ${b}, got ${a}`);

test("hourly to everything, 40 h x 52 weeks", () => {
  const r = convertPay(25, "hour", DEFAULT_PATTERN);
  near(r.year, 52_000, "year");
  near(r.month, 52_000 / 12, "month");
  near(r.week, 1_000, "week");
  near(r.biweek, 2_000, "bi-weekly");
  near(r.semimonth, 52_000 / 24, "semi-monthly");
  near(r.day, 200, "day");
});

test("yearly to hourly with unpaid weeks", () => {
  const r = convertPay(48_000, "year", { hoursPerWeek: 37.5, daysPerWeek: 5, weeksPerYear: 48 });
  near(r.hour, 48_000 / (37.5 * 48), "hour");
  near(r.week, 1_000, "week");
});

test("stipend and LPA", () => {
  const s = convertStipend(30_000, 6, 40);
  near(s.total, 180_000, "total");
  near(s.weeks, 26, "weeks");
  near(s.perHour, 180_000 / (26 * 40), "hour");
  near(lpaToMonthly(12), 100_000, "12 LPA");
  near(monthlyToLpa(50_000), 6, "50k a month");
});
