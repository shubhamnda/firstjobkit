// Run: node --test --experimental-strip-types --no-warnings src/lib/tools/resignation-letter/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { addMonths, computeNotice, countWorkingDays, daysInMonth, isLeapYear, noticeLabel, EMPTY_NOTICE } = (await import(
  "./notice"
)) as typeof import("./notice");

type Input = typeof EMPTY_NOTICE;
const run = (patch: Partial<Input>) => {
  const r = computeNotice({ ...EMPTY_NOTICE, ...patch });
  if (!r.ok) throw new Error(r.error);
  return r;
};

/* All weekdays below were checked against a calendar: 1 Jan 2027 is a Friday, 9 Dec 2026 a
   Wednesday, 1 Feb 2027 a Monday, 26 Mar 2027 a Friday, 3 Apr 2027 a Saturday. */

test("leap years and month lengths", () => {
  assert.ok(isLeapYear(2028));
  assert.ok(!isLeapYear(2027));
  assert.ok(!isLeapYear(2100));
  assert.ok(isLeapYear(2000));
  assert.equal(daysInMonth(2027, 2), 28);
  assert.equal(daysInMonth(2028, 2), 29);
  assert.equal(daysInMonth(2027, 4), 30);
  assert.equal(daysInMonth(2027, 12), 31);
});

test("addMonths goes date to date and clamps to the month end", () => {
  const cases: [string, number, string][] = [
    ["2027-03-15", 1, "2027-04-15"],
    ["2027-03-15", 3, "2027-06-15"],
    ["2027-01-31", 1, "2027-02-28"], // no 31 Feb, not a leap year
    ["2028-01-31", 1, "2028-02-29"], // leap year
    ["2028-01-30", 1, "2028-02-29"],
    ["2027-01-29", 1, "2027-02-28"],
    ["2027-02-28", 1, "2027-03-31"], // last day of February to last day of March
    ["2028-02-28", 1, "2028-03-28"], // not the last day in a leap year
    ["2028-02-29", 1, "2028-03-31"],
    ["2027-04-30", 1, "2027-05-31"],
    ["2027-03-31", 1, "2027-04-30"],
    ["2026-11-30", 3, "2027-02-28"],
    ["2026-12-31", 2, "2027-02-28"],
    ["2027-08-31", 6, "2028-02-29"],
    ["2026-12-15", 1, "2027-01-15"], // across the year
    ["2026-10-10", 12, "2027-10-10"],
    ["2026-10-10", 24, "2028-10-10"],
    ["2027-05-20", 0, "2027-05-20"],
  ];
  for (const [from, n, want] of cases) assert.equal(addMonths(from, n).date, want, `${from} + ${n} months`);
  assert.equal(addMonths("2027-01-31", 1).monthEnd, true);
  assert.equal(addMonths("2027-01-31", 2).monthEnd, false); // 31 March exists
  assert.equal(addMonths("2027-03-15", 1).monthEnd, false);
});

test("countWorkingDays counts Monday to Friday, both ends included", () => {
  assert.equal(countWorkingDays("2027-02-01", "2027-02-28"), 20);
  assert.equal(countWorkingDays("2026-12-09", "2026-12-09"), 1); // a Wednesday
  assert.equal(countWorkingDays("2026-12-12", "2026-12-13"), 0); // a weekend
  assert.equal(countWorkingDays("2026-12-10", "2026-12-09"), 0);
  assert.equal(countWorkingDays("2027-01-01", "2027-12-31"), 261);
});

test("notice in calendar days", () => {
  const r = run({ resignDate: "2027-03-01", amount: 30, unit: "days" });
  assert.equal(r.start, "2027-03-02");
  assert.equal(r.end, "2027-03-31");
  assert.equal(r.lastWorkingDay, "2027-03-31");
  assert.equal(r.calendarDays, 30);
  assert.equal(run({ resignDate: "2026-12-09", amount: 90 }).end, "2027-03-09");
  assert.equal(run({ resignDate: "2026-12-09", amount: 90, includeResignDay: true }).end, "2027-03-08");
  assert.equal(run({ resignDate: "2027-03-01", amount: 30, includeResignDay: true }).end, "2027-03-30");
});

test("notice in days across February in leap and common years", () => {
  assert.equal(run({ resignDate: "2028-02-01", amount: 30 }).end, "2028-03-02");
  assert.equal(run({ resignDate: "2027-02-01", amount: 30 }).end, "2027-03-03");
  assert.equal(run({ resignDate: "2028-02-28", amount: 1 }).end, "2028-02-29");
  assert.equal(run({ resignDate: "2027-02-28", amount: 1 }).end, "2027-03-01");
});

