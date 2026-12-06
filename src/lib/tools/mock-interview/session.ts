/**
 * Mock interview session: question selection and a pure reducer for the think / answer / review
 * cycle. Time comes in as `now` from the caller, so the reducer stays pure and testable.
 */
import { QUESTIONS, shuffle, type Question, type TrackId } from "@/lib/tools/interview-questions/data";

export type TrackChoice = TrackId | "mixed";

export interface Settings {
  track: TrackChoice;
  includeCommon: boolean;
  openWithIntro: boolean;
  count: number;
  thinkSec: number;
  answerSec: number;
}

export const DEFAULT_SETTINGS: Settings = {
  track: "mixed",
  includeCommon: true,
  openWithIntro: true,
  count: 5,
  thinkSec: 30,
  answerSec: 120,
};

export const CRITERIA = [
  { key: "clarity", name: "Clarity", line: "Easy to follow, no rambling" },
  { key: "structure", name: "Structure", line: "A clear beginning, middle and end" },
  { key: "example", name: "Example", line: "A specific, real example" },
  { key: "result", name: "Result", line: "An outcome or point that lands" },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];
/** 0 = not rated, 1 = needs work, 2 = okay, 3 = strong */
export type Rating = 0 | 1 | 2 | 3;
export const RATING_NAME: Record<Exclude<Rating, 0>, string> = { 1: "Needs work", 2: "Okay", 3: "Strong" };

export interface AnswerResult {
  questionId: string;
  ratings: Record<CriterionKey, Rating>;
  spokenMs: number;
  audioUrl?: string;
  answered: boolean;
}

const INTRO_ID = "gen-01";
const CLOSING_ID = "gen-19";

/** Pick questions for a session. Uses Math.random: call from an event handler. */
export function pickQuestions(s: Settings): { questions: Question[]; spare: Question[] } {
  const common = QUESTIONS.filter((q) => q.track === "general" || q.track === "behavioural");
  let primary: Question[];
  let secondary: Question[] = [];
  if (s.track === "mixed") {
    primary = common;
  } else if (s.track === "general" || s.track === "behavioural") {
    primary = QUESTIONS.filter((q) => q.track === s.track);
    secondary = s.includeCommon ? common.filter((q) => q.track !== s.track) : [];
  } else {
    primary = QUESTIONS.filter((q) => q.track === s.track);
    secondary = s.includeCommon ? common : [];
  }

  const intro = s.openWithIntro ? QUESTIONS.find((q) => q.id === INTRO_ID) : undefined;
  const without = (list: Question[]) => (intro ? list.filter((q) => q.id !== intro.id) : list);
  const a = shuffle(without(primary));
  const b = shuffle(without(secondary));

  const slots = Math.max(1, s.count - (intro ? 1 : 0));
  const fromB = b.length ? Math.min(b.length, Math.floor(slots * 0.4)) : 0;
  const fromA = Math.min(a.length, slots - fromB);
  const mixed = shuffle([...a.slice(0, fromA), ...b.slice(0, fromB)]);
  // "Do you have any questions for us?" belongs at the end, as in a real interview
  const chosen = [...mixed.filter((q) => q.id !== CLOSING_ID), ...mixed.filter((q) => q.id === CLOSING_ID)];
  const spare = shuffle([...a.slice(fromA), ...b.slice(fromB)]);
  return { questions: intro ? [intro, ...chosen] : chosen, spare };
}

export type Phase = "think" | "answer" | "review";

export interface RunState {
  questions: Question[];
  spare: Question[];
  index: number;
  phase: Phase;
  /** when the current timed phase ends (ms since epoch) */
  endsAt: number;
  remainingMs: number;
  /** remaining time saved while paused, null when running */
  pausedRemaining: number | null;
  answerStartedAt: number;
  pausedTotal: number;
  pausedAt: number | null;
  thinkSec: number;
  answerSec: number;
  results: AnswerResult[];
  done: boolean;
}

export type Action =
  | { type: "start"; questions: Question[]; spare: Question[]; thinkSec: number; answerSec: number; now: number }
  | { type: "tick"; now: number }
  | { type: "next"; now: number }
  | { type: "pause"; now: number }
  | { type: "resume"; now: number }
  | { type: "swap"; now: number }
  | { type: "rate"; index: number; key: CriterionKey; value: Rating }
  | { type: "audio"; index: number; url: string }
  | { type: "end"; now: number }
  | { type: "reset" };

const emptyRatings = (): Record<CriterionKey, Rating> => ({ clarity: 0, structure: 0, example: 0, result: 0 });

export const IDLE: RunState = {
  questions: [],
  spare: [],
  index: 0,
  phase: "think",
  endsAt: 0,
  remainingMs: 0,
  pausedRemaining: null,
  answerStartedAt: 0,
  pausedTotal: 0,
  pausedAt: null,
  thinkSec: 30,
  answerSec: 120,
  results: [],
  done: false,
};

