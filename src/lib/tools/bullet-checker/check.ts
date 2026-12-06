/**
 * Resume bullet checker. Each bullet is scored on seven rule-based checks, with a specific fix for
 * each one that fails, and a rewrite template with placeholders. It never invents numbers.
 *
 * Points: action verb 25, number or scale 20, result 15, length 15, weak phrases 10,
 * first person 10, buzzwords 5. A check that passes earns its points, a partial pass earns half.
 */
import { stripBullet, wordCount, normalizeText } from "@/lib/text";
import { verbInfo, pickerVerbs, pickerVerbsPresent } from "./verbs";
import type { VerbCategory } from "./verbs";

export type Tense = "past" | "present";
export type Status = "ok" | "warn" | "bad";

export interface BulletCheck {
  id: "verb" | "number" | "result" | "length" | "weak" | "person" | "buzz" | "period";
  label: string;
  status: Status;
  /** what we saw and how to fix it */
  message: string;
  points: number;
  max: number;
}

export interface BulletResult {
  text: string;
  score: number;
  words: number;
  checks: BulletCheck[];
  /** the bullet reshaped, with [placeholders] for what only you know; null when it needs no rewrite */
  template: string | null;
}

const WEIGHTS = { verb: 25, number: 20, result: 15, length: 15, weak: 10, person: 10, buzz: 5 } as const;

const WEAK_STARTS: Record<string, string> = {
  responsible: "\"Responsible for\" lists a duty, not what you did.",
  worked: "\"Worked on\" hides what you actually did.",
  helped: "\"Helped\" undersells your part. Say what you did yourself.",
  assisted: "\"Assisted\" undersells your part. Say what you did yourself.",
  participated: "\"Participated in\" says you were there, not what you did.",
  involved: "\"Involved in\" says you were there, not what you did.",
  tasked: "\"Tasked with\" lists a duty, not a result.",
  duties: "A list of duties does not show results.",
  was: "Starting with \"was\" makes the sentence passive.",
  were: "Starting with \"were\" makes the sentence passive.",
  did: "\"Did\" is vague. Name the action.",
  got: "\"Got\" is vague. Name the action.",
  used: "\"Used\" names a tool, not an achievement. Lead with what you made or changed.",
  utilized: "\"Utilized\" names a tool, not an achievement. Lead with what you made or changed.",
  utilised: "\"Utilised\" names a tool, not an achievement. Lead with what you made or changed.",
  handled: "\"Handled\" is vague. Say what you did with it.",
  contributed: "\"Contributed to\" blurs your part. Say what you did yourself.",
  in: "Start with the action, not the setting.",
  as: "Start with the action, not your title.",
  i: "Drop \"I\" and start with the action verb.",
  my: "Start with the action verb, not \"my\".",
  the: "Start with the action verb.",
  a: "Start with the action verb.",
  an: "Start with the action verb.",
  successfully: "\"Successfully\" adds nothing. Start with the verb.",
};

const WEAK_PHRASES: [RegExp, string][] = [
  [/\bresponsible for\b/i, "responsible for"],
  [/\bworked on\b/i, "worked on"],
  [/\bhelped( to)?\b/i, "helped"],
  [/\bassisted( with| in)?\b/i, "assisted"],
  [/\bvarious\b/i, "various"],
  [/\betc\.?(?=\s|$)/i, "etc."],
  [/\band so on\b/i, "and so on"],
  [/\bduties included\b/i, "duties included"],
  [/\btasked with\b/i, "tasked with"],
  [/\bin charge of\b/i, "in charge of"],
  [/\binvolved in\b/i, "involved in"],
  [/\bparticipated in\b/i, "participated in"],
  [/\b(?:a lot of|lots of)\b/i, "a lot of"],
  [/\bstuff\b|\bthings\b/i, "things"],
  [/\bsuccessfully\b/i, "successfully"],
  [/\b(?:tried|attempted) to\b/i, "tried to"],
  [/\bfamiliar with\b|\bexposure to\b|\bbasic knowledge of\b/i, "familiar with"],
  [/\bmany\b|\bseveral\b|\bnumerous\b/i, "many / several"],
];

