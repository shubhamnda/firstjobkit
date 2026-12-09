// Run: node --test --experimental-strip-types src/lib/tools/ghost-job-checker/text.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const T = (await import("./text")) as typeof import("./text");
const { EXAMPLE_POST } = (await import("./sample")) as typeof import("./sample");

const TODAY = "2026-12-09";
const found = (text: string) => T.checkText(text, TODAY).signs.map((c) => c.id);
const has = (text: string, id: string) => found(text).includes(id);

/** A specific, ordinary post: none of the signs should fire. */
const SPECIFIC = `Data Analyst, Payments (Hybrid, Bengaluru)

You will join the Payments Analytics team and report to Meera Iyer, Analytics Manager. The team of 6 owns
the dashboards finance uses to close each month.

What you will do
- Build and maintain the daily settlement report in SQL and Looker
- Reconcile card and UPI payouts against the ledger and explain gaps over 0.5%
- Automate the monthly chargeback summary that is done by hand today
- Present findings to the finance leads every second Thursday

What we are looking for
- One to two years with SQL (joins, window functions) and a BI tool
- Comfort with Python or R for cleaning data
- You can explain a number to someone who is not an analyst

Pay: ₹9,00,000 to ₹12,00,000 a year plus a joining bonus. Hybrid: three days a week in our Koramangala office.
Interviews: a 30-minute call with the hiring manager, a take-home task (two hours), and a panel with two analysts.
Applications close on 31 December. Apply even if you don't meet every requirement; we care most about the SQL task.`;

test("a specific post shows no signs", () => {
  const r = T.checkText(SPECIFIC, TODAY);
  assert.deepEqual(r.signs.map((c) => c.id), []);
  assert.equal(r.warnings, 0);
  assert.equal(r.light, 0);
  assert.ok(r.wordCount > 150);
  // every check is reported either way
  assert.equal(r.checks.length, 9);
});

test("the example post shows the main signs", () => {
  const r = T.checkText(EXAMPLE_POST, TODAY);
  const ids = r.signs.map((c) => c.id);
  for (const id of ["pool", "apply-even-if", "past-date", "no-pay", "no-team", "generic", "no-location"]) assert.ok(ids.includes(id), `${id}: ${ids.join(",")}`);
  // warnings first
  assert.equal(r.signs[0].strength, 2);
  assert.ok(r.signs.find((c) => c.id === "pool")!.evidence.length > 0);
  assert.equal(r.signs.find((c) => c.id === "past-date")!.title, "Mentions a past date (2023)");
  assert.equal(r.signs.find((c) => c.id === "no-pay")!.title, "Pay is described but not stated");
});

test("talent pool and future-role language", () => {
  assert.ok(has("Join our talent community to hear about roles.", "pool"));
  assert.ok(has("We are always hiring great engineers.", "pool"));
  assert.ok(has("This is not an active vacancy.", "pool"));
  assert.ok(has("Submit a general application below.", "pool"));
  assert.ok(has("We'll keep your resume on file for future openings.", "pool"));
  assert.ok(has("We will contact you when a suitable role becomes available.", "pool"));
  assert.ok(!has("Our people team runs a mentoring program.", "pool"));
});

test("evergreen and pipeline wording", () => {
  assert.ok(has("This is an evergreen requisition.", "evergreen"));
  assert.ok(has("We recruit for this role on an ongoing basis.", "evergreen"));
  assert.ok(has("We hire for this role year-round.", "evergreen"));
  assert.ok(has("This is a pipeline role for 2027.", "evergreen"));
  assert.ok(has("Continuous hiring for drivers.", "evergreen"));
  // reviewing applications as they arrive is normal
  assert.ok(!has("Applications are reviewed on a rolling basis.", "evergreen"));
  assert.ok(!has("We build data pipelines in Airflow.", "evergreen"));
});

test("apply even if there is no role, but not apply even if you miss a requirement", () => {
  assert.ok(has("Even if you don't see a role that fits, send us your CV.", "apply-even-if"));
  assert.ok(has("Apply even if there are no open positions right now.", "apply-even-if"));
  assert.ok(has("Can't find the right role? Apply here and tell us about you.", "apply-even-if"));
  assert.ok(!has("Apply even if you don't meet every requirement.", "apply-even-if"));
  assert.ok(!has("Please apply even if you do not tick every box.", "apply-even-if"));
});

