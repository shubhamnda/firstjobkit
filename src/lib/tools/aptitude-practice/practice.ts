/**
 * Aptitude practice: seeded question selection, a pure test-session reducer, scoring and history.
 * Time comes in as `now` from the caller and randomness from a seed, so everything here is testable.
 */
import { BANK, questionById } from "./bank";
import { type Difficulty, type Question, type Section, type TopicId, TOPICS, topicName, sectionName } from "./types";

/* ---------- settings ---------- */

export const COUNTS = [10, 20, 30] as const;
export type Count = (typeof COUNTS)[number];
/** seconds per question; 0 = no timer */
export const TIMERS = [0, 30, 60, 90] as const;
export type TimerSec = (typeof TIMERS)[number];
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export interface Settings {
  sections: Section[];
  /** empty = every topic in the chosen sections */
  topics: TopicId[];
  /** empty = every difficulty */
  difficulties: Difficulty[];
  count: Count;
  perQuestionSec: TimerSec;
}

export const DEFAULT_SETTINGS: Settings = {
  sections: ["quant", "logical", "verbal"],
  topics: [],
  difficulties: [],
  count: 20,
  perQuestionSec: 60,
};

export function timerLabel(sec: TimerSec): string {
  if (sec === 0) return "No timer";
  if (sec === 60) return "1 minute per question";
  if (sec % 60 === 0) return `${sec / 60} minutes per question`;
  return `${sec} seconds per question`;
}

/* ---------- selection ---------- */

/** Questions that match the settings. Topics outside the chosen sections are ignored. */
export function filterQuestions(settings: Pick<Settings, "sections" | "topics" | "difficulties">, bank: Question[] = BANK): Question[] {
  const sections = new Set(settings.sections);
  const topics = new Set(settings.topics.filter((t) => TOPICS.some((x) => x.id === t && sections.has(x.section))));
  const diffs = new Set(settings.difficulties);
  return bank.filter((q) => sections.has(q.section) && (topics.size === 0 || topics.has(q.topic)) && (diffs.size === 0 || diffs.has(q.difficulty)));
}

/** Small, fast seeded random number generator (mulberry32). Same seed, same sequence. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle into a new array. */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick up to `count` questions from the pool for one test. Topics are taken in turn so a test of
 * mixed topics is spread across them, then the picked questions are shuffled.
 * Deterministic for a given seed and pool.
 */
export function pickQuestions(pool: Question[], count: number, seed: number): Question[] {
  const rng = mulberry32(seed);
  const groups = new Map<TopicId, Question[]>();
  for (const q of pool) {
    const g = groups.get(q.topic);
    if (g) g.push(q);
    else groups.set(q.topic, [q]);
  }
  const queues = shuffle([...groups.keys()], rng).map((t) => shuffle(groups.get(t)!, rng));
  const picked: Question[] = [];
  const want = Math.min(Math.max(0, Math.floor(count)), pool.length);
  let round = 0;
  while (picked.length < want) {
    for (const queue of queues) {
      if (picked.length >= want) break;
      if (round < queue.length) picked.push(queue[round]);
    }
    round++;
  }
  return shuffle(picked, rng);
}

/** A fresh seed from the clock; call from an event handler. */
export function newSeed(now: number): number {
  return (now ^ (now / 4294967296)) >>> 0;
}

/* ---------- the session ---------- */

export interface Session {
  ids: string[];
  /** chosen option per question, null = not answered */
  answers: (number | null)[];
  /** time spent on each question, in ms */
  spentMs: number[];
  index: number;
  startedAt: number;
  /** when the current question was shown */
  shownAt: number;
  /** total time allowed, or null for no timer */
  limitMs: number | null;
  finishedAt: number | null;
  /** true for a "retry wrong answers" round */
  retry: boolean;
}

export const IDLE: Session = { ids: [], answers: [], spentMs: [], index: 0, startedAt: 0, shownAt: 0, limitMs: null, finishedAt: null, retry: false };

export type Action =
  | { type: "start"; ids: string[]; now: number; limitMs: number | null; retry?: boolean }
  | { type: "select"; choice: number }
  | { type: "clear" }
  | { type: "next"; now: number }
  | { type: "prev"; now: number }
  | { type: "goto"; index: number; now: number }
  | { type: "finish"; now: number }
  | { type: "tick"; now: number }
  | { type: "reset" };

