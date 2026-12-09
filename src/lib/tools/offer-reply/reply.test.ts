// Run: node --test --experimental-strip-types --no-warnings src/lib/tools/offer-reply/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { fill, parseLines, letterDate, tidyText } = (await import("../../text/fill")) as typeof import("../../text/fill");
const { buildReply, replyToText, EMPTY_REPLY, SAMPLE_REPLY, REPLY_TYPES, DECLINE_REASONS, DEFAULT_CLARIFY_POINTS } = (await import(
  "./reply"
)) as typeof import("./reply");

type Input = typeof EMPTY_REPLY;
const base: Input = {
  ...EMPTY_REPLY,
  yourName: "Aisha Rahman",
  theirName: "Priya",
  company: "Kestrel Labs",
  role: "Junior Frontend Developer",
  startDate: "2027-01-11",
  deadline: "2026-12-18",
  newDeadline: "2026-12-23",
};

/** Nothing a template leaves behind when fields are empty. */
function assertClean(text: string, label: string) {
  assert.ok(!/[{}]|\[\[|\]\]|undefined|null|NaN/.test(text), `${label}: leftover syntax in\n${text}`);
  assert.ok(!/ {2,}/.test(text), `${label}: double space in\n${text}`);
  assert.ok(!/ [,.;:?!]/.test(text), `${label}: space before punctuation in\n${text}`);
  assert.ok(!/\n{3,}/.test(text), `${label}: blank lines in\n${text}`);
  assert.ok(!/,[.?!]|\.\./.test(text), `${label}: doubled punctuation in\n${text}`);
  assert.equal(text, text.trim(), `${label}: untrimmed`);
}

/* ------------------------------------------------------------------ fill */

test("fill replaces tokens and keeps optional parts only when complete", () => {
  const t = "Thanks for the offer[[ for the {role} role]][[ at {company}]].";
  assert.equal(fill(t, { role: "Analyst", company: "Acme" }), "Thanks for the offer for the Analyst role at Acme.");
  assert.equal(fill(t, { role: "Analyst" }), "Thanks for the offer for the Analyst role.");
  assert.equal(fill(t, { company: "Acme" }), "Thanks for the offer at Acme.");
  assert.equal(fill(t, {}), "Thanks for the offer.");
  assert.equal(fill(t, { role: "   ", company: "" }), "Thanks for the offer.");
});

test("fill uses the fallback when the main part is empty", () => {
  const t = "[[Hi {name},||Hello,]]";
  assert.equal(fill(t, { name: "Priya" }), "Hi Priya,");
  assert.equal(fill(t, { name: "" }), "Hello,");
  assert.equal(fill("[[a {x}||b {y}]]!", {}), "!");
  assert.equal(fill("[[a {x}||b {y}]]!", { y: "two" }), "b two!");
});

test("fill never re-reads values as template syntax", () => {
  assert.equal(fill("At {company}.", { company: "{role} [[x]]" }), "At {role} [[x]].");
  assert.equal(fill("At {company}.", { company: "$& $1 $$" }), "At $& $1 $$.");
  assert.equal(fill("At {company}.", { company: "Acme\n\nLabs   Inc" }), "At Acme Labs Inc.");
});

test("tidyText removes gaps left by dropped parts", () => {
  assert.equal(tidyText("Hello ,  world ."), "Hello, world.");
  assert.equal(tidyText("a\n\n\n\nb"), "a\n\nb");
  assert.equal(tidyText("Done,."), "Done.");
  assert.equal(tidyText("x ()"), "x");
  assert.equal(tidyText("  padded line  "), "padded line");
});

test("parseLines strips bullets, numbering, blanks and repeats", () => {
  assert.deepEqual(parseLines("- one.\n* two\n• three;\n1. four\n2) five\n\n  \nONE"), ["one", "two", "three", "four", "five"]);
  assert.deepEqual(parseLines(""), []);
  assert.equal(parseLines(Array.from({ length: 40 }, (_, i) => `item ${i}`).join("\n")).length, 12);
});

