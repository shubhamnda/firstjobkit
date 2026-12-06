/**
 * Reading a job post: title, must-have and nice-to-have lines, work mode, location, visa
 * sponsorship, employment type and a level guess. All rule-based and explainable: each answer
 * carries the words it was based on.
 */
import { splitJobPost, detectHeading, JOB_HEADINGS } from "./sections";
import type { JobSectionKind, Line } from "./sections";
import { stripBullet } from "./normalize";

// ---------------------------------------------------------------- title

const ROLE_NOUN =
  /\b(?:engineer|developer|programmer|analyst|manager|intern|internship|associate|designer|specialist|coordinator|consultant|assistant|executive|officer|representative|rep|scientist|lead|administrator|admin|accountant|auditor|technician|nurse|teacher|tutor|writer|copywriter|editor|marketer|strategist|architect|recruiter|trainee|apprentice|graduate|fellow|fellowship|agent|clerk|adviser|advisor|planner|buyer|producer|researcher|director|head|partner|controller|bookkeeper|cashier|receptionist|therapist|pharmacist|paralegal|counsel|lawyer|attorney|tester|operator|supervisor|merchandiser|ambassador|generalist|owner|instructor|educator|hygienist|biller|coder|scheduler|dispatcher|underwriter|actuary|economist|statistician|investigator|organizer|organiser|curator|illustrator|animator|photographer|videographer|chef|cook|driver|mechanic|electrician|welder|machinist|inspector|surveyor|estimator|crew|member|worker|staff|lecturer|professor|postdoc|co-op|sde|swe)s?\b/i;