test("notice in weeks", () => {
  const r = run({ resignDate: "2026-12-11", amount: 2, unit: "weeks" });
  assert.equal(r.end, "2026-12-25");
  assert.equal(r.calendarDays, 14);
  assert.equal(r.workingDays, 10);
  assert.equal(run({ resignDate: "2026-12-11", amount: 4, unit: "weeks", includeResignDay: true }).end, "2027-01-07");
});

test("notice in months, with the month-end rule", () => {
  const jan = run({ resignDate: "2027-01-31", amount: 1, unit: "months" });
  assert.equal(jan.start, "2027-02-01");
  assert.equal(jan.end, "2027-02-28");
  assert.equal(jan.calendarDays, 28);
  assert.equal(jan.workingDays, 20);
  assert.equal(jan.monthEnd, true);
  assert.ok(jan.notes.some((n) => n.includes("last day of the month")));
  assert.equal(run({ resignDate: "2028-01-31", amount: 1, unit: "months" }).end, "2028-02-29");
  assert.equal(run({ resignDate: "2027-03-15", amount: 3, unit: "months" }).end, "2027-06-15");
  assert.equal(run({ resignDate: "2027-03-15", amount: 3, unit: "months" }).monthEnd, false);
  assert.equal(run({ resignDate: "2026-11-30", amount: 3, unit: "months" }).end, "2027-02-28");
  assert.equal(run({ resignDate: "2027-04-30", amount: 1, unit: "months" }).end, "2027-05-31");
});

test("counting the resignation day as day one", () => {
  // 1 March to 31 March is one month when 1 March counts
  assert.equal(run({ resignDate: "2027-03-01", amount: 1, unit: "months", includeResignDay: true }).end, "2027-03-31");
  assert.equal(run({ resignDate: "2027-03-01", amount: 1, unit: "months", includeResignDay: true }).start, "2027-03-01");
  assert.equal(run({ resignDate: "2027-02-01", amount: 1, unit: "months", includeResignDay: true }).end, "2027-02-28");
  assert.equal(run({ resignDate: "2028-02-01", amount: 1, unit: "months", includeResignDay: true }).end, "2028-02-29");
  assert.equal(run({ resignDate: "2027-03-15", amount: 1, unit: "months", includeResignDay: true }).end, "2027-04-14");
  assert.equal(run({ resignDate: "2027-03-01", amount: 3, unit: "months", includeResignDay: true }).end, "2027-05-31");
});

test("notice in working days skips weekends", () => {
  // Wed 9 Dec 2026 + 10 working days: 10, 11, 14, 15, 16, 17, 18, 21, 22, 23
  const r = run({ resignDate: "2026-12-09", amount: 10, dayCount: "working" });
  assert.equal(r.end, "2026-12-23");
  assert.equal(r.workingDays, 10);
  assert.equal(r.calendarDays, 14);
  assert.ok(r.notes.some((n) => n.includes("public holidays")));
  assert.equal(run({ resignDate: "2026-12-11", amount: 5, dayCount: "working" }).end, "2026-12-18"); // from a Friday
  assert.equal(run({ resignDate: "2026-12-12", amount: 5, dayCount: "working" }).end, "2026-12-18"); // from a Saturday
  assert.equal(run({ resignDate: "2026-12-09", amount: 1, dayCount: "working", includeResignDay: true }).end, "2026-12-09");
});

test("leave set off against notice", () => {
  const r = run({ resignDate: "2027-03-01", amount: 30, leaveDays: 5 });
  assert.equal(r.end, "2027-03-31");
  assert.equal(r.lastWorkingDay, "2027-03-26");
  assert.equal(r.leaveApplied, 5);
  // working days: 30 working days from Mon 1 Mar 2027 end on Mon 12 Apr; 5 working days back is Mon 5 Apr
  const w = run({ resignDate: "2027-03-01", amount: 30, dayCount: "working", leaveDays: 5 });
  assert.equal(w.end, "2027-04-12");
  assert.equal(w.lastWorkingDay, "2027-04-05");
});

