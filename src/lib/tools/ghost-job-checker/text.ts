/**
 * Ghost job checker, part two: rule-based signs in a pasted job description that a post may not be
 * for a role someone is actively hiring for (a talent pool, an evergreen post, a vague placeholder).
 * Deterministic, no network. Each sign is a reason to ask, never proof.
 */

export type Strength = 1 | 2;

export interface Check {
  id: string;
  /** the sign, when found ("No pay stated") */
  title: string;
  /** the check passed ("Pay is stated") */
  okTitle: string;
  found: boolean;
  /** 2 = warning sign, 1 = light sign */
  strength: Strength;
  why: string;
  /** quotes from the text */
  evidence: string[];
}

export interface TextResult {
  checks: Check[];
  /** signs found, strongest first */
  signs: Check[];
  warnings: number;
  light: number;
  wordCount: number;
}

export const STRENGTH_NAME: Record<Strength, string> = { 2: "Warning sign", 1: "Light sign" };

/* ------------------------------------------------------------------ text helpers */

function snippet(text: string, index: number, length: number): string {
  const pad = 40;
  let start = Math.max(0, index - pad);
  let end = Math.min(text.length, index + length + pad);
  if (start > 0) {
    const sp = text.indexOf(" ", start);
    if (sp > -1 && sp < index) start = sp + 1;
  }
  if (end < text.length) {
    const sp = text.lastIndexOf(" ", end);
    if (sp > index + length) end = sp;
  }
  const s = text.slice(start, end).replace(/\s+/g, " ").trim();
  return `${start > 0 ? "…" : ""}${s}${end < text.length ? "…" : ""}`;
}

const withG = (re: RegExp) => new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);

/** Up to `max` quotes around the matches of the patterns, in text order, without overlaps. */
function quotes(text: string, patterns: RegExp[], max = 2): string[] {
  const hits: { index: number; length: number }[] = [];
  for (const p of patterns) {
    for (const m of text.matchAll(withG(p))) if (m[0]) hits.push({ index: m.index ?? 0, length: m[0].length });
  }
  return fromHits(text, hits, max);
}

/** Quotes for match positions, in text order, skipping matches inside an earlier quote. */
function fromHits(text: string, hits: { index: number; length: number }[], max: number): string[] {
  hits.sort((a, b) => a.index - b.index);
  const out: string[] = [];
  let lastEnd = -1;
  for (const h of hits) {
    if (h.index < lastEnd) continue;
    out.push(snippet(text, h.index, h.length));
    lastEnd = h.index + h.length + 40;
    if (out.length >= max) break;
  }
  return out;
}

const any = (text: string, patterns: RegExp[]) => patterns.some((p) => p.test(text));
const count = (text: string, patterns: RegExp[]) => patterns.reduce((n, p) => n + (text.match(withG(p))?.length ?? 0), 0);

/* ------------------------------------------------------------------ patterns */

const PAY = [
  /(?:[$€£₹¥]|\b(?:usd|eur|gbp|inr|cad|aud|sgd|chf|nzd|aed|rs\.?)\s?)\s?\d/i,
  /\b\d[\d,.]*\s?(?:k|lpa|lakhs?|crore|per\s+(?:hour|annum|year|month|week)|\/\s?(?:hr|hour|yr|year|month|mo|annum))\b/i,
  /\b(?:salary|pay|compensation|stipend|ctc|wage|base)\b[^.\n]{0,40}\d/i,
];
const VAGUE_PAY = [/\b(?:competitive|attractive|market[- ]rate|negotiable|commensurate)\s+(?:salary|pay|compensation|package|remuneration)\b/i, /\bsalary\s*:\s*(?:negotiable|tbd|doe|competitive)\b/i];

const TEAM_NAMES =
  "engineering|software|data|analytics|design|product|marketing|growth|sales|finance|accounting|operations|ops|platform|infrastructure|security|research|support|customer success|people|hr|talent|legal|mobile|frontend|front-end|backend|back-end|payments|risk|compliance|brand|content|editorial|supply chain|logistics|procurement|clinical|quality|it|devops|machine learning|ml|ai";
