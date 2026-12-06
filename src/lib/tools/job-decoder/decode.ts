/**
 * Job post decoder: turns a pasted job post into a structured, explainable summary.
 * Rule-based, no AI, no network. Every finding keeps the words it came from.
 */
import {
  normalizeText,
  stripBullet,
  classifyJobLines,
  extractTitle,
  extractYearsRequired,
  headlineYears,
  describeYears,
  countSkills,
  degreeRequirement,
  extractGradYears,
  extractGrades,
  detectWorkMode,
  extractLocations,
  detectSponsorship,
  detectEmploymentTypes,
  extractSalaries,
  formatSalary,
  guessLevel,
  LEVEL_LABEL,
  DEGREE_LABEL,
} from "@/lib/text";
import type {
  LevelGuess,
  YearsMention,
  SkillCategory,
  DegreeRequirement,
  GradeMention,
  WorkModeResult,
  SponsorshipResult,
  SalaryMention,
  EmploymentType,
  TieredLine,
} from "@/lib/text";

export interface SkillItem {
  name: string;
  tier: "must" | "nice" | "other";
}

export type Severity = "high" | "medium" | "low";

export interface RedFlag {
  id: string;
  title: string;
  detail: string;
  severity: Severity;
  evidence: string[];
}

export interface DecodedJob {
  title: string | null;
  level: LevelGuess;
  years: { mentions: YearsMention[]; headline: YearsMention | null };
  /** set when an early-career title asks for 2+ years */
  hiddenExperience: string | null;
  mustHaves: string[];
  niceToHaves: string[];
  duties: string[];
  /** true when must-haves were inferred (the post has no requirements heading) */
  inferred: boolean;
  skills: Record<SkillCategory, SkillItem[]>;
  education: { requirement: DegreeRequirement; gradYears: number[]; grades: GradeMention[] };
  workMode: WorkModeResult;
  locations: string[];
  employmentTypes: EmploymentType[];
  sponsorship: SponsorshipResult;
  salaries: SalaryMention[];
  redFlags: RedFlag[];
  questions: string[];
}

const SKIP = new Set(["about", "benefits", "apply", "other"]);
const TIER_RANK = { must: 3, other: 2, nice: 1 } as const;

function snippet(text: string, index: number, len: number): string {
  const left = Math.max(text.lastIndexOf("\n", index - 1), text.lastIndexOf(". ", index - 1)) + 1;
  const nl = text.indexOf("\n", index + len);
  const dot = text.indexOf(". ", index + len);
  const ends = [nl, dot].filter((i) => i >= 0);
  const right = ends.length ? Math.min(...ends) : text.length;
  let s = stripBullet(text.slice(left, right + (right === dot ? 1 : 0)).trim());
  if (s.length > 160) {
    const at = Math.max(0, index - left - 60);
    s = (at > 0 ? "…" : "") + s.slice(at, at + 150).trim() + "…";
  }
  return s;
}

function findAll(text: string, re: RegExp): string[] {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = g.exec(text))) {
    const s = snippet(text, m.index, m[0].length);
    if (!out.includes(s)) out.push(s);
    if (m[0].length === 0) g.lastIndex++;
  }
  return out.slice(0, 3);
}