test("letterDate formats valid dates only", () => {
  assert.equal(letterDate("2027-01-11"), "11 January 2027");
  assert.equal(letterDate("2028-02-29"), "29 February 2028");
  assert.equal(letterDate("2027-02-29"), "");
  assert.equal(letterDate("11/01/2027"), "");
  assert.equal(letterDate(""), "");
});

/* ------------------------------------------------------------------ replies */

test("warm acceptance, full text", () => {
  const r = buildReply({ ...base, type: "accept", tone: "warm" });
  assert.equal(r.subject, "Accepting your offer: Junior Frontend Developer");
  assert.equal(
    r.body,
    [
      "Hi Priya,",
      "Thank you for the offer for the Junior Frontend Developer role at Kestrel Labs. I'm delighted to accept.",
      "I'm happy to confirm 11 January 2027 as my start date.",
      "Please let me know the next steps and any documents you need from me before I join.",
      "Thank you for your help through the process. I'm looking forward to joining the team.",
      "Best regards,\nAisha Rahman",
    ].join("\n\n"),
  );
  assert.equal(replyToText(r), `Subject: ${r.subject}\n\n${r.body}\n`);
});

test("formal acceptance with points to confirm", () => {
  const r = buildReply({ ...base, type: "accept", tone: "formal", points: "Work location\n- Laptop on day one." });
  assert.equal(r.subject, "Acceptance of offer: Junior Frontend Developer – Aisha Rahman");
  assert.match(r.body, /^Dear Priya,\n\nThank you for offering me the position of Junior Frontend Developer at Kestrel Labs\. I am pleased to formally accept/);
  assert.match(r.body, /I confirm that I will join on 11 January 2027\./);
  assert.match(r.body, /confirm the following:\n- Work location\n- Laptop on day one\n\n/);
  assert.match(r.body, /Kind regards,\nAisha Rahman$/);
});

test("every type and tone is clean with every field empty", () => {
  for (const t of REPLY_TYPES) {
    for (const tone of ["warm", "formal"] as const) {
      for (const haveWritten of [false, true]) {
        const r = buildReply({ ...EMPTY_REPLY, type: t.id, tone, haveWritten });
        assertClean(r.body, `${t.id}/${tone}`);
        assertClean(r.subject, `${t.id}/${tone} subject`);
        assert.ok(r.body.startsWith(tone === "warm" ? "Hello," : "Dear Hiring Team,"), r.body);
        assert.ok(/(Best|Kind) regards,$/.test(r.body), r.body);
        assert.ok(r.tips.length > 0);
      }
    }
  }
});

test("every type and tone is clean with every field filled", () => {
  for (const t of REPLY_TYPES) {
    for (const tone of ["warm", "formal"] as const) {
      const r = buildReply({ ...base, type: t.id, tone, points: "One thing\nAnother thing" });
      assertClean(r.body, `${t.id}/${tone}`);
      assert.ok(r.body.includes("Aisha Rahman"));
      assert.ok(r.subject.length > 0 && r.subject.length < 90, r.subject);
    }
  }
});