/** Add the time since the current question was shown to its total, capped at the time limit. */
function bankTime(s: Session, now: number): Session {
  const end = s.limitMs === null ? now : Math.min(now, s.startedAt + s.limitMs);
  const spent = s.spentMs.slice();
  spent[s.index] = (spent[s.index] ?? 0) + Math.max(0, end - s.shownAt);
  return { ...s, spentMs: spent, shownAt: end };
}

function finish(s: Session, now: number): Session {
  const end = s.limitMs === null ? now : Math.min(now, s.startedAt + s.limitMs);
  return { ...bankTime(s, end), finishedAt: end };
}

const active = (s: Session) => s.ids.length > 0 && s.finishedAt === null;

export function reducer(s: Session, a: Action): Session {
  switch (a.type) {
    case "start":
      if (!a.ids.length) return IDLE;
      return {
        ids: a.ids.slice(),
        answers: a.ids.map(() => null),
        spentMs: a.ids.map(() => 0),
        index: 0,
        startedAt: a.now,
        shownAt: a.now,
        limitMs: a.limitMs && a.limitMs > 0 ? a.limitMs : null,
        finishedAt: null,
        retry: !!a.retry,
      };
    case "reset":
      return IDLE;
    case "select": {
      if (!active(s) || !Number.isInteger(a.choice) || a.choice < 0 || a.choice > 3) return s;
      const answers = s.answers.slice();
      answers[s.index] = a.choice;
      return { ...s, answers };
    }
    case "clear": {
      if (!active(s)) return s;
      const answers = s.answers.slice();
      answers[s.index] = null;
      return { ...s, answers };
    }
    case "next":
      if (!active(s)) return s;
      if (s.index + 1 >= s.ids.length) return finish(s, a.now);
      return { ...bankTime(s, a.now), index: s.index + 1 };
    case "prev":
      if (!active(s) || s.index === 0) return s;
      return { ...bankTime(s, a.now), index: s.index - 1 };
    case "goto":
      if (!active(s) || a.index < 0 || a.index >= s.ids.length || a.index === s.index) return s;
      return { ...bankTime(s, a.now), index: a.index };
    case "finish":
      return active(s) ? finish(s, a.now) : s;
    case "tick":
      if (!active(s) || s.limitMs === null) return s;
      return a.now >= s.startedAt + s.limitMs ? finish(s, a.now) : s;
  }
}

/** Time left in ms, or null without a timer. */
export function remainingMs(s: Session, now: number): number | null {
  if (s.limitMs === null) return null;
  const end = s.finishedAt ?? now;
  return Math.max(0, s.startedAt + s.limitMs - end);
}

/** Time used so far in ms. */
export function elapsedMs(s: Session, now: number): number {
  const end = s.finishedAt ?? now;
  const cap = s.limitMs === null ? end : Math.min(end, s.startedAt + s.limitMs);
  return Math.max(0, cap - s.startedAt);
}

/* ---------- results ---------- */

export interface ItemResult {
  q: Question;
  choice: number | null;
  correct: boolean;
  spentMs: number;
}

export interface GroupScore {
  id: string;
  name: string;
  correct: number;
  total: number;
  percent: number;
}

export interface Result {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percent: number;
  durationMs: number;
  avgMs: number;
  items: ItemResult[];
  byTopic: GroupScore[];
  bySection: GroupScore[];
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);

function group<K extends string>(items: ItemResult[], key: (q: Question) => K, name: (k: K) => string): GroupScore[] {
  const map = new Map<K, { correct: number; total: number }>();
  for (const it of items) {
    const k = key(it.q);
    const g = map.get(k) ?? { correct: 0, total: 0 };
    g.total++;
    if (it.correct) g.correct++;
    map.set(k, g);
  }
  return [...map.entries()]
    .map(([id, g]) => ({ id, name: name(id), correct: g.correct, total: g.total, percent: pct(g.correct, g.total) }))
    .sort((a, b) => a.percent - b.percent || b.total - a.total || a.name.localeCompare(b.name));
}