const FLAG_RULES: { id: string; title: string; detail: string; severity: Severity; re: RegExp }[] = [
  {
    id: "unpaid",
    title: "Unpaid or no stipend",
    detail: "The post says the role is unpaid. In many countries unpaid work for a company is restricted outside formal education; check local rules and whether you can afford it.",
    severity: "high",
    re: /\b(?:unpaid|no stipend|without (?:pay|stipend|salary)|on a volunteer basis|voluntary (?:role|position)|for (?:the )?experience only|no (?:monetary )?compensation|not (?:a )?paid (?:role|position))\b/i,
  },
  {
    id: "fees",
    title: "Asks you to pay",
    detail: "Real employers do not charge for applications, training, kits or deposits. Treat any fee as a strong scam sign.",
    severity: "high",
    re: /\b(?:(?:registration|training|joining|processing|application|onboarding|security|kit|certification|placement|interview|visa processing) (?:fees?|charges?|deposit)|refundable (?:deposit|amount|fee)|security deposit|pay (?:a |an )?(?:small |one[- ]time )?(?:fee|deposit)|pay for (?:your |the )?(?:training|kit|equipment|laptop|background check|starter pack))\b/i,
  },
  {
    id: "commission",
    title: "Commission-only pay",
    detail: "Pay may depend entirely on sales. Ask whether there is a base salary and what new starters actually earn in their first months.",
    severity: "high",
    re: /\b(?:commission[- ]only|commission[- ]based (?:only|pay|role|position)|100% commission|only commission|purely commission|no (?:base|fixed) (?:salary|pay))\b/i,
  },
  {
    id: "earnings-hype",
    title: "Earnings hype",
    detail: "Phrases like \"unlimited earning potential\" often hide low or variable pay. Ask for the fixed part of the pay in writing.",
    severity: "medium",
    re: /\b(?:unlimited (?:earning|income) potential|uncapped earnings|be your own boss|earn up to|financial freedom|get rich|passive income)\b/i,
  },
  {
    id: "no-interview",
    title: "No interview",
    detail: "Offers without an interview are a common scam pattern. A real employer wants to talk to you first.",
    severity: "high",
    re: /\b(?:no interview|without (?:an )?interview|hired on the spot|instant (?:hiring|joining|offer|selection)|direct (?:joining|selection) without)\b/i,
  },
  {
    id: "off-platform",
    title: "Contact over WhatsApp or Telegram",
    detail: "Recruiters asking you to apply or talk only on WhatsApp, Telegram or Signal is a common scam pattern. Check the job on the company's own careers page.",
    severity: "high",
    re: /\b(?:(?:contact|message|text|ping|reach|apply|send|dm)\b[^.\n]{0,40}\b(?:whatsapp|telegram|signal app)|(?:whatsapp|telegram)\b[^.\n]{0,20}\b(?:\+?\d[\d\s-]{6,}|number|us|me|only))/i,
  },
  {
    id: "personal-email",
    title: "Personal email address",
    detail: "A Gmail, Yahoo or Outlook address instead of a company domain is a warning sign for a hiring contact. Confirm the recruiter on the company website or LinkedIn.",
    severity: "medium",
    re: /\b[\w.+-]+@(?:gmail|yahoo|hotmail|outlook|aol|proton(?:mail)?|rediffmail|icloud|ymail)\.(?:com|co\.\w+|in)\b/i,
  },
  {
    id: "sensitive-data",
    title: "Asks for sensitive documents early",
    detail: "Bank details, ID numbers or passport copies are only needed after a written offer, through the company's own systems.",
    severity: "high",
    re: /\b(?:bank (?:account|details)|aadhaar|aadhar|pan card|ssn|social security number|passport (?:copy|number|scan)|national insurance number|credit card)\b/i,
  },
  {
    id: "vague-company",
    title: "Company not named",
    detail: "The post hides who the employer is. Ask for the company name before sharing personal details.",
    severity: "medium",
    re: /\b(?:our client|for a client|a (?:leading|reputed|well[- ]known|top|fast[- ]growing|large|global|renowned|prestigious) (?:company|mnc|firm|organi[sz]ation|brand|client|startup|bank|player)|confidential (?:company|client|employer)|undisclosed (?:company|client)|(?:company )?name (?:will be )?(?:disclosed|shared|revealed) (?:later|after|during))\b/i,
  },
  {
    id: "bond",
    title: "Bond or service agreement",
    detail: "A bond can mean paying money if you leave early. Ask for the exact terms, the amount and whether it is enforceable where you live.",
    severity: "medium",
    re: /\b(?:service agreement|service bond|(?:\d|one|two|three)[- ](?:year|yr)s? bond|bond (?:of|period|amount|for)|training bond|surety bond|liquidated damages|penalty (?:of|if you leave|for leaving))\b/i,
  },
  {
    id: "long-hours",
    title: "Long or unpredictable hours",
    detail: "The post mentions long shifts, six-day weeks or unpaid overtime. Ask what a normal week looks like.",
    severity: "medium",
    re: /\b(?:(?:10|11|12|14)[- ]hour (?:shifts?|days?)|six days a week|6 days a week|6-day (?:work )?week|weekends? (?:are )?(?:required|mandatory)|on call 24\/7|available 24\/7|unpaid overtime|work (?:late|long) (?:nights|hours)|long hours)\b/i,
  },
  {
    id: "hype",
    title: "Hype words",
    detail: "Words like \"rockstar\" or \"ninja\" say little about the job and sometimes signal unclear expectations. Not a problem on their own.",
    severity: "low",
    re: /\b(?:rock ?stars?|ninjas?|gurus?|wizards?|superstars?|unicorns?|10x|jedi|superheroes|hero(?:es)?)\b/i,
  },
];

