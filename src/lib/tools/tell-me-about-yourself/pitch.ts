/**
 * "Tell me about yourself" builder: turns short present / past / future notes into a spoken answer,
 * estimates how long it takes to say, and flags phrases interviewers hear too often.
 * Pure functions, no DOM.
 */
import { countWords } from "@/lib/text/count";

export type Profile = "student" | "switcher" | "experienced";
export type Target = 30 | 60 | 90;

export interface Highlight {
  action: string;
  result: string;
}

export interface PitchInput {
  profile: Profile;
  target: Target;
  /** present: who you are now */
  who: string;
  /** present: what you spend your time on (or, for a switcher, how you are preparing) */
  focus: string;
  /** switcher: what carries over from the old work */
  bridge: string;
  /** experienced: an earlier role worth one line */
  previous: string;
  /** past: one or two highlights with a result */
  highlights: [Highlight, Highlight];
  /** future */
  role: string;
  company: string;
  whyRole: string;
  whyCompany: string;
  /** 90-second version only: what you would like to work on first */
  next: string;
}

/** Speaking pace assumed for the time estimate: a calm interview pace, a little slower than conversation. */
export const WPM = 140;

export const TARGETS: Target[] = [30, 60, 90];

export const PROFILES: { id: Profile; name: string; line: string }[] = [
  { id: "student", name: "Student or fresher", line: "Studying now or graduated in the last year or so" },
  { id: "switcher", name: "Career switcher", line: "Moving from one field or role into another" },
  { id: "experienced", name: "Experienced", line: "Some years of work in the same field" },
];

export type FieldKey = "who" | "focus" | "bridge" | "previous" | "h1" | "h2" | "whyCompany" | "next";

/** Which optional parts each length includes. Who, the first highlight and why this role are always in. */
const PARTS: Record<Target, FieldKey[]> = {
  30: ["who", "bridge", "h1"],
  60: ["who", "focus", "bridge", "previous", "h1", "h2", "whyCompany"],
  90: ["who", "focus", "bridge", "previous", "h1", "h2", "whyCompany", "next"],
};

/** True when a field is used in the answer for this length and profile. */
export function usesField(input: Pick<PitchInput, "target" | "profile">, field: FieldKey): boolean {
  if (field === "bridge" && input.profile !== "switcher") return false;
  if (field === "previous" && input.profile !== "experienced") return false;
  return PARTS[input.target].includes(field);
}

export const EMPTY: PitchInput = {
  profile: "student",
  target: 60,
  who: "",
  focus: "",
  bridge: "",
  previous: "",
  highlights: [
    { action: "", result: "" },
    { action: "", result: "" },
  ],
  role: "",
  company: "",
  whyRole: "",
  whyCompany: "",
  next: "",
};

/** A fresher's notes, clearly the user's to replace. */
export const EXAMPLE: PitchInput = {
  profile: "student",
  target: 60,
  who: "a final-year computer science student at a state engineering college in Nagpur",
  focus: "building small web apps with React and Node.js, mostly for people I know",
  bridge: "",
  previous: "",
  highlights: [
    {
      action: "built a canteen pre-order app with two classmates",
      result: "about 300 students now use it each week, and the lunch queue is shorter",
    },
    {
      action: "did a two-month internship at a local logistics firm, where I automated their daily delivery report",
      result: "cutting the time it takes from two hours to fifteen minutes",
    },
  ],
  role: "Junior Software Developer",
  company: "Kestrel Labs",
  whyRole: "I want to work on a product that real customers depend on every day",
  whyCompany: "you build tools for small shops, and I have seen how much they need simple software",
  next: "learn your codebase by fixing small bugs, then take on a feature end to end",
};

/* ---------- sentence helpers ---------- */

