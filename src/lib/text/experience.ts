/**
 * Years of experience: what a job post asks for, and what a resume shows.
 *
 * - `extractYearsRequired(jobText)` finds statements like "3+ years of experience", "2-4 yrs exp",
 *   "minimum of two years", "Experience: 1-3 years", "6 months of experience", "freshers welcome".
 * - `extractDateRanges(resumeText)` finds "Jun 2022 - Present", "2019 - 2021", "01/2020 - 03/2022".
 * - `totalYears(ranges)` merges overlapping ranges and returns the years covered.
 */

export interface YearsMention {
  /** minimum years asked (0 for "no experience needed") */
  min: number;
  /** maximum of a range ("2-4 years" -> 4), or null */
  max: number | null;
  /** the words matched */
  text: string;
  start: number;
  end: number;
  /** what the experience is in, when stated ("Python", "B2B sales") */
  subject: string | null;
}

const NUM_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, a: 1, an: 1,
};

const NUM = "(\\d{1,2}(?:\\.\\d)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)";

function toNum(s: string): number {
  const w = s.toLowerCase();
  return w in NUM_WORDS ? NUM_WORDS[w] : parseFloat(w);
}

// "3+ years", "3 - 5 years", "3 to 5 yrs", "at least 3 years", "minimum of three (3) years", "3 or more years"
const YEARS_RE = new RegExp(
  `\\b(?:(?:at least|minimum(?: of)?|min\\.?|over|more than|upwards of)\\s+)?${NUM}(?:\\s*\\(\\d{1,2}\\))?\\s*(\\+|plus)?\\s*(?:(?:-|to|–)\\s*${NUM}\\s*\\+?\\s*)?(?:or more\\s+)?(?:years?|yrs?)(?:'|’)?(?:\\s*\\+)?`,
  "gi",
);

const MONTHS_RE = new RegExp(`\\b${NUM}\\s*(\\+)?\\s*(?:(?:-|to)\\s*${NUM}\\s*)?months?`, "gi");

const NO_EXP_RE =
  /\b(?:freshers?(?: are)?(?: (?:welcome|can apply|eligible|encouraged))?|no (?:prior |previous |work |professional )?experience (?:is )?(?:required|necessary|needed)|(?:prior |previous )?experience (?:is )?not (?:required|necessary|needed)|0\s*(?:-|to)\s*1\s*(?:years?|yrs?))\b/gi;

/** Words after the number that show it is about experience. */
const AFTER_OK = /^[\s,]*(?:of\s+)?(?:(?:full[- ]time|professional|relevant|related|industry|hands[- ]on|practical|work(?:ing)?|proven|post[- ]qualification|demonstrable|direct|prior|previous|combined|total|overall|commercial|progressive|recent|technical|production|internship)\s+)*(?:experience|exp\b|work(?:ing)?\b|in\s|with\s|as\s|of\s|building|developing|managing|leading|selling|using|designing|programming|coding)/i;
/** Words before the number that show it is about experience. */
const BEFORE_OK = /(?:experience|exp\.?|experience required|experience level|work experience)\s*(?:of|:|-|–|\()?\s*(?:at least\s+|minimum(?: of)?\s+)?$/i;
/** Contexts that are about something else (age, contracts, bonds, history). */
const BEFORE_BAD = /(?:aged?|within|for (?:a|the) (?:period|term) of|contract of|bond of|service agreement of|commit(?:ment)? (?:of|for)|graduated (?:in|within) the (?:last|past)|founded|been around for|(?:the )?(?:last|past|next|first|final)|tenure of|duration of)\s*$/i;
const AFTER_BAD = /^\s*(?:old|of age|bond|contract|warranty|ago|in business|of history|of service agreement)/i;

function subjectAfter(text: string, end: number): string | null {
  const tail = text.slice(end, end + 120);
  const m = tail.match(/^[\s,]*(?:of\s+)?(?:[\w-]+\s+){0,3}?(?:experience|exp\.?)\s+(?:in|with|as|of|on|using|building|working (?:in|with|on))\s+([^.;\n•]+)/i);
  if (!m) return null;
  let s = m[1].trim();
  s = s.split(/\s+(?:and|or)\s+(?:a|an|the)\s+|,\s*(?:and\s+)?(?:a|an|the|strong|excellent|good)\s+|\s+(?:is|are|preferred|required|would|will)\b/i)[0];
  s = s.replace(/[,:)(]+$/, "").trim();
  if (s.length > 60) s = s.slice(0, 60).replace(/\s+\S*$/, "") + "…";
  return s || null;
}

/** Find every "N years of experience" statement in a job post. */
export function extractYearsRequired(text: string): YearsMention[] {
  const out: YearsMention[] = [];
  const taken: [number, number][] = [];
  const overlaps = (s: number, e: number) => taken.some(([a, b]) => s < b && e > a);

  YEARS_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = YEARS_RE.exec(text))) {
    const start = m.index;
    const end = start + m[0].length;
    const before = text.slice(Math.max(0, start - 40), start);
    const after = text.slice(end, end + 80);
    if (BEFORE_BAD.test(before) || AFTER_BAD.test(after)) continue;
    if (!AFTER_OK.test(after) && !BEFORE_OK.test(before)) continue;
    const a = toNum(m[1]);
    const b = m[3] != null ? toNum(m[3]) : null;
    if (!Number.isFinite(a) || a > 40) continue;
    const min = b != null ? Math.min(a, b) : a;
    const max = b != null ? Math.max(a, b) : null;
    out.push({ min, max, text: m[0].trim(), start, end, subject: subjectAfter(text, end) });
    taken.push([start, end]);
  }

  MONTHS_RE.lastIndex = 0;
  while ((m = MONTHS_RE.exec(text))) {
    const start = m.index;
    const end = start + m[0].length;
    if (overlaps(start, end)) continue;
    const after = text.slice(end, end + 80);
    const before = text.slice(Math.max(0, start - 40), start);
    if (BEFORE_BAD.test(before) || AFTER_BAD.test(after)) continue;
    if (!/^[\s,]*(?:of\s+)?(?:[\w-]+\s+){0,2}(?:experience|exp\b)/i.test(after) && !BEFORE_OK.test(before)) continue;
    const a = toNum(m[1]);
    const b = m[3] != null ? toNum(m[3]) : null;
    const min = Math.round(((b != null ? Math.min(a, b) : a) / 12) * 10) / 10;
    const max = b != null ? Math.round((Math.max(a, b) / 12) * 10) / 10 : null;
    out.push({ min, max, text: m[0].trim(), start, end, subject: subjectAfter(text, end) });
    taken.push([start, end]);
  }

  NO_EXP_RE.lastIndex = 0;
  while ((m = NO_EXP_RE.exec(text))) {
    const start = m.index;
    const end = start + m[0].length;
    if (overlaps(start, end)) continue;
    out.push({ min: 0, max: /1/.test(m[0]) ? 1 : null, text: m[0].trim(), start, end, subject: null });
  }

  return out.sort((x, y) => x.start - y.start);
}

