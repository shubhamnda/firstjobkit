/**
 * Split a job post or a resume into sections by their headings.
 *
 * A heading is a short line (8 words or fewer) that matches a known pattern, optionally in
 * Markdown (#, **) or followed by a colon. "Requirements: Python, SQL" counts as a heading with
 * its content on the same line. Text before the first heading goes in the `initial` section.
 */

export interface Line {
  text: string;
  start: number;
  end: number;
}

export interface Section<K extends string> {
  kind: K;
  /** heading as written, or null for the text before the first heading */
  heading: string | null;
  start: number;
  end: number;
  lines: Line[];
}

export interface HeadingRule<K extends string> {
  kind: K;
  re: RegExp;
  /**
   * For labels such as "Location: Pune": when written with content on the same line, the label
   * covers that line only and the lines after it stay in the section before.
   */
  oneLine?: boolean;
}

/** Split text into lines with offsets (keeps empty lines out). */
export function splitLines(text: string): Line[] {
  const out: Line[] = [];
  let pos = 0;
  for (const raw of text.split("\n")) {
    const lead = raw.length - raw.trimStart().length;
    const t = raw.trim();
    if (t) out.push({ text: t, start: pos + lead, end: pos + lead + t.length });
    pos += raw.length + 1;
  }
  return out;
}