const OVERLOAD_RE = /\b(?:fast[- ]paced|wear(?:s|ing)? (?:many|multiple|lots of|a lot of|several|different) hats|work hard,? play hard|(?:like|we're|we are) (?:a |one big )?family|hit the ground running|whatever it takes|thrive under pressure|high[- ]pressure|hustle|grind|always[- ]on|self[- ]starter who can handle|handle multiple roles|do it all|jack of all trades)\b/gi;

function skillGroups(text: string, lines: TieredLine[], hasHeadings: boolean): Record<SkillCategory, SkillItem[]> {
  const groups: Record<SkillCategory, SkillItem[]> = { technical: [], tool: [], soft: [], certification: [], language: [] };
  const lineAt = (pos: number) => lines.find((l) => pos >= l.start && pos < l.end);
  for (const c of countSkills(text)) {
    let tier: SkillItem["tier"] | null = null;
    for (const m of c.mentions) {
      const l = lineAt(m.start);
      if (!l || SKIP.has(l.section)) continue;
      const t: SkillItem["tier"] = l.tier === "must" ? "must" : l.tier === "nice" ? "nice" : hasHeadings ? "other" : "must";
      if (!tier || TIER_RANK[t] > TIER_RANK[tier]) tier = t;
    }
    if (tier) groups[c.skill.category].push({ name: c.skill.name, tier });
  }
  for (const k of Object.keys(groups) as SkillCategory[]) groups[k].sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier]);
  return groups;
}

const isEarly = (l: LevelGuess["level"]) => l === "intern" || l === "new-grad" || l === "entry";