const TEAM = [
  /\breport(?:s|ing)?\s+(?:directly\s+)?(?:in)?to\s+(?:the|our|a)?\s*[\w-]/i,
  /\bhiring manager\b/i,
  /\b(?:your|the)\s+(?:line\s+)?manager\s+(?:is|will be)\b/i,
  new RegExp(`\\b(?:the|our|a|this)\\s+(?:${TEAM_NAMES})(?:\\s+[\\w-]+)?\\s+(?:team|group|department|squad|org)\\b`, "i"),
  /\b(?:[Jj]oin(?:ing)?|[Ii]n|[Oo]n|[Ww]ithin)\s+(?:the|our)\s+[A-Z][\w&-]*(?:\s+[A-Z][\w&-]*){0,3}\s+(?:team|group|department)\b/,
  /\bteam of \d+\b/i,
];

const POOL = [
  /\btalent (?:pool|community|network|pipeline|bank)\b/i,
  /\balways (?:hiring|looking|on the lookout|accepting|interested in)\b/i,
  /\bfuture (?:opportunit\w*|openings?|roles?|vacanc\w*|positions?|needs|hiring)\b/i,
  /\b(?:no|not an?|isn['’]t an?|is not an?)\s+(?:current|active|immediate|open|specific)\s+(?:opening|vacancy|position|role|job)\b/i,
  /\b(?:general|speculative|open|unsolicited)\s+applications?\b/i,
  /\bkeep (?:your )?(?:cv|resume|résumé|details|profile|application|it) on (?:file|record)\b/i,
  /\b(?:cv|resume|résumé|profile|details|application) (?:will be )?(?:kept|held|stored) on (?:file|record)\b/i,
  /\b(?:we|we['’]ll|we will)\s+(?:will\s+)?(?:contact|reach out to|get in touch with|be in touch with)\s+you\s+(?:when|if|once|as soon as)\s+(?:a|an|the)?\s*(?:suitable|relevant|matching|new)?\s*(?:role|position|opening|vacancy|opportunity)/i,
  /\b(?:expression|register(?:ing)?) (?:of|your) interest\b/i,
];

const EVERGREEN = [
  /\bevergreen\b/i,
  /\b(?:ongoing|continuous|continual|year[- ]round|rolling)\s+(?:hiring|recruit\w*|requisition|need)\b/i,
  /\bpipeline\s+(?:role|requisition|position|req|posting|opening)\b/i,
  /\b(?:hire|hiring|recruit\w*|fill\w*)\b[^.\n]{0,40}\bon an? (?:ongoing|continuous|continual|year[- ]round) basis\b/i,
  /\b(?:hire|hiring|recruit\w*)\b[^.\n]{0,30}\b(?:year[- ]round|all year)\b/i,
  /\bmultiple (?:openings|positions|vacancies|roles) (?:across|in) (?:various|multiple|several|all)\b/i,
  /\bbench\s+(?:position|role|hiring)\b/i,
];

const APPLY_EVEN_IF = [
  /\beven if (?:you )?(?:don['’]t|do not|can['’]t|cannot) (?:see|find) (?:a|an|the)?\s*(?:right |suitable |relevant |matching |current |open )?(?:role|position|opening|job|vacancy|match)/i,
  /\beven if (?:there (?:is|are|isn['’]t|aren['’]t) (?:no|not|currently no)|we (?:don['’]t|do not) (?:currently )?have) (?:an? )?(?:current |open |suitable |relevant )?(?:role|position|opening|vacanc\w*|job)/i,
  /\b(?:don['’]t|do not|can['’]t|cannot) (?:see|find) (?:a|an|the) (?:right |suitable |relevant |matching )?(?:role|position|opening|vacancy|job)[^.\n]{0,40}\b(?:apply|send|submit|share)\b/i,
];

const GENERIC = [
  /\bother (?:duties|tasks|responsibilities)(?: as)? (?:assigned|required|needed)\b/i,
  /\bduties as (?:assigned|required|needed)\b/i,
  /\bvarious (?:tasks|duties|projects|activities|responsibilities)\b/i,
  /\bad[- ]hoc (?:tasks|duties|projects|requests)\b/i,
  /\bwear(?:ing)? (?:many|multiple) hats\b/i,
  /\bfast[- ]paced\b/i,
  /\bdynamic (?:environment|team|company|workplace)\b/i,
  /\bself[- ]starter\b/i,
  /\bteam player\b/i,
  /\bgo[- ]getter\b/i,
  /\b(?:rock ?star|ninja|guru)\b/i,
  /\bhit the ground running\b/i,
  /\bexcellent (?:communication|interpersonal) skills\b/i,
  /\bpassion(?:ate)? (?:for|about) (?:excellence|success|growth)\b/i,
  /\bsupport (?:the|our) (?:team|business)(?: as needed| in various)?\b/i,
];

const LOCATION = [
  /\b(?:remote|hybrid|on[- ]?site|in[- ]office|in the office|office[- ]based|work from home|wfh|located in|based (?:in|at|out of)|location|relocat\w*|headquarters|hq|commut\w*|days a week in|anywhere in)\b/i,
];

const MONTHS = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATED = [
  new RegExp(`\\b(?:summer|fall|autumn|winter|spring|intake|batch|cohort|class of|start(?:ing)?(?: date)?(?: in| from| of)?|joining(?: in)?|graduating(?: in)?|graduation(?: in)?|deadline|closing date|apply by)\\s*:?\\s+(?:(?:${MONTHS})\\.?\\s+(?:\\d{1,2}(?:st|nd|rd|th)?,?\\s+)?)?(20\\d\\d)\\b`, "i"),
  /\b(20\d\d)\s+(?:summer|fall|autumn|winter|spring|intake|batch|cohort|internship|graduate (?:programme|program|scheme)|campus (?:hiring|drive))\b/i,
];

/* ------------------------------------------------------------------ rules */

/** Years before `today`'s year mentioned as a start, intake, season or deadline. */
function pastDates(text: string, today: string): { years: number[]; evidence: string[] } {
  const year = Number(today.slice(0, 4));
  if (!year) return { years: [], evidence: [] };
  const hits: { index: number; length: number }[] = [];
  const years: number[] = [];
  for (const p of DATED) {
    for (const m of text.matchAll(withG(p))) {
      const y = Number(m[1]);
      if (y && y < year) {
        years.push(y);
        hits.push({ index: m.index ?? 0, length: m[0].length });
      }
    }
  }
  return { years: [...new Set(years)].sort(), evidence: fromHits(text, hits, 2) };
}

export function countWords(text: string): number {
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
}

/** A short text is a weak sign on its own; below this many words. */
export const SHORT_TEXT = 120;
/** Generic phrases needed for the "vague duties" sign. */
export const GENERIC_MIN = 3;

/** Check pasted job text. `today` (YYYY-MM-DD) decides which dates are in the past. */
export function checkText(text: string, today: string): TextResult {
  const t = text.replace(/\r\n?/g, "\n");
  const wordCount = countWords(t);
  const checks: Check[] = [];
  const add = (c: Check) => checks.push(c);

  const pool = any(t, POOL);
  add({
    id: "pool",
    title: "Talent pool or future-role language",
    okTitle: "No talent pool language",
    found: pool,
    strength: 2,
    why: "Words like “talent pool”, “always hiring” or “future opportunities” usually mean the post collects applications for later, not for a role someone is filling now.",
    evidence: pool ? quotes(t, POOL) : [],
  });

  const evergreen = any(t, EVERGREEN);
  add({
    id: "evergreen",
    title: "Evergreen or pipeline wording",
    okTitle: "No evergreen or pipeline wording",
    found: evergreen,
    strength: 2,
    why: "An evergreen or pipeline post stays up all year to gather candidates. Some lead to real hiring rounds, but there may be no opening today.",
    evidence: evergreen ? quotes(t, EVERGREEN) : [],
  });

  const evenIf = any(t, APPLY_EVEN_IF);
  add({
    id: "apply-even-if",
    title: "Asks you to apply even without an opening",
    okTitle: "No “apply even if there is no role” wording",
    found: evenIf,
    strength: 2,
    why: "“Apply even if you don’t see a role” invites applications without a specific job behind them. (Apply even if you don’t meet every requirement is different: that is common and fine.)",
    evidence: evenIf ? quotes(t, APPLY_EVEN_IF) : [],
  });

  const past = pastDates(t, today);
  add({
    id: "past-date",
    title: past.years.length ? `Mentions a past date (${past.years.join(", ")})` : "Mentions a past date",
    okTitle: "No start, intake or deadline in a past year",
    found: past.years.length > 0,
    strength: 2,
    why: "A start date, intake or deadline in a past year suggests the post was copied forward or left up after the round closed.",
    evidence: past.evidence,
  });

  // "401(k)" is a US retirement plan, not pay
  const payFound = any(t.replace(/\b401\s?\(?k\)?/gi, ""), PAY);
  const vague = !payFound && any(t, VAGUE_PAY);
  add({
    id: "no-pay",
    title: vague ? "Pay is described but not stated" : "No pay or salary range",
    okTitle: "Pay is stated",
    found: !payFound,
    strength: 1,
    why: "A real budget for a real hire usually has a pay range. Many genuine posts still leave it out, and some places do not require it, so this is a light sign on its own.",
    evidence: vague ? quotes(t, VAGUE_PAY, 1) : [],
  });

  const team = any(t, TEAM);
  add({
    id: "no-team",
    title: "No team or manager named",
    okTitle: "A team or manager is named",
    found: !team,
    strength: 1,
    why: "When someone is hiring for a real gap, the post usually says which team it is or who the role reports to.",
    evidence: [],
  });

  const generic = count(t, GENERIC);
  add({
    id: "generic",
    title: "Very generic duties",
    okTitle: "Duties are specific",
    found: generic >= GENERIC_MIN,
    strength: 1,
    why: "Stock phrases such as “fast-paced”, “team player” and “other duties as assigned” fit any job. A post made of them says little about real work to be done.",
    evidence: generic >= GENERIC_MIN ? quotes(t, GENERIC, 3) : [],
  });

  const place = any(t, LOCATION);
  add({
    id: "no-location",
    title: "No location or work mode",
    okTitle: "Location or work mode is stated",
    found: !place,
    strength: 1,
    why: "A role being filled says where the work happens: an office, a city, hybrid or remote.",
    evidence: [],
  });

  add({
    id: "short",
    title: "Very short description",
    okTitle: "The description has some detail",
    found: wordCount > 0 && wordCount < SHORT_TEXT,
    strength: 1,
    why: "A few lines leave out the details a real opening has. Check that you pasted the whole post.",
    evidence: [],
  });

  const signs = checks.filter((c) => c.found).sort((a, b) => b.strength - a.strength);
  return {
    checks,
    signs,
    warnings: signs.filter((c) => c.strength === 2).length,
    light: signs.filter((c) => c.strength === 1).length,
    wordCount,
  };
}

/** A plain-text summary of the checks, for copying. */
export function textResultToText(r: TextResult): string {
  const lines = [`Ghost job signs: ${r.warnings} warning, ${r.light} light (signs, not proof).`, ""];
  for (const c of r.checks) {
    lines.push(`${c.found ? "[sign]" : "[ok]  "} ${c.found ? c.title : c.okTitle}`);
    for (const e of c.evidence) lines.push(`       “${e}”`);
  }
  return lines.join("\n");
}
