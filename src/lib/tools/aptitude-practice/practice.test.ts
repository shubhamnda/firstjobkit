// Run: node --test --experimental-strip-types src/lib/tools/aptitude-practice/practice.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const p = (await import("./practice")) as typeof import("./practice");
const { BANK, questionById } = (await import("./bank")) as typeof import("./bank");
const { mulberry32, shuffle, pickQuestions, filterQuestions, reducer, IDLE, scoreSession, missedIds, remainingMs, elapsedMs, addHistory, historyEntry, formatClock, formatDuration, resultToText, timerLabel, DEFAULT_SETTINGS, HISTORY_MAX } = p;
type Session = import("./practice").Session;

test("the random generator is seeded and repeatable", () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const xs = Array.from({ length: 5 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 5 }, () => b()));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.notDeepEqual(xs, Array.from({ length: 5 }, mulberry32(43)));
});

test("shuffle is a repeatable permutation and leaves the input alone", () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  const s1 = shuffle(items, mulberry32(7));
  assert.deepEqual(s1, shuffle(items, mulberry32(7)));
  assert.deepEqual([...s1].sort((x, y) => x - y), items);
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(shuffle([], mulberry32(1)), []);
});

test("filter by section, topic and difficulty", () => {
  assert.equal(filterQuestions(DEFAULT_SETTINGS).length, BANK.length);
  const quant = filterQuestions({ sections: ["quant"], topics: [], difficulties: [] });
  assert.ok(quant.length > 0 && quant.every((q) => q.section === "quant"));
  const hardProb = filterQuestions({ sections: ["quant"], topics: ["probability"], difficulties: ["hard"] });
  assert.deepEqual(hardProb.map((q) => q.id), BANK.filter((q) => q.topic === "probability" && q.difficulty === "hard").map((q) => q.id));
  // a topic from a section that is not chosen is ignored
  const ignored = filterQuestions({ sections: ["verbal"], topics: ["probability"], difficulties: [] });
  assert.ok(ignored.length > 0 && ignored.every((q) => q.section === "verbal"));
  assert.deepEqual(filterQuestions({ sections: [], topics: [], difficulties: [] }), []);
});

test("picking is seeded, distinct and spread across topics", () => {
  const pool = filterQuestions(DEFAULT_SETTINGS);
  const a = pickQuestions(pool, 20, 12345).map((q) => q.id);
  const b = pickQuestions(pool, 20, 12345).map((q) => q.id);
  assert.deepEqual(a, b);
  assert.equal(a.length, 20);
  assert.equal(new Set(a).size, 20);
  assert.notDeepEqual(a, pickQuestions(pool, 20, 54321).map((q) => q.id));
  // 22 topics, 20 questions: no topic twice
  const topics = a.map((id) => questionById(id)!.topic);
  assert.equal(new Set(topics).size, 20);
  // 30 from 22 topics: no topic more than twice
  const thirty = pickQuestions(pool, 30, 9).map((q) => q.topic);
  const counts = new Map<string, number>();
  for (const t of thirty) counts.set(t, (counts.get(t) ?? 0) + 1);
  assert.ok(Math.max(...counts.values()) <= 2);
});

test("picking handles small pools and odd counts", () => {
  const pool = BANK.filter((q) => q.topic === "syllogisms");
  const all = pickQuestions(pool, 30, 1);
  assert.equal(all.length, pool.length);
  assert.deepEqual(all.map((q) => q.id).sort(), pool.map((q) => q.id).sort());
  assert.deepEqual(pickQuestions([], 10, 1), []);
  assert.deepEqual(pickQuestions(pool, 0, 1), []);
  assert.deepEqual(pickQuestions(pool, -5, 1), []);
  assert.equal(pickQuestions(pool, 2.7, 1).length, 2);
});

const ids = ["q-pct-01", "q-pct-02", "l-ser-01", "v-syn-01"];
const start = (limitMs: number | null = null): Session => reducer(IDLE, { type: "start", ids, now: 1000, limitMs });

test("a session moves through questions and records time per question", () => {
  let s = start();
  assert.equal(s.index, 0);
  assert.deepEqual(s.answers, [null, null, null, null]);
  s = reducer(s, { type: "select", choice: questionById("q-pct-01")!.answer });
  s = reducer(s, { type: "next", now: 6000 }); // 5 s on q1
  s = reducer(s, { type: "select", choice: 9 }); // ignored: out of range
  assert.equal(s.answers[1], null);
  s = reducer(s, { type: "select", choice: (questionById("q-pct-02")!.answer + 1) % 4 }); // wrong
  s = reducer(s, { type: "prev", now: 8000 }); // 2 s on q2
  assert.equal(s.index, 0);
  s = reducer(s, { type: "goto", index: 2, now: 9000 }); // +1 s on q1
  s = reducer(s, { type: "next", now: 12000 }); // 3 s on q3, unanswered
  s = reducer(s, { type: "select", choice: questionById("v-syn-01")!.answer });
  s = reducer(s, { type: "clear" });
  s = reducer(s, { type: "select", choice: questionById("v-syn-01")!.answer });
  s = reducer(s, { type: "next", now: 16000 }); // last question: finishes, 4 s on q4
  assert.equal(s.finishedAt, 16000);
  assert.deepEqual(s.spentMs, [6000, 2000, 3000, 4000]);
  // nothing changes after finishing
  assert.equal(reducer(s, { type: "select", choice: 0 }), s);
  assert.equal(reducer(s, { type: "next", now: 20000 }), s);

  const r = scoreSession(s);
  assert.equal(r.total, 4);
  assert.equal(r.correct, 2);
  assert.equal(r.wrong, 1);
  assert.equal(r.unanswered, 1);
  assert.equal(r.percent, 50);
  assert.equal(r.durationMs, 15000);
  assert.equal(r.avgMs, 3750);
  assert.deepEqual(missedIds(r), ["q-pct-02", "l-ser-01"]);
  const pct = r.byTopic.find((t) => t.id === "percentages")!;
  assert.deepEqual([pct.correct, pct.total, pct.percent], [1, 2, 50]);
  assert.equal(r.byTopic[0].percent, 0); // weakest topic first
  const quant = r.bySection.find((t) => t.id === "quant")!;
  assert.deepEqual([quant.correct, quant.total], [1, 2]);
});