/** Decode a pasted job post. */
export function decodeJob(raw: string): DecodedJob {
  const text = normalizeText(raw);
  const { lines, hasRequirementHeadings } = classifyJobLines(text);
  const title = extractTitle(text);
  const yearMentions = extractYearsRequired(text);
  const headline = headlineYears(yearMentions);
  const level = guessLevel(title, text, headline ? headline.min : null);

  const clean = (l: TieredLine) => stripBullet(l.text);
  const unique = (xs: string[]) => [...new Set(xs.filter((x) => x.length > 2))];
  let mustHaves = unique(lines.filter((l) => l.tier === "must").map(clean));
  const niceToHaves = unique(lines.filter((l) => l.tier === "nice").map(clean));
  const duties = unique(lines.filter((l) => l.tier === "duty").map(clean));
  let inferred = false;
  if (!mustHaves.length) {
    // no requirements heading: lines that state years, degrees or "must" read as requirements
    const reqLike = /\b(?:\d\+?\s*(?:years?|yrs?)|degree|bachelor|master|must|required|proficien|experience (?:with|in)|knowledge of|familiarity with)\b/i;
    mustHaves = unique(lines.filter((l) => !SKIP.has(l.section) && l.tier !== "nice" && reqLike.test(l.text)).map(clean));
    inferred = mustHaves.length > 0;
  }

  const skills = skillGroups(text, lines, hasRequirementHeadings);
  const toolCount = skills.technical.length + skills.tool.length;

  let hiddenExperience: string | null = null;
  if (headline && headline.min >= 2 && (level.titleSaysEarly || /\bentry[- ]level\b|\bnew grad|\brecent graduates?\b|\bfreshers?\b/i.test(text))) {
    hiddenExperience = `The post reads as early-career but asks for ${describeYears(headline)} of experience ("${headline.text}"). This is common. If you meet most of the other requirements, internships, co-ops, part-time jobs and substantial projects are worth presenting as experience, and applying is reasonable.`;
  }

  // red flags
  const redFlags: RedFlag[] = [];
  for (const r of FLAG_RULES) {
    const ev = findAll(text, r.re);
    if (ev.length) redFlags.push({ id: r.id, title: r.title, detail: r.detail, severity: r.severity, evidence: ev });
  }
  OVERLOAD_RE.lastIndex = 0;
  const overload = [...new Set((text.match(OVERLOAD_RE) ?? []).map((s) => s.toLowerCase()))];
  if (overload.length >= 2 || overload.some((o) => /hats|whatever it takes|family/.test(o))) {
    redFlags.push({
      id: "overload",
      title: "Possible overload",
      detail: "Several phrases suggest a broad role with high pressure. Ask how work is split across the team and what a normal week looks like.",
      severity: "medium",
      evidence: overload.map((o) => `"${o}"`),
    });
  }
  if (toolCount >= 20 || (isEarly(level.level) && toolCount >= 14)) {
    redFlags.push({
      id: "stack",
      title: "Very long list of skills and tools",
      detail: `The post names ${toolCount} technical skills and tools. Few people know all of them${isEarly(level.level) ? ", least of all at entry level" : ""}. It is often a wish list: apply if you have the core ones, and ask which are used every day.`,
      severity: isEarly(level.level) ? "medium" : "low",
      evidence: [...skills.technical, ...skills.tool].slice(0, 8).map((s) => s.name),
    });
  }
  if (hiddenExperience) {
    redFlags.push({
      id: "hidden-experience",
      title: "Experience asked for an early-career role",
      detail: hiddenExperience,
      severity: "low",
      evidence: [headline!.text],
    });
  }
  const sevRank: Record<Severity, number> = { high: 3, medium: 2, low: 1 };
  redFlags.sort((a, b) => sevRank[b.severity] - sevRank[a.severity]);

  const education = { requirement: degreeRequirement(text), gradYears: extractGradYears(text), grades: extractGrades(text) };
  const workMode = detectWorkMode(text);
  const sponsorship = detectSponsorship(text);
  const salaries = extractSalaries(text);
  const employmentTypes = detectEmploymentTypes(text);
  const locations = extractLocations(text);

  // questions to ask
  const q: string[] = [];
  if (!salaries.length) q.push("What is the pay range for this role, and how is it structured (base, bonus, stipend)?");
  if (!workMode.mode) q.push("Is the role remote, hybrid or on-site, and how many days a week in the office?");
  if (sponsorship.status === "not-stated") q.push("If you need a work visa: can the company sponsor one for this role?");
  if (hiddenExperience && headline) q.push(`The post asks for ${describeYears(headline)}. Would internships, co-ops or project work count toward that?`);
  if (toolCount >= 8) q.push("Which of the listed tools are used every day, and which would I learn on the job?");
  if (redFlags.some((f) => f.id === "overload")) q.push("How is work split across the team, and what would my main focus be in the first six months?");
  if (redFlags.some((f) => f.id === "commission" || f.id === "earnings-hype")) q.push("How much of the pay is fixed, and what did people in this role earn in their first year?");
  if (redFlags.some((f) => f.id === "bond")) q.push("What are the exact terms of the bond or service agreement, and what happens if I leave early?");
  if (redFlags.some((f) => f.id === "vague-company")) q.push("Which company is hiring, and who would I report to?");
  if (level.level === "intern") q.push("Is there a chance of a return offer or full-time role after the internship?");
  q.push("What does success look like in the first 90 days?");
  q.push("Who would I work with most closely, and how is training or mentoring handled for someone early in their career?");
  q.push("What are the next steps in the hiring process, and when should I expect to hear back?");

  return {
    title,
    level,
    years: { mentions: yearMentions, headline },
    hiddenExperience,
    mustHaves,
    niceToHaves,
    duties,
    inferred,
    skills,
    education,
    workMode,
    locations,
    employmentTypes,
    sponsorship,
    salaries,
    redFlags,
    questions: q,
  };
}