test("only some fields filled still reads well", () => {
  const r = buildReply({ ...EMPTY_REPLY, type: "accept", company: "Acme." });
  assert.match(r.body, /Thank you for the offer at Acme\. I'm delighted to accept\./);
  assert.match(r.body, /Could you confirm my start date\?/);
  const d = buildReply({ ...EMPTY_REPLY, type: "decline", tone: "formal", role: "Analyst" });
  assert.match(d.body, /position of Analyst, and for the time/);
  assert.match(d.body, /high regard for your team/);
});

test("each decline reason gives a different reason line and keeps the door open", () => {
  const bodies = DECLINE_REASONS.map((r) => buildReply({ ...base, type: "decline", reason: r.id }).body);
  assert.equal(new Set(bodies).size, DECLINE_REASONS.length);
  for (const b of bodies) assert.match(b, /stay in touch/);
  const pay = buildReply({ ...base, type: "decline", reason: "compensation" });
  assert.match(pay.body, /If the budget for the role changes/);
  const formalPay = buildReply({ ...base, type: "decline", reason: "compensation", tone: "formal" });
  assert.match(formalPay.body, /Should the budget for the role change/);
  assert.doesNotMatch(buildReply({ ...base, type: "decline", reason: "personal" }).body, /budget/);
});

test("decline points are written as sentences, not a list", () => {
  const r = buildReply({ ...base, type: "decline", points: "I really liked the mentoring plan\nThank you, Priya, for the quick replies!" });
  assert.match(r.body, /I really liked the mentoring plan\. Thank you, Priya, for the quick replies!/);
  assert.doesNotMatch(r.body, /^- /m);
});

test("unknown decline reason falls back safely", () => {
  const r = buildReply({ ...base, type: "decline", reason: "nope" as never });
  assert.match(r.body, /accepted another offer/);
});

test("more time names both dates, and warns when the new date is not later", () => {
  const r = buildReply({ ...base, type: "more-time" });
  assert.match(r.body, /The offer asks for my answer by 18 December 2026\. Would it be possible to have until 23 December 2026 to reply\?/);
  assert.match(r.body, /answer by 23 December 2026 at the latest/);
  assert.deepEqual(r.warnings, []);
  const same = buildReply({ ...base, type: "more-time", newDeadline: "2026-12-18" });
  assert.equal(same.warnings.length, 1);
  const earlier = buildReply({ ...base, type: "more-time", newDeadline: "2026-12-01" });
  assert.equal(earlier.warnings.length, 1);
  const none = buildReply({ ...base, type: "more-time", newDeadline: "", deadline: "" });
  assert.match(none.body, /Would it be possible to have a few more days to reply\?/);
  assert.match(none.body, /answer by then at the latest/);
});

test("clarify asks for the offer in writing, or lists questions when it is already written", () => {
  const w = buildReply({ ...base, type: "clarify" });
  assert.match(w.body, /could you send me the offer in writing/);
  assert.match(w.body, /answer by 18 December 2026/);
  assert.equal(w.subject, "Offer details: Junior Frontend Developer");
  const q = buildReply({ ...base, type: "clarify", haveWritten: true });
  for (const d of DEFAULT_CLARIFY_POINTS) assert.ok(q.body.includes(`- ${d}`), d);
  const own = buildReply({ ...base, type: "clarify", haveWritten: true, points: "Is the joining bonus paid in the first month?" });
  assert.match(own.body, /- Is the joining bonus paid in the first month\?/);
  assert.ok(!own.body.includes(DEFAULT_CLARIFY_POINTS[0]));
});

test("accept after negotiating confirms the agreed changes", () => {
  const r = buildReply({ ...base, type: "negotiated", points: "Base salary of ₹9,00,000 a year\nStart date of 18 January 2027" });
  assert.match(r.body, /I'm happy to accept the revised offer and to join Kestrel Labs\./);
  assert.match(r.body, /To confirm what we agreed:\n- Base salary of ₹9,00,000 a year\n- Start date of 18 January 2027/);
  assert.match(r.body, /Could you send the updated offer letter with these changes\?/);
  const bare = buildReply({ ...EMPTY_REPLY, type: "negotiated" });
  assert.match(bare.body, /Could you send the updated offer letter\? I'll sign/);
});

test("odd characters and very long input are kept intact and clean", () => {
  const long = "Very Long Company Name ".repeat(40).trim();
  const r = buildReply({ ...base, company: long, theirName: "Zoë O’Brien-Nguyễn", yourName: "李雷 <script>", role: "R&D \"Engineer\"" });
  assert.ok(r.body.includes(long));
  assert.ok(r.body.startsWith("Hi Zoë O’Brien-Nguyễn,"));
  assert.ok(r.body.endsWith("李雷 <script>"));
  assert.ok(r.subject.includes('R&D "Engineer"'));
  assertClean(r.body, "odd");
});

test("invalid dates are treated as empty", () => {
  const r = buildReply({ ...base, startDate: "2027-13-40", type: "accept" });
  assert.match(r.body, /Could you confirm my start date\?/);
});

test("sample is a complete acceptance", () => {
  const r = buildReply(SAMPLE_REPLY);
  assertClean(r.body, "sample");
  assert.match(r.body, /- Whether the laptop is provided on day one/);
});