/** Best guess at the job title (first short line naming a role, or a "Title:" label). */
export function extractTitle(text: string): string | null {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  for (const l of lines.slice(0, 40)) {
    const m = l.match(/^(?:job\s*title|title|position|role|designation|job\s*role|opening)\s*[:\-–]\s*(.{3,90})$/i);
    if (m) return cleanTitle(m[1]);
  }
  for (const l of lines.slice(0, 6)) {
    const t = stripBullet(l.replace(/^#+\s*|\*\*/g, ""));
    const wc = t.split(/\s+/).length;
    if (wc > 12 || /[.!?]$/.test(t) || t.length > 100) continue;
    if (detectHeading(t, JOB_HEADINGS)) continue;
    if (/^(?:about|we are|we're|join|at |company|location|salary)/i.test(t)) continue;
    if (ROLE_NOUN.test(t)) return cleanTitle(t);
  }
  const hiring = text.match(/\b(?:looking for|hiring|seeking|recruiting)\s+(?:an?\s+)?(?:talented\s+|motivated\s+|passionate\s+|driven\s+)*([A-Z][\w/&+-]*(?:\s+[A-Z(][\w/&+()-]*){0,5})/);
  if (hiring && ROLE_NOUN.test(hiring[1])) return cleanTitle(hiring[1]);
  return null;
}

function cleanTitle(t: string): string {
  let s = t.replace(/\*\*/g, "").trim();
  const parts = s.split(/\s+[|–—]\s+|\s+-\s+/);
  if (parts.length > 1) s = parts.find((p) => ROLE_NOUN.test(p)) ?? parts[0];
  s = s.replace(/\s+at\s+[A-Z][\w&.' -]*$/, "").replace(/\s*\((?:m\/f\/d|f\/m\/d|m\/w\/d|all genders)\)\s*$/i, "");
  return s.trim().replace(/[,:;]$/, "");
}

// ---------------------------------------------------------------- requirement lines

export type LineTier = "must" | "nice" | "duty" | "other";

export const NICE_INLINE =
  /\b(?:preferred|preferably|a plus|is a plus|are a plus|plus if|nice[- ]to[- ]have|good[- ]to[- ]have|desirable|desired|bonus|advantageous|an advantage|is an advantage|ideally|would be great|would be nice|not required|not essential|not mandatory|optional|extra credit)\b/i;
export const MUST_INLINE = /\b(?:must|required|requirement|mandatory|essential|minimum|need to have|you have|you need|is a must)\b/i;

/** Lines about applying, visas or equal opportunity are never requirements, whatever section they sit in. */
const ADMIN_LINE = /^(?:apply|to apply|how to apply|send (?:your|us)|submit|email (?:your|us)|please (?:apply|send|submit|note))\b|\bequal (?:opportunity|employment)\b|\bsponsor\w*\b|\breasonable accommodations?\b/i;

/** How a line of a job post should count, from its own words and the section it is in. */
export function lineTier(line: string, section: JobSectionKind): LineTier {
  if (ADMIN_LINE.test(line)) return "other";
  if (NICE_INLINE.test(line)) return "nice";
  if (section === "preferred") return "nice";
  if (section === "requirements") return "must";
  if (MUST_INLINE.test(line) && section !== "benefits" && section !== "about" && section !== "apply") return "must";
  if (section === "responsibilities") return "duty";
  return "other";
}

export interface TieredLine extends Line {
  tier: LineTier;
  section: JobSectionKind;
}

export interface JobLines {
  lines: TieredLine[];
  /** true when the post has a requirements or preferred heading */
  hasRequirementHeadings: boolean;
}

/** Every line of a job post with its tier. */
export function classifyJobLines(text: string): JobLines {
  const sections = splitJobPost(text);
  const lines: TieredLine[] = [];
  let hasRequirementHeadings = false;
  for (const s of sections) {
    if (s.kind === "requirements" || s.kind === "preferred") hasRequirementHeadings = true;
    for (const l of s.lines) lines.push({ ...l, tier: lineTier(l.text, s.kind), section: s.kind });
  }
  return { lines, hasRequirementHeadings };
}

// ---------------------------------------------------------------- work mode and location

export type WorkMode = "remote" | "hybrid" | "onsite";

export interface WorkModeResult {
  mode: WorkMode | null;
  /** the words it was based on */
  evidence: string[];
  /** "Remote (US only)", "must live in Ontario" */
  restriction: string | null;
}

const REMOTE_RE = /\b(?:fully remote|100% remote|remote[- ]first|remote[- ]friendly|work from (?:home|anywhere)|wfh|work remotely|working remotely|distributed team|telecommut\w*|remote(?![- ](?:sensing|monitoring|control|patient|access|support|desktop|server|location|sites?)))\b/gi;
const NOT_REMOTE_RE = /\b(?:not (?:a )?remote|no remote|non[- ]remote|remote work (?:is )?not (?:available|possible|an option))\b/i;
const HYBRID_RE = /\bhybrid\b|\b\d(?:\s*-\s*\d)?\s*days?\s*(?:a|per|each|every)\s*week\s*(?:in|at|from)\s*(?:the|our)?\s*office\b|\b(?:in[- ]office|on[- ]?site)\s*\d(?:\s*-\s*\d)?\s*days?\b/gi;
const ONSITE_RE = /\b(?:on[- ]?site|in[- ]office|in[- ]person|office[- ]based|work from (?:the )?office|wfo|must (?:be able to )?commute|relocation (?:is )?required|must relocate|not (?:a )?remote)\b/gi;

function allMatches(re: RegExp, text: string): string[] {
  re.lastIndex = 0;
  return [...new Set((text.match(re) ?? []).map((s) => s.trim()))];
}

/** Remote, hybrid or on-site, with the words that say so. */
export function detectWorkMode(text: string): WorkModeResult {
  const hybrid = allMatches(HYBRID_RE, text);
  const notRemote = NOT_REMOTE_RE.test(text);
  const remote = notRemote ? [] : allMatches(REMOTE_RE, text);
  const onsite = allMatches(ONSITE_RE, text);
  let mode: WorkMode | null = null;
  let evidence: string[] = [];
  if (hybrid.length) {
    mode = "hybrid";
    evidence = hybrid;
  } else if (remote.length && onsite.length) {
    const strong = remote.some((r) => /fully|100%|first|anywhere/i.test(r));
    mode = strong ? "remote" : "hybrid";
    evidence = [...remote, ...onsite];
  } else if (remote.length) {
    mode = "remote";
    evidence = remote;
  } else if (onsite.length) {
    mode = "onsite";
    evidence = onsite;
  }
  const r =
    text.match(/\bremote\s*\(([^)\n]{2,40})\)/i) ??
    text.match(/\bremote\s+(?:within|in|across|from)\s+(?:the\s+)?([A-Z][\w.]*(?:[ ,]+[A-Z][\w.]*){0,3})/) ??
    text.match(/\bmust (?:be (?:located|based)|reside|live) (?:in|within) ([^.\n;]{2,50})/i);
  return { mode, evidence: evidence.slice(0, 4), restriction: r ? r[0].trim() : null };
}

/** Locations named in the post ("Location: Pune, India", "based in London"). */
export function extractLocations(text: string): string[] {
  const out: string[] = [];
  const add = (s: string) => {
    const v = s.replace(/[*_]/g, "").replace(/[.;,]+$/, "").trim();
    if (v && v.length <= 90 && !out.some((o) => o.toLowerCase() === v.toLowerCase())) out.push(v);
  };
  for (const l of text.split("\n")) {
    const m = l.trim().match(/^(?:[*_]*)(?:job |work |office )?locations?(?:[*_]*)\s*[:\-–]\s*(.+)$/i);
    if (m) add(m[1]);
  }
  const re = /\b(?:based (?:in|out of)|located in|office (?:is )?in|offices in|position is in|role is in)\s+([A-Z][\w.'-]*(?:[ ,]+(?:[A-Z][\w.'-]*|and)){0,4})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) add(m[1]);
  return out.slice(0, 5);
}

// ---------------------------------------------------------------- visa sponsorship

export type SponsorshipStatus = "sponsors" | "no-sponsorship" | "authorization-required" | "not-stated";

export interface SponsorshipResult {
  status: SponsorshipStatus;
  evidence: string | null;
  /** citizenship or security-clearance requirement, if stated */
  citizenship: string | null;
}

const NO_SPONSOR_RE =
  /[^.\n]*\b(?:(?:not|unable to|cannot|can't|won't|will not|do not|does not|don't|are not able to|is not able to|not able to)\s+(?:be able to\s+)?(?:(?:provide|offer|support|consider|currently)\s+(?:\w+\s+){0,4})?sponsor\w*|sponsorship (?:is )?(?:not|un)available|no (?:visa |work visa |immigration )?sponsorship|without (?:the need for |requiring )?(?:current or future |now or in the future |any )?(?:visa |employer |company |immigration )?sponsorship|not (?:eligible|able) (?:for|to) (?:visa )?sponsorship|sponsorship will not be)[^.\n]*/i;
const SPONSOR_RE =
  /[^.\n]*\b(?:(?:visa|work permit|h-?1b|immigration|relocation and visa|skilled worker(?: visa)?) (?:sponsorship|support) (?:is |will be |can be )?(?:available|provided|offered|possible)|(?:we|company|employer) (?:can|will|do|does|are able to|is able to|are happy to|is happy to|are willing to)\s+(?:also\s+)?sponsor|sponsorship (?:is |can be |may be )?(?:available|provided|offered|possible|considered)|(?:offer|provide)s? (?:visa |work visa )?sponsorship|open to sponsor\w*|willing to sponsor|certificate of sponsorship|visa support)[^.\n]*/i;
const AUTH_RE =
  /[^.\n]*\b(?:must (?:be|have) (?:legally )?(?:authori[sz]ed|eligible|the right|a valid (?:work permit|visa|right to work))|(?:valid |legal )?(?:work authori[sz]ation|right to work|work permit|work rights)(?: is)? (?:required|needed|in)|eligible to work in|authori[sz]ed to work in|legally (?:able|allowed|entitled) to work)[^.\n]*/i;
const CITIZEN_RE =
  /\b(?:(?:us|u\.s\.|uk|british|canadian|australian|singapore(?:an)?|indian|eu)\s+citizens?(?:hip)?(?: (?:only|required|is required))?|citizens only|citizenship (?:is )?required|(?:active |secret |top secret |security )clearance|pr holders?|permanent residents? only|green card holders?)\b/i;

/** What the post says about visa sponsorship and work authorization. */
export function detectSponsorship(text: string): SponsorshipResult {
  const cit = text.match(CITIZEN_RE);
  const citizenship = cit ? cit[0].trim() : null;
  const no = text.match(NO_SPONSOR_RE);
  if (no) return { status: "no-sponsorship", evidence: no[0].trim(), citizenship };
  const yes = text.match(SPONSOR_RE);
  if (yes) return { status: "sponsors", evidence: yes[0].trim(), citizenship };
  const auth = text.match(AUTH_RE);
  if (auth) return { status: "authorization-required", evidence: auth[0].trim(), citizenship };
  return { status: "not-stated", evidence: null, citizenship };
}

// ---------------------------------------------------------------- employment type

export type EmploymentType = "internship" | "full-time" | "part-time" | "contract" | "temporary" | "apprenticeship" | "freelance";

export function detectEmploymentTypes(text: string): EmploymentType[] {
  const t: EmploymentType[] = [];
  if (/\bintern(?:ship)?s?\b|\bco-?op\b|\bplacement year\b|\bindustrial placement\b/i.test(text)) t.push("internship");
  if (/\bfull[- ]?time\b|\bpermanent\b/i.test(text)) t.push("full-time");
  if (/\bpart[- ]?time\b/i.test(text)) t.push("part-time");
  if (/\bcontract(?:or)?\b(?! (?:management|drafting|review|negotiation))|\bfixed[- ]term\b|\bc2c\b|\bc2h\b/i.test(text)) t.push("contract");
  if (/\btemporary\b|\btemp\b|\bseasonal\b/i.test(text)) t.push("temporary");
  if (/\bapprentice(?:ship)?\b/i.test(text)) t.push("apprenticeship");
  if (/\bfreelance\b|\bgig\b/i.test(text)) t.push("freelance");
  return t;
}

// ---------------------------------------------------------------- level

export type RoleLevel = "intern" | "new-grad" | "entry" | "mid" | "senior";

export const LEVEL_LABEL: Record<RoleLevel, string> = {
  intern: "Internship",
  "new-grad": "New graduate",
  entry: "Entry level",
  mid: "Mid level",
  senior: "Senior",
};

export interface LevelGuess {
  level: RoleLevel;
  confidence: "low" | "medium" | "high";
  reasons: string[];
  /** true when the title alone reads as early-career */
  titleSaysEarly: boolean;
}

/**
 * Guess the level from the title, the wording and the years asked. Each signal adds points to a
 * level; the reasons list says which signals fired.
 */
export function guessLevel(title: string | null, text: string, minYears: number | null): LevelGuess {
  const score: Record<RoleLevel, number> = { intern: 0, "new-grad": 0, entry: 0, mid: 0, senior: 0 };
  const reasons: string[] = [];
  const t = title ?? "";
  let titleSaysEarly = false;
  const bump = (l: RoleLevel, n: number, why: string) => {
    score[l] += n;
    if (!reasons.includes(why)) reasons.push(why);
  };

  if (/\bintern(?:ship)?\b|\bco-?op\b|\bplacement\b|\bsummer analyst\b/i.test(t)) {
    bump("intern", 6, `The title says "${t.match(/intern(?:ship)?|co-?op|placement|summer analyst/i)![0]}".`);
    titleSaysEarly = true;
  }
  if (/\bnew grad(?:uate)?\b|\bgraduate (?:trainee|programme|program|scheme|engineer|analyst|developer)\b|\buniversity grad(?:uate)?\b|\bcampus\b|\bearly career\b|\bfreshers?\b|\bgraduate\b/i.test(t)) {
    bump("new-grad", 6, "The title is aimed at graduates.");
    titleSaysEarly = true;
  }
  if (/\btrainee\b|\bapprentice/i.test(t)) {
    bump("entry", 4, "The title says trainee or apprentice.");
    titleSaysEarly = true;
  }
  if (/\bjunior\b|\bjr\.?\b|\bentry[- ]level\b|\bassociate\b(?! (?:director|manager|partner|principal|vice))|\b(?:I|1)\s*$/i.test(t)) {
    bump("entry", 5, "The title reads as entry level (junior, associate or level I).");
    titleSaysEarly = true;
  }
  if (/\b(?:II|2|mid[- ]level|intermediate)\b/.test(t)) bump("mid", 4, "The title has a level II or mid-level marker.");
  if (/\b(?:III|IV|senior|sr\.?|lead|principal|staff|head of|director|vp|vice president|chief)\b/i.test(t)) bump("senior", 6, "The title has a senior marker (senior, lead, principal, director).");
  else if (/\bmanager\b/i.test(t) && !/\b(?:account|community|social media|office|project coordinator|assistant)\s+manager\b/i.test(t)) bump("mid", 2, "Manager titles usually expect some experience.");

  if (/\b(?:internship|summer intern|intern(?:s)? will|duration of (?:the )?internship|stipend)\b/i.test(text)) bump("intern", 2, "The post talks about an internship or stipend.");
  if (/\b(?:recent graduates?|new graduates?|graduating (?:in|students?)|class of 20\d\d|final[- ]year students?|20\d\d (?:graduates|grads|batch|passouts?)|fresh graduates?)\b/i.test(text)) bump("new-grad", 2, "The post invites recent or upcoming graduates.");
  if (/\b(?:entry[- ]level|no (?:prior )?experience (?:is )?(?:required|necessary|needed)|freshers? (?:welcome|can apply|eligible))\b/i.test(text)) bump("entry", 2, "The post says no experience is needed or calls itself entry level.");
  if (/\b(?:mentor(?:ing)? (?:junior|other) |lead a team of|manage a team of|people management|direct reports)\b/i.test(text)) bump("senior", 2, "The post expects you to lead or manage people.");

  if (minYears != null) {
    if (minYears === 0) {
      bump("entry", 1, "It asks for no years of experience.");
      bump("new-grad", 1, "It asks for no years of experience.");
    } else if (minYears <= 1) bump("entry", 2, `It asks for about ${minYears} year of experience.`);
    else if (minYears <= 3) {
      bump("mid", 2, `It asks for ${minYears}+ years of experience.`);
      bump("entry", 1, `It asks for ${minYears}+ years of experience.`);
    } else if (minYears <= 6) bump(minYears >= 5 ? "senior" : "mid", 3, `It asks for ${minYears}+ years of experience.`);
    else bump("senior", 4, `It asks for ${minYears}+ years of experience.`);
  }

  const order: RoleLevel[] = ["intern", "new-grad", "entry", "mid", "senior"];
  let best: RoleLevel = "entry";
  let bestN = -1;
  for (const l of order) if (score[l] > bestN) [best, bestN] = [l, score[l]];
  const second = Math.max(...order.filter((l) => l !== best).map((l) => score[l]));
  const confidence = bestN >= 5 && bestN - second >= 3 ? "high" : bestN >= 3 ? "medium" : "low";
  if (bestN <= 0) reasons.push("No clear level signals: the title and wording do not say.");
  return { level: best, confidence, reasons, titleSaysEarly };
}