test("buyout shortens notice and estimates the cost as pay / 30 x days", () => {
  const r = run({ resignDate: "2027-03-01", amount: 60, buyoutDays: 15, monthlyPay: 60000 });
  assert.equal(r.end, "2027-04-30");
  assert.equal(r.lastWorkingDay, "2027-04-15");
  assert.equal(r.buyoutApplied, 15);
  assert.equal(r.buyoutCost, 30000);
  assert.equal(run({ resignDate: "2027-03-01", amount: 30, buyoutDays: 7, monthlyPay: 50000 }).buyoutCost, 11666.67);
  assert.equal(run({ resignDate: "2027-03-01", amount: 30, buyoutDays: 7, monthlyPay: 0 }).buyoutCost, null);
  assert.equal(run({ resignDate: "2027-03-01", amount: 30, buyoutDays: 0, monthlyPay: 50000 }).buyoutCost, null);
  // leave first, then buyout
  const both = run({ resignDate: "2027-03-01", amount: 30, leaveDays: 10, buyoutDays: 10, monthlyPay: 45000 });
  assert.equal(both.lastWorkingDay, "2027-03-11");
  assert.equal(both.buyoutCost, 15000);
});

test("leave and buyout larger than the notice are capped at the resignation date", () => {
  const r = run({ resignDate: "2027-03-01", amount: 30, leaveDays: 20, buyoutDays: 20, monthlyPay: 30000 });
  assert.equal(r.leaveApplied, 20);
  assert.equal(r.buyoutApplied, 10);
  assert.equal(r.lastWorkingDay, "2027-03-01");
  assert.equal(r.coveredAll, true);
  assert.equal(r.buyoutCost, 10000);
  assert.ok(r.notes.some((n) => n.includes("only the days needed")));
  const w = run({ resignDate: "2026-12-12", amount: 5, dayCount: "working", buyoutDays: 9 });
  assert.equal(w.buyoutApplied, 5);
  assert.equal(w.lastWorkingDay, "2026-12-12");
});

test("a last day on a weekend is flagged in calendar mode, and avoided in working mode", () => {
  const r = run({ resignDate: "2027-03-04", amount: 30 });
  assert.equal(r.lastWorkingDay, "2027-04-03");
  assert.ok(r.notes.some((n) => n.includes("Saturday") && n.includes("2 April 2027")));
  const m = run({ resignDate: "2027-03-03", amount: 1, unit: "months", dayCount: "working" });
  assert.equal(m.end, "2027-04-03");
  assert.equal(m.lastWorkingDay, "2027-04-02");
  const ml = run({ resignDate: "2027-03-03", amount: 1, unit: "months", dayCount: "working", leaveDays: 1 });
  assert.equal(ml.lastWorkingDay, "2027-04-01");
});

test("zero notice ends on the resignation date", () => {
  const r = run({ resignDate: "2027-03-01", amount: 0 });
  assert.equal(r.end, "2027-03-01");
  assert.equal(r.lastWorkingDay, "2027-03-01");
  assert.equal(r.calendarDays, 0);
  const inc = run({ resignDate: "2027-03-01", amount: 0, includeResignDay: true, unit: "months" });
  assert.equal(inc.end, "2027-03-01");
});

test("bad input gives a clear error", () => {
  const bad = (patch: Partial<Input>) => {
    const r = computeNotice({ ...EMPTY_NOTICE, resignDate: "2027-03-01", ...patch });
    assert.equal(r.ok, false, JSON.stringify(patch));
  };
  bad({ resignDate: "" });
  bad({ resignDate: "2027-02-30" });
  bad({ resignDate: "1 March 2027" });
  bad({ amount: -1 });
  bad({ amount: Number.NaN });
  bad({ amount: Number.POSITIVE_INFINITY });
  bad({ amount: 25, unit: "months" });
  bad({ amount: 731, unit: "days" });
  bad({ leaveDays: -2 });
  bad({ buyoutDays: Number.NaN });
  // fractions are rounded down
  assert.equal(run({ resignDate: "2027-03-01", amount: 30.9 }).end, "2027-03-31");
  assert.equal(run({ resignDate: "2027-03-01", amount: 24, unit: "months" }).end, "2029-03-01");
});

test("notice labels", () => {
  assert.equal(noticeLabel(1, "months"), "1 month");
  assert.equal(noticeLabel(3, "months"), "3 months");
  assert.equal(noticeLabel(1, "weeks"), "1 week");
  assert.equal(noticeLabel(30, "days"), "30 days");
  assert.equal(noticeLabel(30, "days", "working"), "30 working days");
  assert.equal(noticeLabel(Number.NaN, "days"), "0 days");
});
