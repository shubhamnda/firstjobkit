/**
 * Degrees, graduation years and grade cut-offs, worldwide spellings.
 *
 * - `findDegrees(text)`: every degree mention with its level (B.Tech, BSc, Bachelor's, MBA, PhD,
 *   A-levels, 12th, diploma...). Short forms are matched case-sensitively with guards, so
 *   "MS Excel" is not a master's degree and "BA" in "BA team" is not a bachelor's.
 * - `degreeRequirement(jobText)`: the minimum degree a post requires, what it prefers, the fields,
 *   and whether it accepts equivalent experience or asks for current students.
 * - `extractGradYears(jobText)`: "2025/2026 graduates", "class of 2026", "batch 2025".
 * - `extractGrades(jobText)`: "GPA 3.0+", "CGPA 7.5/10", "60% throughout", "2:1", "no active backlogs".
 */

export type DegreeLevel = "high-school" | "diploma" | "associate" | "bachelor" | "master" | "doctorate";

export const DEGREE_RANK: Record<DegreeLevel, number> = {
  "high-school": 1,
  diploma: 2,
  associate: 3,
  bachelor: 4,
  master: 5,
  doctorate: 6,
};

export const DEGREE_LABEL: Record<DegreeLevel, string> = {
  "high-school": "High school (secondary)",
  diploma: "Diploma",
  associate: "Associate degree",
  bachelor: "Bachelor's degree",
  master: "Master's degree",
  doctorate: "Doctorate (PhD)",
};

export interface DegreeMention {
  level: DegreeLevel;
  text: string;
  start: number;
  end: number;
}

interface DegreePattern {
  level: DegreeLevel;
  re: RegExp;
}

/** "MS" followed by a Microsoft product is not a degree; each word matched in any case. */
const anyCase = (w: string) => w.replace(/[a-z]/g, (c) => `[${c}${c.toUpperCase()}]`);
const MS_TOOLS = `(?!\\s*(?:${["excel", "office", "word", "teams", "access", "project", "sql", "outlook", "powerpoint", "visio", "dynamics", "azure", "power", "365", "paint", "dos", "windows"].map(anyCase).join("|")})\\b)`;

