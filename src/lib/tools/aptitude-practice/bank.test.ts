// Run: node --test --experimental-strip-types src/lib/tools/aptitude-practice/bank.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { BANK, MIN_PER_SECTION, questionById } = (await import("./bank")) as typeof import("./bank");
const { TOPICS, SECTIONS, mc, fixed, hashString } = (await import("./types")) as typeof import("./types");

test("bank meets the minimum size per section and overall", () => {
  assert.ok(BANK.length >= 150, `only ${BANK.length} questions`);
  for (const s of SECTIONS) {
    const n = BANK.filter((q) => q.section === s.id).length;
    assert.ok(n >= MIN_PER_SECTION[s.id], `${s.id}: ${n} < ${MIN_PER_SECTION[s.id]}`);
  }
});

test("every topic has questions, in its own section, at more than one difficulty", () => {
  for (const t of TOPICS) {
    const qs = BANK.filter((q) => q.topic === t.id);
    assert.ok(qs.length >= 7, `${t.id}: ${qs.length} questions`);
    assert.ok(qs.every((q) => q.section === t.section), `${t.id}: wrong section`);
    assert.ok(new Set(qs.map((q) => q.difficulty)).size >= 2, `${t.id}: one difficulty only`);
  }
  for (const s of SECTIONS) {
    const diffs = new Set(BANK.filter((q) => q.section === s.id).map((q) => q.difficulty));
    assert.deepEqual([...diffs].sort(), ["easy", "hard", "medium"], s.id);
  }
});

test("ids are unique and say their section", () => {
  const ids = BANK.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
  const prefix = { quant: "q-", logical: "l-", verbal: "v-" } as const;
  for (const q of BANK) {
    assert.ok(q.id.startsWith(prefix[q.section]), q.id);
    assert.equal(questionById(q.id), q);
  }
  assert.equal(questionById("nope"), undefined);
});

test("each question has four distinct options and exactly one correct answer", () => {
  for (const q of BANK) {
    assert.equal(q.options.length, 4, q.id);
    assert.ok(q.options.every((o) => typeof o === "string" && o.trim().length > 0), `${q.id}: empty option`);
    const norm = q.options.map((o) => o.trim().toLowerCase().replace(/\s+/g, " "));
    assert.equal(new Set(norm).size, 4, `${q.id}: repeated option ${q.options.join(" | ")}`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `${q.id}: answer ${q.answer}`);
    // one index means one correct option; distinct options mean no other option is the same answer
    assert.equal(q.options.filter((o) => o === q.options[q.answer]).length, 1, q.id);
  }
});

test("text and explanations are present and written plainly", () => {
  for (const q of BANK) {
    assert.ok(q.text.trim().length >= 10, `${q.id}: short text`);
    assert.ok(q.explanation.trim().length >= 15, `${q.id}: explanation too short`);
    assert.ok(!/[!]/.test(q.explanation), `${q.id}: exclamation mark in explanation`);
    assert.ok(!/lorem|todo|tbd/i.test(q.text + q.explanation), q.id);
  }
});

test("tables and passages sit where they belong", () => {
  for (const q of BANK) {
    if (q.topic === "data-interpretation") {
      assert.ok(q.table, `${q.id}: no table`);
      assert.ok(q.table!.rows.every((r) => r.length === q.table!.head.length), `${q.id}: ragged table`);
    } else assert.equal(q.table, undefined, q.id);
    if (q.topic === "reading-comprehension") assert.ok(q.passage && q.passage.length > 200, `${q.id}: no passage`);
    else assert.equal(q.passage, undefined, q.id);
  }
});

test("correct answers are spread over all four positions", () => {
  const counts = [0, 0, 0, 0];
  for (const q of BANK) counts[q.answer]++;
  for (const c of counts) assert.ok(c >= BANK.length * 0.15, `positions ${counts.join(", ")}`);
});

test("mc places the correct option by the id and keeps the wrong ones in order", () => {
  const q = mc({ id: "x-1", topic: "percentages", difficulty: "easy", text: "What is 1 + 1?", explanation: "One plus one is two." }, "2", ["1", "3", "4"]);
  assert.equal(q.answer, hashString("x-1") % 4);
  assert.equal(q.options[q.answer], "2");
  assert.deepEqual(q.options.filter((o) => o !== "2"), ["1", "3", "4"]);
  assert.equal(q.section, "quant");
  const f = fixed({ id: "x-2", topic: "synonyms", difficulty: "easy", text: "Pick one of these.", explanation: "Because it is." }, ["a", "b", "c", "d"], 2);
  assert.equal(f.section, "verbal");
  assert.equal(f.options[f.answer], "c");
  assert.equal(hashString("abc"), hashString("abc"));
  assert.notEqual(hashString("abc"), hashString("abd"));
});