test("dates in a past year", () => {
  assert.ok(has("Start date: September 2025", "past-date"));
  assert.ok(has("Summer 2024 internship", "past-date"));
  assert.ok(has("For our 2025 graduate programme", "past-date"));
  assert.ok(has("Class of 2024 graduates", "past-date"));
  assert.ok(has("Apply by March 15, 2025.", "past-date"));
  // this year, next year, or a year that is not a start or deadline
  assert.ok(!has("Summer 2026 internship", "past-date"));
  assert.ok(!has("Start date: January 2027", "past-date"));
  assert.ok(!has("Founded in 2015, we now have 300 people.", "past-date"));
  // the year is read from today
  assert.ok(T.checkText("Summer 2026 internship", "2027-01-05").signs.some((c) => c.id === "past-date"));
});

test("pay stated in many forms", () => {
  for (const pay of ["$85,000 - $95,000", "₹6 LPA", "£28k per year", "EUR 45.000", "Salary: 40000", "Rs. 25,000 per month", "stipend of 15000", "€20/hour", "4.5 lakh CTC"]) {
    assert.ok(!has(`Analyst role. ${pay}.`, "no-pay"), pay);
  }
  assert.ok(has("We offer a competitive salary.", "no-pay"));
  // a US retirement plan is not pay
  assert.ok(has("Benefits include a 401(k) match.", "no-pay"));
  assert.ok(has("Benefits include a 401k.", "no-pay"));
});

test("team or manager named", () => {
  assert.ok(!has("You will report to the Head of Data.", "no-team"));
  assert.ok(!has("Join the Growth Marketing team.", "no-team"));
  assert.ok(!has("You'll be part of our data team.", "no-team"));
  assert.ok(!has("Meet the hiring manager in round two.", "no-team"));
  assert.ok(has("Join our amazing team!", "no-team"));
  assert.ok(has("Work with great people.", "no-team"));
});

test("generic duties need several stock phrases", () => {
  assert.ok(!has("A fast-paced team.", "generic"));
  assert.ok(has("Fast-paced, dynamic environment. Self-starter. Team player. Other duties as assigned.", "generic"));
  const r = T.checkText("Fast-paced. Team player. Wear many hats.", TODAY);
  // nearby phrases share one quote
  assert.ok(r.signs.find((c) => c.id === "generic")!.evidence.length >= 1);
});

test("location or work mode", () => {
  assert.ok(!has("This role is remote.", "no-location"));
  assert.ok(!has("Based in Toronto.", "no-location"));
  assert.ok(!has("Hybrid, 2 days on-site.", "no-location"));
  assert.ok(has("We build software.", "no-location"));
});

test("short text and empty text", () => {
  assert.ok(has("Analyst wanted.", "short"));
  const empty = T.checkText("", TODAY);
  assert.equal(empty.wordCount, 0);
  // no "short" sign for nothing at all
  assert.ok(!empty.signs.some((c) => c.id === "short"));
  assert.equal(T.countWords("Don't stop — it's 2 o'clock."), 5);
});

test("odd characters and very long text", () => {
  const odd = "💼 ＪＯＢ ✨ <script>alert(1)</script> \u0000 ​ talent pool";
  assert.ok(has(odd, "pool"));
  const long = `${SPECIFIC}\n`.repeat(200) + "We are always hiring.";
  const t = Date.now();
  const r = T.checkText(long, TODAY);
  assert.ok(Date.now() - t < 1500);
  assert.ok(r.signs.some((c) => c.id === "pool"));
  assert.ok(r.signs.find((c) => c.id === "pool")!.evidence.length <= 2);
});

test("text summary for copying", () => {
  const s = T.textResultToText(T.checkText(EXAMPLE_POST, TODAY));
  assert.ok(s.startsWith("Ghost job signs:"));
  assert.ok(s.includes("signs, not proof"));
  assert.ok(s.includes("[sign] Talent pool or future-role language"));
  assert.ok(s.includes("[ok]"));
});