/** Strip Markdown and bullet decoration from a possible heading. */
function headingText(line: string): string {
  return line
    .replace(/^[#>*_\s-]+/, "")
    .replace(/[*_#\s]+$/, "")
    .replace(/[:：.]\s*$/, "")
    .trim();
}

/**
 * Which section kind a line starts, if it is a heading. Returns the kind and whether content
 * follows the heading on the same line ("Requirements: Python, SQL").
 */
export function detectHeading<K extends string>(
  line: string,
  rules: HeadingRule<K>[],
): { kind: K; inline: boolean; oneLine: boolean } | null {
  const tryText = (h: string) => {
    if (!h || h.length > 70) return null;
    const words = h.split(/\s+/).length;
    if (words > 8) return null;
    for (const r of rules) if (r.re.test(h)) return r;
    return null;
  };
  const whole = tryText(headingText(line));
  if (whole) return { kind: whole.kind, inline: false, oneLine: false };
  const colon = line.indexOf(":");
  if (colon > 0 && colon <= 45 && line.length - colon > 2) {
    const r = tryText(headingText(line.slice(0, colon)));
    if (r) return { kind: r.kind, inline: true, oneLine: !!r.oneLine };
  }
  return null;
}

export function splitSections<K extends string>(text: string, rules: HeadingRule<K>[], initial: K): Section<K>[] {
  const lines = splitLines(text);
  const out: Section<K>[] = [];
  let cur: Section<K> = { kind: initial, heading: null, start: 0, end: 0, lines: [] };
  for (const l of lines) {
    const h = detectHeading(l.text, rules);
    if (h) {
      const prevKind = cur.kind;
      if (cur.lines.length || cur.heading) out.push(cur);
      const colon = l.text.indexOf(":");
      const heading = h.inline ? l.text.slice(0, colon).trim() : l.text;
      cur = { kind: h.kind, heading, start: l.start, end: l.end, lines: [] };
      if (h.inline) {
        const rest = l.text.slice(colon + 1);
        const lead = rest.length - rest.trimStart().length;
        const s = l.start + colon + 1 + lead;
        cur.lines.push({ text: rest.trim(), start: s, end: l.end });
      }
      if (h.oneLine) {
        out.push(cur);
        cur = { kind: prevKind, heading: null, start: l.end, end: l.end, lines: [] };
      }
    } else {
      if (!cur.lines.length && !cur.heading) cur.start = l.start;
      cur.lines.push(l);
      cur.end = l.end;
    }
  }
  if (cur.lines.length || cur.heading) out.push(cur);
  return out;
}

// ---------------------------------------------------------------- job posts

export type JobSectionKind =
  | "intro"
  | "about"
  | "responsibilities"
  | "requirements"
  | "preferred"
  | "benefits"
  | "apply"
  | "other";

const hx = (s: string) => new RegExp(`^(?:${s})$`, "i");

export const JOB_HEADINGS: HeadingRule<JobSectionKind>[] = [
  {
    kind: "other",
    oneLine: true,
    re: hx(
      "(?:job |work |office )?location|locations|based in|salary(?: range)?|pay(?: range)?|stipend|ctc|compensation|employment type|job type|contract type|duration|start date|work mode|workplace type|department|team|reports to|industry|openings|deadline|apply by|posted|company|employer|job id|req(?:uisition)? id|shift|hours|working hours",
    ),
  },
  {
    kind: "preferred",
    re: hx(
      "(?:preferred|desired|desirable|additional|bonus|nice[- ]to[- ]have|good[- ]to[- ]have|optional)(?: (?:qualifications?|skills?|experience|requirements?|criteria|points?))?(?: \\(?.*\\)?)?|nice[- ]to[- ]haves?|bonus points?(?: if.*)?|(?:it'?s |it would be )?(?:a |an )?(?:plus|bonus|extra credit)(?: if.*)?|pluses|(?:you )?(?:might|may) also have|ideally(?:,)? you(?:'ll| will)? (?:have|bring)|what would make you stand out|stand out if.*|even better if.*|extra points?(?: for.*)?",
    ),
  },
  {
    kind: "requirements",
    re: hx(
      "(?:minimum |basic |required |essential |key |core |must[- ]have |job |the |role )?(?:requirements?|qualifications?|skills?(?: (?:and|&) (?:experience|qualifications?|abilities))?|criteria|competenc(?:y|ies)|experience(?: required)?|eligibility(?: criteria)?|prerequisites)(?: (?:and|&) (?:skills|experience|qualifications?))?|what (?:you(?:'ll)?|we(?:'re)?) (?:need|bring|are looking for|look for|be looking for|will need|should have)|what we(?:'re| are) looking for|what you(?:'ll| will)? bring(?: to the (?:team|table|role))?|who you are|about you|you (?:have|bring|are|might be|should have)|your (?:profile|background|skills|experience|qualifications)|(?:desired |candidate |ideal )?(?:candidate )?profile|ideal candidate|the ideal candidate|must[- ]haves?|is this you\\??|who we(?:'re| are) looking for|we(?:'re| are) looking for(?: someone who)?|to be successful(?: in this role)?(?:,? you(?:'ll| will) (?:need|have))?|requirements and skills|knowledge,? skills,? (?:and|&) abilities|education (?:and|&) experience",
    ),
  },
  {
    kind: "responsibilities",
    re: hx(
      "(?:key |main |core |primary |your |job |role |the )?(?:responsibilities|duties|accountabilities|tasks)(?: (?:and|&) (?:duties|responsibilities|requirements))?|what you(?:'ll| will)? (?:do|be doing|work on|own|achieve)|what the job involves|the (?:role|job|position|opportunity)|(?:about|in) (?:the|this) (?:role|job|position)|your (?:role|mission|impact|day[- ]to[- ]day)|role (?:overview|summary|description)|job (?:description|summary|overview)|position (?:summary|overview|description)|day[- ]to[- ]day|a day in the life|what your day looks like|how you(?:'ll| will) (?:contribute|make an impact)|you will|you(?:'ll| will) be|summary|overview",
    ),
  },
  {
    kind: "benefits",
    re: hx(
      "(?:our |the |employee )?(?:benefits|perks)(?: (?:and|&) (?:perks|benefits))?|what we offer|what(?:'s| is) in it for you|why (?:join us|join|you(?:'ll| will) love (?:it|working here)|work (?:with|for) us)|compensation(?: (?:and|&) benefits)?|salary(?: (?:and|&) benefits)?|pay|stipend|we offer|our offer|rewards",
    ),
  },
  {
    kind: "about",
    re: hx(
      "about (?:us|the company|the team|our team|our company|the organi[sz]ation|[\\w&.' -]{2,30})|who we are|our (?:mission|story|team|values|culture)|company (?:overview|description|profile)|the company|the team",
    ),
  },
  {
    kind: "apply",
    re: hx(
      "how to apply|to apply|application process|next steps|interview process|our hiring process|equal (?:opportunity|employment)(?: employer)?|eeo statement|diversity(?: (?:and|&) inclusion)?(?: statement)?|additional information",
    ),
  },
];

/** Split a job post into its sections. */
export function splitJobPost(text: string): Section<JobSectionKind>[] {
  return splitSections(text, JOB_HEADINGS, "intro");
}

// ---------------------------------------------------------------- resumes

export type ResumeSectionKind =
  | "header"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications"
  | "awards"
  | "activities"
  | "other";

export const RESUME_HEADINGS: HeadingRule<ResumeSectionKind>[] = [
  { kind: "summary", re: hx("(?:professional |career |personal )?(?:summary|profile|objective|about me|overview)|summary of qualifications") },
  {
    kind: "experience",
    re: hx(
      "(?:relevant |professional |work |industry |employment |career |research |internship |teaching |clinical )?(?:experience|history|internships?)(?: (?:and|&) (?:internships?|projects|leadership))?|employment(?: history)?|work history|career history|positions held",
    ),
  },
  { kind: "education", re: hx("(?:education|academic)(?:al)?(?: (?:background|history|qualifications?|details|and training|& training))?|academics|qualifications|educational qualifications") },
  {
    kind: "skills",
    re: hx(
      "(?:technical |core |key |relevant |professional |computer |software |additional |hard |soft )?(?:skills|competencies|proficiencies|expertise|technologies|tools)(?: (?:and|&) (?:tools|technologies|interests|languages|certifications|abilities|expertise))?|tech stack|skills summary|areas of expertise",
    ),
  },
  { kind: "projects", re: hx("(?:academic |personal |key |selected |relevant |side |research |course |capstone )?projects?(?: (?:and|&) (?:research|publications))?|portfolio") },
  { kind: "certifications", re: hx("(?:licenses?|licences?|certifications?|certificates?|courses?|training|coursework|relevant coursework)(?: (?:and|&) (?:certifications?|licenses?|training|courses?))?") },
  { kind: "awards", re: hx("(?:honou?rs|awards|achievements|accomplishments|scholarships)(?: (?:and|&) (?:awards|honou?rs|achievements|activities))?") },
  {
    kind: "activities",
    re: hx(
      "(?:extra[- ]?curricular|co[- ]?curricular|leadership|volunteer(?:ing)?|community)(?: (?:activities|experience|involvement|work|service))?(?: (?:and|&) (?:activities|leadership|volunteering|interests))?|activities|positions of responsibility|interests|hobbies|languages|publications|references",
    ),
  },
];

/** Split a resume into its sections. Text before the first heading is the "header" (name, contact). */
export function splitResume(text: string): Section<ResumeSectionKind>[] {
  return splitSections(text, RESUME_HEADINGS, "header");
}
