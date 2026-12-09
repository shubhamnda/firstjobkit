// Run: node --test --experimental-strip-types --no-warnings src/lib/tools/resignation-letter/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { buildLetter, letterToText, EMPTY_LETTER, LETTER_VARIANTS, RELIEVING_DOCUMENTS } = (await import("./letter")) as typeof import("./letter");

type Input = typeof EMPTY_LETTER;
const full: Input = {
  ...EMPTY_LETTER,
  yourName: "Rohan Mehta",
  toName: "Ms Kapoor",
  company: "Bluefin Systems",
  role: "Software Engineer",
  letterDate: "2027-03-01",
  notice: "30 days",
  lastDay: "2027-03-31",
  requestedDay: "2027-03-19",
  employeeId: "BF-2041",
  personalEmail: "rohan.mehta@example.com",
};

function assertClean(text: string, label: string) {
  assert.ok(!/[{}]|\[\[|\]\]|undefined|null|NaN/.test(text), `${label}: leftover syntax in\n${text}`);
  assert.ok(!/ {2,}/.test(text), `${label}: double space`);
  assert.ok(!/ [,.;:?!]/.test(text), `${label}: space before punctuation in\n${text}`);
  assert.ok(!/\n{3,}/.test(text), `${label}: blank lines`);
  assert.ok(!/,[.?!]|\.\./.test(text), `${label}: doubled punctuation in\n${text}`);
}

test("standard letter, full text", () => {
  const l = buildLetter({ ...full, variant: "standard" });
  assert.equal(l.subject, "Resignation – Rohan Mehta, Software Engineer");
  assert.equal(
    l.body,
    [
      "1 March 2027",
      "Dear Ms Kapoor,",
      "Please accept this letter as formal notice of my resignation from my position as Software Engineer at Bluefin Systems.",
      "In line with my notice period of 30 days, my last working day will be 31 March 2027.",
      "I will do what I can to make the handover smooth.",
      "Yours sincerely,\nRohan Mehta",
    ].join("\n\n"),
  );
  assert.equal(letterToText(l), `Subject: ${l.subject}\n\n${l.body}\n`);
});

test("every variant is clean when empty and when full", () => {
  for (const v of LETTER_VARIANTS) {
    const empty = buildLetter({ ...EMPTY_LETTER, variant: v.id });
    assertClean(empty.body, `${v.id} empty`);
    assertClean(empty.subject, `${v.id} empty subject`);
    const filled = buildLetter({ ...full, variant: v.id });
    assertClean(filled.body, `${v.id} full`);
    assert.ok(filled.body.includes("Rohan Mehta"));
  }
});

test("empty letter falls back to neutral wording", () => {
  const l = buildLetter({ ...EMPTY_LETTER, variant: "standard" });
  assert.ok(l.body.startsWith("Dear Manager,"));
  assert.match(l.body, /resignation from my position\./);
  assert.match(l.body, /I will serve my notice period as set out in my contract\./);
  assert.ok(l.body.endsWith("Yours sincerely,"));
  assert.equal(l.subject, "Resignation");
  const n = buildLetter({ ...EMPTY_LETTER, notice: "1 month" });
  assert.match(n.body, /I will serve my notice period of 1 month as set out in my contract\./);
  const d = buildLetter({ ...EMPTY_LETTER, lastDay: "2027-02-28" });
  assert.match(d.body, /^Dear Manager,\n\n.*\n\nMy last working day will be 28 February 2027\./);
});

test("thanks variant adds thanks and a handover offer", () => {
  const l = buildLetter({ ...full, variant: "thanks" });
  assert.match(l.body, /opportunities I have had at Bluefin Systems\./);
  assert.match(l.body, /hand over my work/);
});

test("early release names both dates and warns when the request is not earlier", () => {
  const l = buildLetter({ ...full, variant: "early-release" });
  assert.equal(l.subject, "Resignation and request for early release – Rohan Mehta");
  assert.match(l.body, /My notice period is 30 days, so my last working day under the notice period would be 31 March 2027\. I would like to ask whether I could be released earlier, on 19 March 2027\./);
  assert.match(l.body, /buying out the rest of my notice/);
  assert.deepEqual(l.warnings, []);
  assert.equal(buildLetter({ ...full, variant: "early-release", requestedDay: "2027-03-31" }).warnings.length, 1);
  const bare = buildLetter({ ...EMPTY_LETTER, variant: "early-release" });
  assert.match(bare.body, /released before my notice period ends\./);
  const noNotice = buildLetter({ ...full, variant: "early-release", notice: "" });
  assert.match(noNotice.body, /My last working day under the notice period would be 31 March 2027\./);
});

test("relieving request lists the documents and uses the right tense", () => {
  const l = buildLetter({ ...full, variant: "relieving" }, "2027-03-10");
  assert.equal(l.subject, "Request for relieving and experience letters – Rohan Mehta, employee ID BF-2041");
  assert.ok(l.body.startsWith("Dear Ms Kapoor,"));
  assert.match(l.body, /\(employee ID BF-2041\), and my last working day is 31 March 2027\./);
  for (const d of RELIEVING_DOCUMENTS) assert.ok(l.body.includes(`- ${d}`), d);
  assert.match(l.body, /personal email, rohan\.mehta@example\.com, as I will lose access/);
  const after = buildLetter({ ...full, variant: "relieving" }, "2027-04-05");
  assert.match(after.body, /my last working day was 31 March 2027/);
  const empty = buildLetter({ ...EMPTY_LETTER, variant: "relieving" });
  assert.ok(empty.body.startsWith("Dear HR team,"));
  assert.match(empty.body, /I have resigned from my position\./);
  assert.doesNotMatch(empty.body, /personal email/);
});

test("odd characters and long input stay intact", () => {
  const long = "Extremely Long Company Name Private Limited ".repeat(20).trim();
  const l = buildLetter({ ...full, company: long, yourName: "Zoë D’Souza", toName: "Dr. A. Iyer." });
  assert.ok(l.body.includes(long));
  assert.ok(l.body.includes("Dear Dr. A. Iyer,"));
  assertClean(l.body, "odd");
});