test("the timer ends the test and caps the time", () => {
  let s = start(60_000);
  assert.equal(remainingMs(s, 31_000), 30_000);
  assert.equal(elapsedMs(s, 31_000), 30_000);
  s = reducer(s, { type: "tick", now: 50_000 });
  assert.equal(s.finishedAt, null);
  s = reducer(s, { type: "next", now: 41_000 }); // 40 s on q1
  s = reducer(s, { type: "tick", now: 90_000 }); // 29 s past the limit
  assert.equal(s.finishedAt, 61_000);
  assert.deepEqual(s.spentMs, [40_000, 20_000, 0, 0]);
  assert.equal(remainingMs(s, 99_000), 0);
  assert.equal(elapsedMs(s, 99_000), 60_000);
  const r = scoreSession(s);
  assert.equal(r.unanswered, 4);
  assert.equal(r.durationMs, 60_000);
  // no timer: remaining is null, tick does nothing
  const free = start(null);
  assert.equal(remainingMs(free, 5000), null);
  assert.equal(reducer(free, { type: "tick", now: 10 ** 9 }), free);
  // finishing early
  const early = reducer(start(60_000), { type: "finish", now: 11_000 });
  assert.equal(early.finishedAt, 11_000);
  assert.equal(early.spentMs[0], 10_000);
});

test("start with no questions stays idle; reset returns to idle", () => {
  assert.equal(reducer(IDLE, { type: "start", ids: [], now: 1, limitMs: null }), IDLE);
  assert.equal(reducer(start(), { type: "reset" }), IDLE);
  assert.equal(reducer(IDLE, { type: "next", now: 5 }), IDLE);
  const retry = reducer(IDLE, { type: "start", ids: ["q-pct-01"], now: 0, limitMs: 0, retry: true });
  assert.equal(retry.retry, true);
  assert.equal(retry.limitMs, null);
  assert.equal(reducer(retry, { type: "prev", now: 5 }), retry);
  assert.equal(reducer(retry, { type: "goto", index: 3, now: 5 }), retry);
});

test("scoring skips unknown ids and handles an empty session", () => {
  const s = reducer(IDLE, { type: "start", ids: ["gone", "q-pct-01"], now: 0, limitMs: null });
  const r = scoreSession(s);
  assert.equal(r.total, 1);
  const empty = scoreSession(IDLE);
  assert.deepEqual([empty.total, empty.percent, empty.avgMs], [0, 0, 0]);
});

test("history keeps the newest 20 and drops broken entries", () => {
  let s = start(4 * 60_000);
  s = reducer(s, { type: "finish", now: 61_000 });
  const entry = historyEntry(scoreSession(s), s, new Date("2026-12-01T10:00:00Z"));
  assert.equal(entry.at, "2026-12-01T10:00:00.000Z");
  assert.equal(entry.perQuestionSec, 60);
  assert.deepEqual(entry.sections.sort(), ["logical", "quant", "verbal"]);
  let list = addHistory(null, entry);
  assert.equal(list.length, 1);
  list = addHistory([...list, { junk: true }, null, 5], { ...entry, at: "x" });
  assert.equal(list.length, 2);
  assert.equal(list[0].at, "x");
  let many: ReturnType<typeof addHistory> = [];
  for (let i = 0; i < 25; i++) many = addHistory(many, { ...entry, at: String(i) });
  assert.equal(many.length, HISTORY_MAX);
  assert.equal(many[0].at, "24");
  assert.equal(many[19].at, "5");
});

test("formatting", () => {
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(65_000), "1:05");
  assert.equal(formatClock(3_725_000), "62:05");
  assert.equal(formatClock(-10), "0:00");
  assert.equal(formatDuration(4_200), "4 s");
  assert.equal(formatDuration(75_000), "1 min 15 s");
  assert.equal(formatDuration(120_000), "2 min");
  assert.equal(timerLabel(0), "No timer");
  assert.equal(timerLabel(30), "30 seconds per question");
  assert.equal(timerLabel(60), "1 minute per question");
  assert.equal(timerLabel(90), "90 seconds per question");
});

test("results text lists the score, topics and explanations", () => {
  let s = start();
  s = reducer(s, { type: "select", choice: (questionById("q-pct-01")!.answer + 1) % 4 });
  s = reducer(s, { type: "finish", now: 31_000 });
  const t = resultToText(scoreSession(s), new Date("2026-12-01T00:00:00Z"));
  assert.ok(t.startsWith("Aptitude practice results\n2026-12-01"));
  assert.ok(t.includes("Score: 0 of 4 (0%)"));
  assert.ok(t.includes("Wrong: 1. Not answered: 3."));
  assert.ok(t.includes(`Correct answer: ${questionById("q-pct-01")!.answer + 1}. 117`));
  assert.ok(t.includes(questionById("q-pct-01")!.explanation));
});