/**
 * The headline requirement: the largest minimum among the mentions, which is the bar a screener
 * is most likely to apply. Null when the post states none.
 */
export function headlineYears(mentions: YearsMention[]): YearsMention | null {
  if (!mentions.length) return null;
  return mentions.reduce((best, m) => (m.min > best.min ? m : best), mentions[0]);
}

// ---------------------------------------------------------------- resume date ranges

export interface DateRange {
  /** months since year 0 (year * 12 + month index) */
  from: number;
  to: number;
  text: string;
  start: number;
  end: number;
  /** true when the range ends "Present" / "Current" */
  ongoing: boolean;
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
  january: 0, february: 1, march: 2, april: 3, june: 5, july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};
const MON = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|spring|summer|fall|autumn|winter)\\.?";
const POINT = `(?:${MON}\\s*['’]?\\d{2,4}|\\d{1,2}\\s*[/.-]\\s*(?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const RANGE_RE = new RegExp(
  `(${POINT})\\s*(?:-|–|—|to|until|till)\\s*(${POINT}|present|current(?:ly)?|now|today|ongoing|date)`,
  "gi",
);

function parsePoint(s: string, end: boolean): number | null {
  const t = s.toLowerCase().replace(/\./g, " ").trim();
  let m = t.match(/^([a-z]+)\s*['’]?\s*(\d{2,4})$/);
  if (m) {
    let year = parseInt(m[2], 10);
    if (year < 100) year += 2000;
    const season: Record<string, number> = { spring: 2, summer: 5, fall: 8, autumn: 8, winter: 0 };
    const mon = m[1] in MONTHS ? MONTHS[m[1]] : season[m[1]];
    if (mon == null) return null;
    return year * 12 + mon;
  }
  m = t.match(/^(\d{1,2})\s*[/ -]\s*(\d{4})$/);
  if (m) {
    const mon = parseInt(m[1], 10) - 1;
    if (mon < 0 || mon > 11) return null;
    return parseInt(m[2], 10) * 12 + mon;
  }
  m = t.match(/^(\d{4})$/);
  if (m) return parseInt(m[1], 10) * 12 + (end ? 11 : 0);
  return null;
}

/** Find date ranges ("Jun 2022 - Present") in a resume. `now` decides what "Present" means. */
export function extractDateRanges(text: string, now: Date = new Date()): DateRange[] {
  const nowM = now.getFullYear() * 12 + now.getMonth();
  const out: DateRange[] = [];
  RANGE_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = RANGE_RE.exec(text))) {
    const from = parsePoint(m[1], false);
    const ongoing = /^(present|current|currently|now|today|ongoing|date)$/i.test(m[2].trim());
    const to = ongoing ? nowM : parsePoint(m[2], true);
    if (from == null || to == null || to < from || from > nowM + 1) continue;
    // a bare "2019 - 2021" reads as Jan 2019 to Dec 2021; cap at now
    out.push({ from, to: Math.min(to, nowM), text: m[0], start: m.index, end: m.index + m[0].length, ongoing });
  }
  return out;
}

/** Years covered by a set of ranges, overlaps merged, to one decimal. */
export function totalYears(ranges: Pick<DateRange, "from" | "to">[]): number {
  if (!ranges.length) return 0;
  const sorted = [...ranges].sort((a, b) => a.from - b.from);
  let months = 0;
  let curFrom = sorted[0].from;
  let curTo = sorted[0].to;
  for (const r of sorted.slice(1)) {
    if (r.from <= curTo + 1) curTo = Math.max(curTo, r.to);
    else {
      months += curTo - curFrom + 1;
      curFrom = r.from;
      curTo = r.to;
    }
  }
  months += curTo - curFrom + 1;
  return Math.round((months / 12) * 10) / 10;
}

/** "3+ years", "2-4 years", "6+ months", "no experience needed" */
export function describeYears(m: Pick<YearsMention, "min" | "max">): string {
  const unit = (n: number) => (n < 1 ? `${Math.round(n * 12)}+ months` : `${n}+ year${n === 1 ? "" : "s"}`);
  if (m.min === 0 && m.max == null) return "no experience needed";
  if (m.max != null) {
    if (m.max < 1) return `${Math.round(m.min * 12)}-${Math.round(m.max * 12)} months`;
    return `${m.min}-${m.max} years`;
  }
  return unit(m.min);
}