export const SPONSOR_LABEL: Record<SponsorshipResult["status"], string> = {
  sponsors: "Sponsors visas",
  "no-sponsorship": "Does not sponsor visas",
  "authorization-required": "Must already have the right to work (sponsorship not mentioned)",
  "not-stated": "Not stated",
};

export const MODE_LABEL: Record<NonNullable<WorkModeResult["mode"]>, string> = { remote: "Remote", hybrid: "Hybrid", onsite: "On-site" };

export const CATEGORY_LABEL: Record<SkillCategory, string> = {
  technical: "Technical skills",
  tool: "Tools and software",
  soft: "Soft skills",
  certification: "Certifications",
  language: "Languages",
};

const GRADE_LABEL: Record<GradeMention["kind"], string> = { gpa: "GPA", percent: "Percentage", "uk-class": "Degree class", backlogs: "Backlogs" };

export function educationLines(e: DecodedJob["education"]): string[] {
  const out: string[] = [];
  const r = e.requirement;
  if (r.minimum) out.push(`Required: ${DEGREE_LABEL[r.minimum]}${r.fields.length ? ` in ${r.fields.join(", ")}` : ""}${r.orEquivalent ? " (or equivalent experience)" : ""}`);
  if (r.preferred) out.push(`Preferred: ${DEGREE_LABEL[r.preferred]}`);
  if (!r.minimum && r.fields.length) out.push(`Fields: ${r.fields.join(", ")}`);
  if (r.enrolled) out.push("For current students (enrolled or pursuing a degree)");
  if (e.gradYears.length) out.push(`Graduation year: ${e.gradYears.join(", ")}`);
  for (const g of e.grades) out.push(`${GRADE_LABEL[g.kind]}: ${g.text}`);
  return out;
}

/** Plain-text export. */
export function decodedToText(d: DecodedJob): string {
  const out: string[] = [];
  const sec = (h: string, items: string[]) => {
    if (!items.length) return;
    out.push("", h);
    for (const i of items) out.push(`- ${i}`);
  };
  out.push(`Job post summary${d.title ? `: ${d.title}` : ""}`);
  out.push(`Level (best guess): ${LEVEL_LABEL[d.level.level]} (${d.level.confidence} confidence)`);
  for (const r of d.level.reasons) out.push(`  - ${r}`);
  out.push(`Experience asked: ${d.years.headline ? describeYears(d.years.headline) : "not stated"}`);
  out.push(`Work mode: ${d.workMode.mode ? MODE_LABEL[d.workMode.mode] : "not stated"}${d.workMode.restriction ? ` (${d.workMode.restriction})` : ""}`);
  if (d.locations.length) out.push(`Location: ${d.locations.join("; ")}`);
  if (d.employmentTypes.length) out.push(`Type: ${d.employmentTypes.join(", ")}`);
  out.push(`Pay: ${d.salaries.length ? d.salaries.map(formatSalary).join("; ") : "not stated"}`);
  out.push(`Visa sponsorship: ${SPONSOR_LABEL[d.sponsorship.status]}${d.sponsorship.evidence ? ` ("${d.sponsorship.evidence}")` : ""}`);
  if (d.sponsorship.citizenship) out.push(`Citizenship or clearance: ${d.sponsorship.citizenship}`);
  if (d.hiddenExperience) out.push("", `Note: ${d.hiddenExperience}`);
  sec(d.inferred ? "Must-haves (inferred: the post has no requirements heading)" : "Must-haves", d.mustHaves);
  sec("Nice-to-haves", d.niceToHaves);
  for (const k of Object.keys(d.skills) as SkillCategory[]) {
    sec(CATEGORY_LABEL[k], d.skills[k].map((s) => `${s.name}${s.tier === "nice" ? " (nice to have)" : ""}`));
  }
  sec("Education and eligibility", educationLines(d.education));
  sec("Red flags", d.redFlags.map((f) => `${f.title} (${f.severity}): ${f.detail}${f.evidence.length ? ` Seen: ${f.evidence.join(" | ")}` : ""}`));
  sec("Questions to ask", d.questions);
  out.push("", "Made with a rule-based decoder: check the original post for anything that matters.");
  return out.join("\n");
}