/** One line, single spaces, no trailing full stop or comma. */
export function clean(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|\s)i(?=\s|['’])/g, "$1I")
    .replace(/[.,;:!\s]+$/, "");
}

function cap(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** Lower-case the first letter unless it is "I", an acronym or looks like a name we cannot tell apart. */
function lower(text: string): string {
  const first = text.split(" ")[0];
  if (/^I(?:['’][a-z]+)?$/.test(first)) return text;
  if (first.length > 1 && first === first.toUpperCase()) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** The text already has its own subject ("I built", "We shipped", "My team"), so no "I" is added. */
function hasSubject(text: string): boolean {
  return /^(I|I['’](?:m|ve|d|ll)|my|we|we['’](?:ve|re)|our)\b/i.test(text);
}

/** "built X" -> "I built X"; "I built X" stays. */
function withI(text: string): string {
  return hasSubject(text) ? lower(text) : `I ${lower(text)}`;
}

function sentence(text: string): string {
  const t = clean(text);
  return t ? `${cap(t)}.` : "";
}

/** "who" -> "I'm a final-year student"; full sentences ("I study ...", "My name ...") are kept. */
function whoSentence(who: string): string {
  const t = clean(who);
  if (!t) return "";
  if (hasSubject(t)) return sentence(t);
  if (/^am\b/i.test(t)) return sentence(`I ${lower(t)}`);
  return sentence(`I'm ${lower(t)}`);
}

/** Words that mean the result continues the action's sentence: "…, cutting the time by half." */
const CONTINUES = /^(which|that|and|so|where|while|resulting|cutting|saving|reducing|raising|increasing|improving|helping|leading|bringing|making|growing|getting|winning|earning)\b/i;

function highlightText(h: Highlight, lead: string): string {
  const action = clean(h.action);
  const result = clean(h.result);
  if (!action && !result) return "";
  if (!action) return sentence(result);
  const opening = lead === "also" ? (hasSubject(action) ? sentence(action) : `I also ${lower(action)}.`) : `${lead}, ${withI(action)}.`;
  if (!result) return opening;
  if (CONTINUES.test(result)) return `${opening.slice(0, -1)}, ${lower(result)}.`;
  return `${opening} ${sentence(result)}`;
}

function roleAt(role: string, company: string): string {
  const r = clean(role).replace(/\s+(role|position|job)$/i, "");
  const c = clean(company);
  if (r && c) return `the ${r} role at ${c}`;
  if (r) return `the ${r} role`;
  if (c) return `this role at ${c}`;
  return "this role";
}

function because(text: string): string {
  return lower(clean(text).replace(/^because\s+/i, ""));
}

function futureSentence(input: PitchInput): string {
  const where = roleAt(input.role, input.company);
  const why = because(input.whyRole);
  const named = !!(clean(input.role) || clean(input.company));
  if (input.profile === "student") {
    if (why) return `I'm now looking for my first full-time role, and I'm applying for ${where} because ${why}.`;
    return named ? `I'm now looking for my first full-time role, which is why I'm applying for ${where}.` : "I'm now looking for my first full-time role.";
  }
  if (input.profile === "switcher") {
    if (why) return `I'm applying for ${where} because ${why}.`;
    return named ? `That is why I'm applying for ${where}.` : "";
  }
  if (why) return `Now I'm looking for my next step, and I'm applying for ${where} because ${why}.`;
  return named ? `Now I'm looking for my next step, which is why I'm applying for ${where}.` : "";
}

/* ---------- the answer ---------- */

/** Build the spoken answer: three short paragraphs (now, before, next). Empty fields are skipped. */
export function buildAnswer(input: PitchInput): string {
  const on = (f: FieldKey) => usesField(input, f);
  const present: string[] = [];
  const past: string[] = [];
  const future: string[] = [];

  present.push(whoSentence(input.who));
  const bridge = clean(input.bridge);
  if (on("bridge") && bridge) present.push(hasSubject(bridge) ? sentence(bridge) : `That work taught me ${lower(bridge)}.`);
  const focus = clean(input.focus);
  if (on("focus") && focus) {
    if (hasSubject(focus)) present.push(sentence(focus));
    else if (input.profile === "switcher") present.push(`To prepare for this move, I've been ${lower(focus)}.`);
    else if (input.profile === "experienced") present.push(`Most of my work is ${lower(focus)}.`);
    else present.push(`Most of my time goes into ${lower(focus)}.`);
  }

  const previous = clean(input.previous);
  if (on("previous") && previous) past.push(hasSubject(previous) ? sentence(previous) : `Before that, ${withI(previous)}.`);
  const [h1, h2] = input.highlights;
  const first = highlightText(h1, "Recently");
  past.push(first);
  if (on("h2")) past.push(first ? highlightText(h2, "also") : highlightText(h2, "Recently"));

  future.push(futureSentence(input));
  const whyCompany = because(input.whyCompany);
  if (on("whyCompany") && whyCompany) {
    const c = clean(input.company);
    future.push(`${c ? cap(c) : "Your team"} stands out to me because ${whyCompany}.`);
  }
  const next = clean(input.next);
  if (on("next") && next) future.push(hasSubject(next) ? sentence(next) : `In the first few months, I'd like to ${lower(next.replace(/^to\s+/i, ""))}.`);

  return [present, past, future]
    .map((p) => p.filter(Boolean).join(" "))
    .filter(Boolean)
    .join("\n\n");
}

/* ---------- timing ---------- */

export interface Estimate {
  words: number;
  seconds: number;
}

/** Word count and speaking time in whole seconds at `wpm` words per minute. */
export function estimate(text: string, wpm = WPM): Estimate {
  const words = countWords(text);
  return { words, seconds: Math.round((words / wpm) * 60) };
}

/** Words that fit the target at the assumed pace: 30 s = 70, 60 s = 140, 90 s = 210 at 140 wpm. */
export function targetWords(target: Target, wpm = WPM): number {
  return Math.round((wpm * target) / 60);
}

export type LengthLevel = "empty" | "short" | "ok" | "long";

export interface LengthStatus {
  level: LengthLevel;
  message: string;
}

/** Long means more than 15% over the target; short means under 60% of it. */
export function lengthStatus(e: Estimate, target: Target, wpm = WPM): LengthStatus {
  if (e.words === 0) return { level: "empty", message: "Fill in a few fields to see your answer." };
  const goal = targetWords(target, wpm);
  if (e.seconds > target * 1.15) {
    const cut = e.words - goal;
    return {
      level: "long",
      message: `About ${formatSeconds(e.seconds)} to say: longer than your ${target}-second target. Cut about ${cut} ${cut === 1 ? "word" : "words"}, or pick a longer target.`,
    };
  }
  if (e.seconds < target * 0.6) {
    return { level: "short", message: `About ${formatSeconds(e.seconds)} to say. You have room for one more detail or result.` };
  }
  return { level: "ok", message: `About ${formatSeconds(e.seconds)} to say, close to your ${target}-second target.` };
}

/** 45 -> "45 seconds", 75 -> "1 min 15 s". */
export function formatSeconds(s: number): string {
  if (s < 60) return `${s} ${s === 1 ? "second" : "seconds"}`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}

/** 0 -> "0:00", 65_000 -> "1:05". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/* ---------- weak phrases ---------- */

interface WeakRule {
  id: string;
  pattern: RegExp;
  why: string;
  better: string;
  /** skip the flag when the same sentence carries a number (evidence) */
  okWithNumber?: boolean;
}

const WEAK: WeakRule[] = [
  {
    id: "hardworking",
    pattern: /\bhard[\s-]?working\b|\bhard worker\b/i,
    why: "Everyone says it, so it is easy to forget.",
    better: "Show it: \"I finished the project two weeks early while studying for exams.\"",
    okWithNumber: true,
  },
  {
    id: "passionate",
    pattern: /\bpassionate\b|\bpassion for\b/i,
    why: "A feeling, not a fact. The interviewer cannot check it.",
    better: "Say what you did about it: \"I've built three apps in my spare time.\"",
  },
  {
    id: "team-player",
    pattern: /\bteam[\s-]player\b/i,
    why: "A label with nothing behind it.",
    better: "Name a team result and your part: \"I wrote the backend while two friends did the design.\"",
  },
  {
    id: "quick-learner",
    pattern: /\b(quick|fast|eager)[\s-]learner\b|\blearn(s)? (things )?quickly\b/i,
    why: "A claim without proof.",
    better: "Give one thing you learned and how fast: \"I learned SQL in four weeks to finish my internship project.\"",
    okWithNumber: true,
  },
  {
    id: "detail-oriented",
    pattern: /\bdetail[\s-]oriented\b|\battention to detail\b/i,
    why: "A common resume (CV) phrase that says little when spoken.",
    better: "Name a mistake you caught or a check you set up.",
    okWithNumber: true,
  },
  {
    id: "self-motivated",
    pattern: /\bself[\s-]motivated\b|\bgo[\s-]getter\b|\bself[\s-]starter\b/i,
    why: "Sounds like a template.",
    better: "Mention something you started without being asked.",
    okWithNumber: true,
  },
  {
    id: "results-driven",
    pattern: /\bresults?[\s-](driven|oriented)\b|\bdynamic (individual|person|professional)\b|\bsynergy\b|\bthink outside the box\b/i,
    why: "Business buzzwords make the answer sound copied.",
    better: "Replace the word with the result itself.",
  },
  {
    id: "perfectionist",
    pattern: /\bperfectionist\b/i,
    why: "Heard so often that it can sound rehearsed.",
    better: "Talk about the standard you hold yourself to with one example.",
  },
  {
    id: "communication",
    pattern: /\b(good|great|excellent|strong) communication( skills)?\b|\bpeople person\b/i,
    why: "Every candidate claims it.",
    better: "Name a time you explained something to someone: a client, a class, a team.",
  },
  {
    id: "grow",
    pattern: /\b(learn and grow|grow with the (company|organi[sz]ation)|growth of the (company|organi[sz]ation)|challenging (role|environment|position|job)|any opportunity)\b/i,
    why: "It is about what you get, and it fits every company.",
    better: "Say what you would work on and what you would bring.",
  },
  {
    id: "childhood",
    pattern: /\bsince (my )?childhood\b|\bsince I was (a child|young|little)\b|\balways wanted to\b/i,
    why: "Starting from childhood uses time on the oldest part of your story.",
    better: "Start from something recent and real.",
  },
  {
    id: "family",
    pattern: /\bmy (father|mother|parents|family)\b/i,
    why: "Family details rarely belong in this answer.",
    better: "Keep to your study, work and what you want next.",
  },
  {
    id: "hobbies",
    pattern: /\bmy hobbies\b|\bin my free time I (like|enjoy|love)\b/i,
    why: "Hobbies take time unless they connect to the role.",
    better: "Keep one only if it shows a skill the job needs.",
  },
  {
    id: "honestly",
    pattern: /\b(to be honest|honestly|basically|actually)\b/i,
    why: "Filler words make the answer sound less sure.",
    better: "Delete the word; the sentence works without it.",
  },
];

export interface WeakFinding {
  id: string;
  /** the words found, as written */
  phrase: string;
  /** the sentence they are in */
  sentence: string;
  why: string;
  better: string;
}

/** Split into sentences without breaking on decimals ("2.5") or common abbreviations. */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“'‘(])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Phrases interviewers hear too often, each with a short alternative. One finding per rule. */
export function findWeakPhrases(text: string): WeakFinding[] {
  const out: WeakFinding[] = [];
  const sentences = splitSentences(text);
  for (const rule of WEAK) {
    for (const s of sentences) {
      const m = s.match(rule.pattern);
      if (!m) continue;
      if (rule.okWithNumber && /\d/.test(s)) continue;
      out.push({ id: rule.id, phrase: m[0], sentence: s, why: rule.why, better: rule.better });
      break;
    }
  }
  return out;
}

/* ---------- structure check ---------- */

export interface CheckItem {
  id: string;
  ok: boolean;
  label: string;
}

/** The parts a strong answer has, checked against the fields (not the edited text). */
export function structureCheck(input: PitchInput): CheckItem[] {
  const [h1, h2] = input.highlights;
  const highlights = [h1, ...(usesField(input, "h2") ? [h2] : [])].filter((h) => clean(h.action));
  const results = highlights.map((h) => clean(h.result));
  return [
    { id: "who", ok: !!clean(input.who), label: "Says who you are now" },
    { id: "highlight", ok: highlights.length > 0, label: "Has at least one highlight from your study or work" },
    { id: "result", ok: highlights.length > 0 && results.every(Boolean), label: "Each highlight ends with a result" },
    { id: "number", ok: results.some((r) => /\d/.test(r) || /\b(one|two|three|four|five|six|seven|eight|nine|ten|twenty|hundred|thousand|lakh|half|halved|doubled?|tripled?|twice|percent)\b/i.test(r)), label: "A result includes a number" },
    { id: "why", ok: !!clean(input.whyRole), label: "Says why this role" },
  ];
}

/** Plain-text file for download: the answer and a line on its length. */
export function answerToText(answer: string, target: Target, wpm = WPM): string {
  const e = estimate(answer, wpm);
  return `Tell me about yourself\n\n${answer.trim()}\n\n---\n${e.words} words, about ${formatSeconds(e.seconds)} at ${wpm} words per minute. Target: ${target} seconds.\n`;
}