const PATTERNS: DegreePattern[] = [
  // doctorate
  { level: "doctorate", re: /\b(?:ph\.?\s?d\.?|doctorate|doctoral degree|d\.phil)(?![a-z])/gi },
  // master's: long forms
  {
    level: "master",
    re: /\b(?:master'?s?(?:\s+degree)?|master of [a-z]+(?: [a-z]+)?|post[- ]?graduate(?: degree| diploma)?|post[- ]?graduation|graduate degree|advanced degree|m\.?\s?tech\b|m\.?\s?sc\b|m\.?\s?eng\b|m\.\s?s\.|m\.\s?e\.|m\.\s?a\.|m\.?\s?com\b|m\.?\s?phil\b)/gi,
  },
  // master's: short forms, case-sensitive
  { level: "master", re: new RegExp(`\\b(?:MS${MS_TOOLS}|MSc|MBA|M\\.B\\.A\\.?|MCA|MEng|MTech|MPH|MFA|LLM|LL\\.M\\.?|PGDM|PGDBA|MPA|MSW|MEd)\\b`, "g") },
  // bachelor's: long forms
  {
    level: "bachelor",
    re: /\b(?:bachelor'?s?(?:\s+degree)?|bachelor of [a-z]+(?: [a-z]+)?|undergraduate degree|(?:4|four)[- ]year (?:college |university )?degree|college degree|university degree|any graduate|graduation in any (?:stream|discipline)|b\.?\s?tech\b|b\.?\s?sc\b|b\.?\s?eng\b|b\.\s?s\.|b\.\s?e\.|b\.\s?a\.|b\.?\s?com\b|b\.\s?pharm|b\.?\s?arch\b|honou?rs degree)/gi,
  },
  // bachelor's: short forms, case-sensitive
  {
    level: "bachelor",
    re: /\b(?:BS(?=\s*(?:\/|in\b|degree|,|\)|or\b|\(Hons|[A-Z][a-z]{3,}))|BA(?=\s*(?:\/|in\b|degree|\(hons|\(Hons|,|or\b|[A-Z][a-z]{3,}))|BE(?=\s*\/)|BSc|BTech|BEng|BBA|BCA|BCom|BFA|BBM|BMS|BSN|LLB|LL\.B\.?|MBBS|BDS|BPharm|BArch|BSBA)\b/g,
  },
  // associate
  { level: "associate", re: /\b(?:associate'?s?\s+degree|foundation degree|AA degree|AS degree)\b/gi },
  // diploma
  { level: "diploma", re: /\b(?:diploma(?! in (?:hand|the))|polytechnic|HND|HNC|ITI|vocational (?:certificate|qualification))\b/g },
  { level: "diploma", re: /\b(?:diploma|polytechnic)\b/gi },
  // high school
  {
    level: "high-school",
    re: /\b(?:high[- ]school(?: diploma)?|secondary school|ged\b|a[- ]levels?|12th(?: (?:pass|grade|standard|class))?|10\s*\+\s*2|hsc\b|class 12|higher secondary|matriculation|o[- ]levels?|igcse)/gi,
  },
];

/** Every degree mention in a text, longest first where they overlap. */
export function findDegrees(text: string): DegreeMention[] {
  const all: DegreeMention[] = [];
  for (const p of PATTERNS) {
    p.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = p.re.exec(text))) {
      // "Diploma" inside "Postgraduate diploma" is handled by the master's pattern
      all.push({ level: p.level, text: m[0], start: m.index, end: m.index + m[0].length });
    }
  }
  all.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const out: DegreeMention[] = [];
  for (const d of all) {
    const last = out[out.length - 1];
    if (last && d.start < last.end) continue;
    out.push(d);
  }
  return out;
}

/** The highest degree mentioned (for a resume: the candidate's highest, finished or in progress). */
export function highestDegree(text: string): DegreeLevel | null {
  let best: DegreeLevel | null = null;
  for (const d of findDegrees(text)) if (!best || DEGREE_RANK[d.level] > DEGREE_RANK[best]) best = d.level;
  return best;
}

const PREFERRED_RE = /\b(?:preferred|preferably|a plus|is a plus|nice to have|desirable|desired|bonus|advantageous|an advantage|ideally|good to have|would be great)\b/i;

export interface DegreeRequirement {
  /** lowest degree level the post requires, or null */
  minimum: DegreeLevel | null;
  /** highest degree level the post prefers (above the minimum), or null */
  preferred: DegreeLevel | null;
  /** "or equivalent experience" is accepted */
  orEquivalent: boolean;
  /** asks for current students ("currently enrolled", "pursuing") */
  enrolled: boolean;
  /** fields of study named ("Computer Science", "Finance") */
  fields: string[];
  /** the sentences the degree was found in */
  evidence: string[];
}

function clauseAround(text: string, start: number, end: number): string {
  const left = Math.max(text.lastIndexOf("\n", start - 1), text.lastIndexOf(";", start - 1), text.lastIndexOf(". ", start - 1));
  const rights = [text.indexOf("\n", end), text.indexOf(";", end), text.indexOf(". ", end)].filter((i) => i >= 0);
  const right = rights.length ? Math.min(...rights) : text.length;
  return text.slice(left + 1, right).trim();
}

const FIELD_RE =
  /\b(?:in|of)\s+((?:[A-Z][\w&/.+-]*|and|or|of|&|related|a|an)(?:[\s,]+(?:[A-Z][\w&/.+-]*|and|or|of|&|related|a|an|field|fields|discipline|disciplines|area|subject|quantitative|technical|equivalent))*)/;

function fieldsIn(clause: string): string[] {
  const m = clause.match(FIELD_RE);
  if (!m) return [];
  return m[1]
    .split(/\s*(?:,|\/|\bor\b|\band\b(?! [A-Z][a-z]+ (?:Science|Engineering|Management))|&)\s*/)
    .map((s) => s.replace(/^(?:a|an|the)\s+/i, "").trim())
    .filter((s) => s && /^[A-Z]/.test(s) && !/^(?:Bachelor|Master|BS|BA|MS|PhD|Degree)/.test(s) && s.length <= 40);
}

/** What degree a job post asks for. */
export function degreeRequirement(text: string): DegreeRequirement {
  const req: DegreeRequirement = { minimum: null, preferred: null, orEquivalent: false, enrolled: false, fields: [], evidence: [] };
  for (const d of findDegrees(text)) {
    const clause = clauseAround(text, d.start, d.end);
    if (!req.evidence.includes(clause)) req.evidence.push(clause);
    const preferred = PREFERRED_RE.test(clause);
    if (preferred) {
      if (!req.preferred || DEGREE_RANK[d.level] > DEGREE_RANK[req.preferred]) req.preferred = d.level;
    } else if (!req.minimum || DEGREE_RANK[d.level] < DEGREE_RANK[req.minimum]) {
      req.minimum = d.level;
    }
    for (const f of fieldsIn(clause)) if (!req.fields.includes(f)) req.fields.push(f);
  }
  if (req.preferred && req.minimum && DEGREE_RANK[req.preferred] <= DEGREE_RANK[req.minimum]) req.preferred = null;
  req.orEquivalent = /\b(?:or|and\/or)\s+(?:an?\s+)?equivalent\s+(?:practical |work |professional |relevant )?(?:experience|combination|qualification)|equivalent (?:combination of )?(?:education and )?experience\b/i.test(text);
  req.enrolled = /\b(?:currently (?:enrolled|pursuing|studying)|pursuing (?:a |an |your )?(?:bachelor|master|degree|undergraduate|graduate|b\.?\s?tech|mba|phd)|enrolled in (?:a|an) |returning (?:to school|student)|final[- ]year students?|penultimate[- ]year|pre[- ]final[- ]year|rising (?:junior|senior)s?|current (?:undergraduate|graduate|university) students?)/i.test(text);
  return req;
}

// ---------------------------------------------------------------- graduation years

const YEAR_LIST = "((?:19|20)\\d{2}(?:\\s*(?:,|\\/|&|and|or|-|–|to)\\s*(?:(?:19|20)\\d{2}|\\d{2}))*)";
const GRAD_BEFORE_RE = new RegExp(
  `\\b(?:class of|batch(?: of)?|graduating(?: class of| in| by| between)?|graduation(?: year| date)?(?: in| by| between)?|graduate(?:s|d)? (?:of|from|in|by|between)|passing[- ]out(?: year| in)?|pass[- ]?outs? (?:of|from)?|passed out in|expected graduation(?: date)?(?: of| in| between)?|graduate between)\\s*:?\\s*(?:(?:dec(?:ember)?|may|june?|summer|spring|fall|winter)\\s+)?${YEAR_LIST}`,
  "gi",
);
const GRAD_AFTER_RE = new RegExp(`${YEAR_LIST}\\s*(?:graduates|grads|passouts?|pass[- ]outs?|batch|graduating class|graduation)\\b`, "gi");

/** Graduation years a post targets, sorted. */
export function extractGradYears(text: string): number[] {
  const years = new Set<number>();
  const collect = (s: string) => {
    const full = s.match(/(?:19|20)\d{2}/g) ?? [];
    for (const y of full) years.add(parseInt(y, 10));
    // "2025-26" or "2025/26"
    const short = s.match(/((?:19|20)\d{2})\s*[-–/]\s*(\d{2})(?!\d)/);
    if (short) years.add(parseInt(short[1].slice(0, 2) + short[2], 10));
  };
  for (const re of [GRAD_BEFORE_RE, GRAD_AFTER_RE]) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) collect(m[1]);
  }
  return [...years].filter((y) => y >= 1990 && y <= 2100).sort();
}

// ---------------------------------------------------------------- grades

export type GradeKind = "gpa" | "percent" | "uk-class" | "backlogs";

export interface GradeMention {
  kind: GradeKind;
  text: string;
  /** the cut-off, when numeric */
  value: number | null;
  /** the scale ("4", "10", "100"), when known */
  scale: number | null;
}

/** GPA / CGPA / percentage / degree-class cut-offs, and backlog rules. */
export function extractGrades(text: string): GradeMention[] {
  const out: GradeMention[] = [];
  const seen = new Set<string>();
  const push = (g: GradeMention) => {
    const key = `${g.kind}|${g.value}|${g.text.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(g);
  };
  let m: RegExpExecArray | null;

  const gpaFirst = /\b(?:c?gpa|cpi|grade point average)\s*(?:of|:|-|requirement(?: of)?)?\s*(?:at least|minimum(?: of)?|min\.?|above|over|greater than|>=?|≥)?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:\/\s*(\d{1,2}(?:\.\d)?)|out of\s+(\d{1,2}))?(\s*\+|\s+or (?:above|higher|more|better))?/gi;
  while ((m = gpaFirst.exec(text))) {
    const v = parseFloat(m[1]);
    const scale = m[2] ? parseFloat(m[2]) : m[3] ? parseFloat(m[3]) : v <= 4.3 ? 4 : v <= 10 ? 10 : null;
    if (v > 10) continue;
    push({ kind: "gpa", text: m[0].trim(), value: v, scale });
  }
  const gpaAfter = /(?:minimum(?: of)?\s+|at least\s+)?\b(\d{1,2}(?:\.\d{1,2})?)\s*(?:\/\s*(\d{1,2}(?:\.\d)?))?\s*\+?\s*(?:or (?:above|higher)\s+)?(?:c?gpa|cpi)\b/gi;
  while ((m = gpaAfter.exec(text))) {
    const v = parseFloat(m[1]);
    if (v > 10) continue;
    const scale = m[2] ? parseFloat(m[2]) : v <= 4.3 ? 4 : 10;
    push({ kind: "gpa", text: m[0].trim(), value: v, scale });
  }
  const pct = /(?:(?:minimum|at least|min\.?)\s+(?:of\s+)?)?\b(\d{2}(?:\.\d)?)\s*%\s*(?:marks|aggregate|or (?:above|more|higher)|and above|above|throughout|(?:in|across) (?:10th|12th|ssc|hsc|graduation|all|class|academics|each)[\w ,&/]*)/gi;
  while ((m = pct.exec(text))) {
    const v = parseFloat(m[1]);
    if (v < 40 || v > 100) continue;
    push({ kind: "percent", text: m[0].trim().replace(/[,\s]+$/, ""), value: v, scale: 100 });
  }
  const uk = /\b(?:(?:a |at least a |minimum (?:of )?a )?(?:2[:.]1|2[:.]2|first[- ]class|upper second(?:[- ]class)?|lower second(?:[- ]class)?)(?: (?:honours )?degree| or above| or higher)?)/gi;
  while ((m = uk.exec(text))) push({ kind: "uk-class", text: m[0].trim(), value: null, scale: null });
  const backlogs = /\bno (?:active |standing |current |pending )?(?:backlogs?|arrears|atkts?)\b|\bbacklogs? (?:not allowed|are not allowed)\b/gi;
  while ((m = backlogs.exec(text))) push({ kind: "backlogs", text: m[0].trim(), value: null, scale: null });
  return out;
}