const BUZZWORDS = /\b(?:synerg(?:y|ies|ize|ise)|go-getter|team player|hard[- ]?working|detail[- ]oriented|results?[- ](?:driven|oriented)|dynamic|passionate|think(?:ing)? outside the box|out[- ]of[- ]the[- ]box|rock ?star|ninja|guru|self[- ]starter|proactive(?:ly)?|highly motivated|best[- ]in[- ]class|world[- ]class|cutting[- ]edge|value[- ]add(?:ed)?|game[- ]chang(?:er|ing)|seamless(?:ly)?|robust|innovative|proven track record|track record of success|wear(?:ing)? many hats|go[- ]above and beyond|leverag(?:e|ed|ing))\b/gi;

const NUMBER_WORDS = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|hundreds|thousand|thousands|million|millions|billion|dozen|dozens|double[ds]?|tripled?|twice|half|halved)\b/i;
const HAS_DIGIT = /\d|[%$£€₹¥]/;
const PLACEHOLDER = /\[[^\]]+\]/;

const RESULT_RE = /\b(?:result(?:ing|ed)? in|leading to|led to|which (?:\w+ )?(?:increased|reduced|cut|saved|improved|grew|raised|helped|lowered|boosted|enabled)|so that|enabling|allowing|saving|cutting|reducing|increasing|improving|boosting|growing|raising|lowering|achieving|earning|winning|generating|bringing in|contributing to|helping \w+|by \d|by \[|to \d|to \[|from \S+ to \S+|up from|down from|(?:increase|decrease|reduction|improvement|growth|savings?|rise|drop) (?:of|in)|on time|under budget|ahead of schedule)\b/i;

const IMPROVE_STARTS = new Set(["improve", "increase", "reduce", "cut", "grow", "streamline", "optimise", "optimize", "accelerate", "boost", "expand", "raise", "save", "lower", "eliminate", "double", "triple", "shorten", "speed", "exceed", "surpass", "win", "earn", "achieve"]);

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function firstWord(s: string): string {
  const m = s.match(/^[\p{L}']+/u);
  return m ? m[0] : "";
}

function suggestVerbs(tense: Tense, cats: VerbCategory[] = ["lead", "build", "improve"]): string {
  const pick = (c: VerbCategory) => (tense === "past" ? pickerVerbs(c) : pickerVerbsPresent(c)).slice(0, 2);
  return [...new Set(cats.flatMap(pick))].slice(0, 5).join(", ");
}

function pts(status: Status, max: number): number {
  return status === "ok" ? max : status === "warn" ? max / 2 : 0;
}

/** Reshape a bullet into a template with placeholders. Never adds a number of its own. */
export function rewriteTemplate(raw: string, tense: Tense, hasNumber: boolean, hasResult: boolean): string {
  let s = stripBullet(normalizeText(raw)).replace(/[.;]\s*$/, "").trim();
  s = s.replace(/^(?:I|We)\s+/, "");
  s = s.replace(/\b(?:various|successfully|etc\.?)\s*/gi, "").replace(/\s{2,}/g, " ").trim();
  const lead = /^(?:was |were )?(?:responsible for|in charge of|tasked with|duties included|involved in|participated in|worked on|worked with|helped(?: to| with| out with| in)?|assisted(?: with| in)?|contributed to|handled)\s+/i;
  let replacedLead = false;
  if (lead.test(s)) {
    s = s.replace(lead, "");
    replacedLead = true;
  }
  const fw = firstWord(s);
  const info = verbInfo(fw);
  if (info) {
    const verb = tense === "past" ? info.past : info.base;
    s = cap(verb) + s.slice(fw.length);
  } else if (replacedLead || !fw || !/ed$/i.test(fw)) {
    s = `[Action verb] ${s.charAt(0).toLowerCase()}${s.slice(1)}`;
  } else {
    s = cap(s);
  }
  if (!hasNumber) s += " for [how many people, users or items]";
  if (!hasResult) s += ", [result: what changed, e.g. time saved or % growth]";
  return s.trim();
}

/** Check one bullet. `periodStyle` is the style most bullets use (for the consistency note). */
export function checkBullet(raw: string, tense: Tense = "past", periodStyle: "period" | "none" | null = null): BulletResult {
  const text = stripBullet(normalizeText(raw));
  const words = wordCount(text);
  const checks: BulletCheck[] = [];

  // 1. action verb
  const fw = firstWord(text);
  const lower = fw.toLowerCase();
  const info = verbInfo(fw);
  let verb: BulletCheck;
  if (!fw) {
    verb = { id: "verb", label: "Action verb", status: "bad", message: `Start with an action verb, for example ${suggestVerbs(tense)}.`, points: 0, max: WEIGHTS.verb };
  } else if (lower in WEAK_STARTS) {
    verb = { id: "verb", label: "Action verb", status: "bad", message: `${WEAK_STARTS[lower]} Try ${suggestVerbs(tense)}.`, points: 0, max: WEIGHTS.verb };
  } else if (info) {
    if (tense === "past" && info.form !== "past") {
      verb = { id: "verb", label: "Action verb", status: "warn", message: `"${fw}" is a good verb; use past tense for a past role: "${cap(info.past)}".`, points: 0, max: WEIGHTS.verb };
    } else if (info.form === "ing") {
      verb = { id: "verb", label: "Action verb", status: "warn", message: `Start with "${cap(tense === "past" ? info.past : info.base)}" rather than "${fw}".`, points: 0, max: WEIGHTS.verb };
    } else if (tense === "present" && info.form === "third") {
      verb = { id: "verb", label: "Action verb", status: "warn", message: `Use "${cap(info.base)}" (no -s), like the other bullets for a current role.`, points: 0, max: WEIGHTS.verb };
    } else {
      verb = { id: "verb", label: "Action verb", status: "ok", message: `Starts with "${fw}".`, points: 0, max: WEIGHTS.verb };
    }
  } else if (/ed$/i.test(fw) && fw.length > 4) {
    verb = { id: "verb", label: "Action verb", status: "ok", message: `Starts with "${fw}".`, points: 0, max: WEIGHTS.verb };
  } else if (/ing$/i.test(fw) && fw.length > 5) {
    verb = { id: "verb", label: "Action verb", status: "warn", message: `Start with a verb in ${tense} tense rather than "${fw}".`, points: 0, max: WEIGHTS.verb };
  } else {
    verb = { id: "verb", label: "Action verb", status: "bad", message: `"${fw}" is not an action verb. Start with what you did: ${suggestVerbs(tense)}.`, points: 0, max: WEIGHTS.verb };
  }
  checks.push(verb);

  // 2. number / scale
  const hasDigit = HAS_DIGIT.test(text) || PLACEHOLDER.test(text);
  const hasWordNum = NUMBER_WORDS.test(text);
  checks.push({
    id: "number",
    label: "Number or scale",
    status: hasDigit ? "ok" : hasWordNum ? "ok" : "bad",
    message: hasDigit || hasWordNum
      ? "Has a number."
      : "Add a number you can stand behind: how many (people, users, items), how much (money, %), or how often. If you don't know exactly, use a fair estimate with \"about\" or \"over\".",
    points: 0,
    max: WEIGHTS.number,
  });
  const hasNumber = hasDigit || hasWordNum;

  // 3. result
  const improveStart = info ? IMPROVE_STARTS.has(info.base) : false;
  const hasResult = RESULT_RE.test(text) || (improveStart && hasNumber);
  checks.push({
    id: "result",
    label: "Result or impact",
    status: hasResult ? "ok" : hasNumber ? "warn" : "bad",
    message: hasResult
      ? "Shows a result."
      : "Say what changed because of your work: \"..., cutting wait times by [number]%\" or \"..., used by [number] students\".",
    points: 0,
    max: WEIGHTS.result,
  });

  // 4. length
  const lenStatus: Status = words >= 8 && words <= 30 ? "ok" : (words >= 5 && words < 8) || (words > 30 && words <= 40) ? "warn" : "bad";
  checks.push({
    id: "length",
    label: "Length",
    status: lenStatus,
    message:
      lenStatus === "ok"
        ? `${words} words.`
        : words < 8
          ? `${words} words: too short to show what you did and why it mattered. Aim for 8 to 30.`
          : `${words} words: long. Keep one idea per bullet and aim for 8 to 30 words (about two lines).`,
    points: 0,
    max: WEIGHTS.length,
  });

  // 5. weak phrases
  const weak = WEAK_PHRASES.filter(([re]) => re.test(text)).map(([, label]) => label);
  checks.push({
    id: "weak",
    label: "Weak phrases",
    status: weak.length === 0 ? "ok" : weak.length === 1 ? "warn" : "bad",
    message: weak.length ? `Cut or replace: ${weak.map((w) => `"${w}"`).join(", ")}. Be specific instead.` : "None found.",
    points: 0,
    max: WEIGHTS.weak,
  });

  // 6. first person
  const firstPerson = /\b(?:I|me|my|mine|myself)\b/.test(text) || /^i\b/i.test(text);
  const plural = /\b(?:we|our|us)\b/i.test(text);
  checks.push({
    id: "person",
    label: "No first person",
    status: firstPerson ? "bad" : plural ? "warn" : "ok",
    message: firstPerson
      ? "Drop \"I\", \"me\" and \"my\". Resume bullets leave the subject out."
      : plural
        ? "\"We\" or \"our\" hides your part. Say what you did, and mention the team size if useful."
        : "None found.",
    points: 0,
    max: WEIGHTS.person,
  });

  // 7. buzzwords
  BUZZWORDS.lastIndex = 0;
  const buzz = [...new Set((text.match(BUZZWORDS) ?? []).map((b) => b.toLowerCase()))];
  checks.push({
    id: "buzz",
    label: "Buzzwords",
    status: buzz.length ? "warn" : "ok",
    message: buzz.length ? `Replace ${buzz.map((b) => `"${b}"`).join(", ")} with what you did and the evidence.` : "None found.",
    points: 0,
    max: WEIGHTS.buzz,
  });

  for (const c of checks) c.points = pts(c.status, c.max);
  const score = Math.round(checks.reduce((s, c) => s + c.points, 0));

  // period consistency (not scored)
  const endsWithPeriod = /\.\s*$/.test(text);
  if (periodStyle && ((periodStyle === "period") !== endsWithPeriod)) {
    checks.push({
      id: "period",
      label: "Ending",
      status: "warn",
      message: periodStyle === "period" ? "Most of your bullets end with a full stop; add one here." : "Most of your bullets have no full stop at the end; remove it here.",
      points: 0,
      max: 0,
    });
  }

  // a rewrite helps when the verb, the number or the result is missing, or weak phrases crowd it
  const needsRewrite = checks.some((c) => (c.id === "verb" || c.id === "number" || c.id === "result" || c.id === "person") && c.status === "bad") || weak.length > 0 || verb.status === "warn";
  const resultBad = checks.find((c) => c.id === "result")?.status === "bad";
  return { text, score, words, checks, template: needsRewrite ? rewriteTemplate(text, tense, hasNumber, !resultBad) : null };
}

/** Split pasted text into bullets: one per non-empty line. Headings and dates are skipped. */
export function splitBullets(text: string): string[] {
  return normalizeText(text)
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && stripBullet(l).length > 0)
    .filter((l) => {
      const s = stripBullet(l);
      // skip lines that are only a heading or a date range
      return !(s.split(/\s+/).length <= 3 && /:$/.test(s)) && !/^[\p{L}.]+\s+\d{4}\s*[-–]\s*(?:[\p{L}.]+\s+)?(?:\d{4}|present)$/iu.test(s);
    });
}

/** Check a list of bullets together (period consistency needs the whole list). */
export function checkBullets(text: string, tense: Tense): BulletResult[] {
  const bullets = splitBullets(text);
  const withPeriod = bullets.filter((b) => /\.\s*$/.test(b)).length;
  const without = bullets.length - withPeriod;
  // only mixed lists get a note; a tie leans to no full stops
  const style = withPeriod > 0 && without > 0 ? (withPeriod > without ? "period" : "none") : null;
  return bullets.map((b) => checkBullet(b, tense, style));
}

export function scoreLabel(score: number): { label: string; tone: Status } {
  if (score >= 80) return { label: "Strong", tone: "ok" };
  if (score >= 55) return { label: "Needs work", tone: "warn" };
  return { label: "Weak", tone: "bad" };
}

export function bulletsReport(results: BulletResult[], tense: Tense): string {
  const out: string[] = [`Resume bullet check (${tense === "past" ? "past role, past tense" : "current role, present tense"})`, ""];
  results.forEach((r, i) => {
    out.push(`${i + 1}. ${r.text}`);
    out.push(`   Score: ${r.score} / 100 (${scoreLabel(r.score).label})`);
    for (const c of r.checks) if (c.status !== "ok") out.push(`   - ${c.label}: ${c.message}`);
    if (r.template) out.push(`   Template: ${r.template}`);
    out.push("");
  });
  out.push("Fill the [placeholders] with real numbers only.");
  return out.join("\n");
}