/** Score a finished (or running) session. Unknown ids are skipped. */
export function scoreSession(s: Session, lookup: (id: string) => Question | undefined = questionById): Result {
  const items: ItemResult[] = [];
  s.ids.forEach((id, i) => {
    const q = lookup(id);
    if (!q) return;
    const choice = s.answers[i] ?? null;
    items.push({ q, choice, correct: choice === q.answer, spentMs: s.spentMs[i] ?? 0 });
  });
  const correct = items.filter((i) => i.correct).length;
  const unanswered = items.filter((i) => i.choice === null).length;
  const durationMs = s.finishedAt !== null ? s.finishedAt - s.startedAt : items.reduce((t, i) => t + i.spentMs, 0);
  return {
    total: items.length,
    correct,
    wrong: items.length - correct - unanswered,
    unanswered,
    percent: pct(correct, items.length),
    durationMs,
    avgMs: items.length ? Math.round(durationMs / items.length) : 0,
    items,
    byTopic: group(items, (q) => q.topic, (k) => topicName(k)),
    bySection: group(items, (q) => q.section, (k) => sectionName(k)),
  };
}

/** Ids of questions answered wrongly or left blank, in test order. */
export function missedIds(r: Result): string[] {
  return r.items.filter((i) => !i.correct).map((i) => i.q.id);
}

/* ---------- history ---------- */

export const HISTORY_MAX = 20;

export interface HistoryEntry {
  /** ISO date-time */
  at: string;
  sections: Section[];
  total: number;
  correct: number;
  percent: number;
  durationMs: number;
  perQuestionSec: number;
  retry: boolean;
}

export function historyEntry(r: Result, s: Session, at: Date): HistoryEntry {
  const sections = [...new Set(r.items.map((i) => i.q.section))];
  const perQuestionSec = s.limitMs !== null && s.ids.length ? Math.round(s.limitMs / s.ids.length / 1000) : 0;
  return { at: at.toISOString(), sections, total: r.total, correct: r.correct, percent: r.percent, durationMs: r.durationMs, perQuestionSec, retry: s.retry };
}

/** Newest first, at most `max` entries. Ignores malformed stored entries. */
export function addHistory(list: unknown, entry: HistoryEntry, max = HISTORY_MAX): HistoryEntry[] {
  const prev = Array.isArray(list) ? (list.filter((e) => e && typeof e === "object" && typeof (e as HistoryEntry).at === "string") as HistoryEntry[]) : [];
  return [entry, ...prev].slice(0, max);
}

/* ---------- formatting ---------- */

/** 0 -> "0:00", 65_000 -> "1:05", 3_725_000 -> "62:05". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** 4_200 -> "4 s", 75_000 -> "1 min 15 s". Rounded to the nearest second. */
export function formatDuration(ms: number): string {
  const s = Math.round(Math.max(0, ms) / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}

const LETTERS = ["1", "2", "3", "4"];

/** Plain-text results: score, topics, then every question with the right answer and explanation. */
export function resultToText(r: Result, at: Date): string {
  const lines = [
    "Aptitude practice results",
    at.toISOString().slice(0, 10),
    "",
    `Score: ${r.correct} of ${r.total} (${r.percent}%)`,
    `Wrong: ${r.wrong}. Not answered: ${r.unanswered}.`,
    `Time: ${formatDuration(r.durationMs)}, about ${formatDuration(r.avgMs)} per question.`,
    "",
    "By topic:",
    ...r.byTopic.map((t) => `- ${t.name}: ${t.correct} of ${t.total} (${t.percent}%)`),
    "",
    "Questions:",
  ];
  r.items.forEach((it, i) => {
    const status = it.correct ? "Correct" : it.choice === null ? "Not answered" : "Wrong";
    lines.push("", `${i + 1}. ${it.q.text.replace(/\n/g, " ")}`, `   ${status}. Time: ${formatDuration(it.spentMs)}.`);
    if (it.choice !== null && !it.correct) lines.push(`   Your answer: ${LETTERS[it.choice]}. ${it.q.options[it.choice]}`);
    lines.push(`   Correct answer: ${LETTERS[it.q.answer]}. ${it.q.options[it.q.answer]}`, `   ${it.q.explanation}`);
  });
  return lines.join("\n") + "\n";
}