function beginQuestion(s: RunState, index: number, now: number): RunState {
  if (s.thinkSec > 0) {
    return { ...s, index, phase: "think", endsAt: now + s.thinkSec * 1000, remainingMs: s.thinkSec * 1000, pausedRemaining: null, pausedAt: null };
  }
  return beginAnswer({ ...s, index }, now);
}

function beginAnswer(s: RunState, now: number): RunState {
  return {
    ...s,
    phase: "answer",
    endsAt: now + s.answerSec * 1000,
    remainingMs: s.answerSec * 1000,
    pausedRemaining: null,
    answerStartedAt: now,
    pausedTotal: 0,
    pausedAt: null,
  };
}

function finishAnswer(s: RunState, now: number): RunState {
  const pausedNow = s.pausedAt ? now - s.pausedAt : 0;
  const spokenMs = Math.min(s.answerSec * 1000, Math.max(0, now - s.answerStartedAt - s.pausedTotal - pausedNow));
  const results = s.results.slice();
  results[s.index] = { ...(results[s.index] ?? { questionId: s.questions[s.index].id, ratings: emptyRatings() }), spokenMs, answered: true };
  return { ...s, phase: "review", results, pausedRemaining: null, pausedAt: null, remainingMs: 0 };
}

function advance(s: RunState, now: number): RunState {
  if (s.phase === "think") return beginAnswer(s, now);
  if (s.phase === "answer") return finishAnswer(s, now);
  if (s.index + 1 >= s.questions.length) return { ...s, done: true };
  return beginQuestion(s, s.index + 1, now);
}

export function reducer(s: RunState, a: Action): RunState {
  switch (a.type) {
    case "start": {
      const base: RunState = {
        ...IDLE,
        questions: a.questions,
        spare: a.spare,
        thinkSec: a.thinkSec,
        answerSec: a.answerSec,
        results: a.questions.map((q) => ({ questionId: q.id, ratings: emptyRatings(), spokenMs: 0, answered: false })),
      };
      return beginQuestion(base, 0, a.now);
    }
    case "tick": {
      if (s.done || s.phase === "review" || s.pausedRemaining !== null || !s.questions.length) return s;
      const remainingMs = s.endsAt - a.now;
      if (remainingMs <= 0) return advance(s, a.now);
      if (Math.ceil(remainingMs / 1000) === Math.ceil(s.remainingMs / 1000)) return s;
      return { ...s, remainingMs };
    }
    case "next":
      if (s.done || !s.questions.length) return s;
      return advance({ ...s, pausedRemaining: null }, a.now);
    case "pause":
      if (s.phase === "review" || s.pausedRemaining !== null) return s;
      return { ...s, pausedRemaining: Math.max(0, s.endsAt - a.now), pausedAt: a.now };
    case "resume": {
      if (s.pausedRemaining === null) return s;
      const pausedFor = s.pausedAt ? a.now - s.pausedAt : 0;
      return {
        ...s,
        endsAt: a.now + s.pausedRemaining,
        remainingMs: s.pausedRemaining,
        pausedRemaining: null,
        pausedAt: null,
        pausedTotal: s.phase === "answer" ? s.pausedTotal + pausedFor : s.pausedTotal,
      };
    }
    case "swap": {
      if (s.phase !== "think" || !s.spare.length) return s;
      const [nextQ, ...rest] = s.spare;
      const questions = s.questions.slice();
      const old = questions[s.index];
      questions[s.index] = nextQ;
      const results = s.results.slice();
      results[s.index] = { questionId: nextQ.id, ratings: emptyRatings(), spokenMs: 0, answered: false };
      return beginQuestion({ ...s, questions, results, spare: [...rest, old] }, s.index, a.now);
    }
    case "rate": {
      const results = s.results.slice();
      const r = results[a.index];
      if (!r) return s;
      results[a.index] = { ...r, ratings: { ...r.ratings, [a.key]: a.value } };
      return { ...s, results };
    }
    case "audio": {
      const results = s.results.slice();
      const r = results[a.index];
      if (!r) return s;
      results[a.index] = { ...r, audioUrl: a.url };
      return { ...s, results };
    }
    case "reset":
      return IDLE;
    case "end": {
      const finished = s.phase === "answer" ? finishAnswer(s, a.now) : s;
      return { ...finished, done: true };
    }
  }
}

export function score(r: AnswerResult): number {
  return r.ratings.clarity + r.ratings.structure + r.ratings.example + r.ratings.result;
}

export function isRated(r: AnswerResult): boolean {
  return CRITERIA.every((c) => r.ratings[c.key] > 0);
}

/** A question is worth redoing if any part needs work, the total is low, or it was not answered. */
export function needsRedo(r: AnswerResult): boolean {
  if (!r.answered) return true;
  if (CRITERIA.some((c) => r.ratings[c.key] === 1)) return true;
  return isRated(r) && score(r) <= 8;
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}
