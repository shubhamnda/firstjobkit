/**
 * Resume and job match: a deterministic, explainable score. No AI, no network.
 *
 * How it works (also shown to users in "How the score works"):
 * 1. The job post is split into sections. Lines under "Requirements" / "Qualifications" (or that
 *    say "must", "required") are must-haves; lines under "Preferred" / "Nice to have" (or that say
 *    "a plus", "preferred") are nice-to-haves; everything else in the role description is "other".
 *    Company blurbs, benefits and legal text are ignored.
 * 2. Terms are taken from those lines: skills from the dictionary (aliases resolved, so "JS" counts
 *    as JavaScript), and repeated words and phrases. Each term gets a weight:
 *    tier (must 3, other 2, nice 1) x kind (skill 1, soft skill 0.5, phrase 0.5) x repetition.
 * 3. A term counts as found when the resume has the skill under any alias, or the phrase with the
 *    same word stems.
 * 4. The score adds up parts, each with fixed points: must-haves 40, other terms 20, nice-to-haves
 *    10, years of experience 10, job title 10, degree 5, resume basics 5. A part the post does not
 *    ask about is left out, and the total is scaled to 100.
 */
import {
  normalizeText,
  countSkills,
  findSkills,
  extractKeyTerms,
  stemTokens,
  containsSequence,
  classifyJobLines,
  extractTitle,
  extractYearsRequired,
  headlineYears,
  describeYears,
  extractDateRanges,
  totalYears,
  degreeRequirement,
  highestDegree,
  DEGREE_RANK,
  DEGREE_LABEL,
  splitResume,
  wordCount,
  tokenize,
  stem,
  isNoise,
} from "@/lib/text";
import type { SkillCategory, LineTier, TieredLine, YearsMention, DegreeLevel, ResumeSectionKind } from "@/lib/text";

export type Tier = "must" | "nice" | "other";

export interface Span {
  start: number;
  end: number;
}

export interface JdTerm {
  /** skill id, or "kw:<stems>" for a phrase */
  key: string;
  label: string;
  kind: "skill" | "keyword";
  category: SkillCategory | null;
  tier: Tier;
  count: number;
  weight: number;
  found: boolean;
  /** where it appears in the (normalized) job post */
  spans: Span[];
  /** where to add it if missing */
  where: string;
}

export interface ScorePart {
  id: "must" | "other" | "nice" | "years" | "title" | "degree" | "basics";
  label: string;
  max: number;
  /** null when the part does not apply to this post */
  earned: number | null;
  detail: string;
}

export interface HygieneCheck {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
}

export interface MatchResult {
  score: number;
  band: { label: string; tone: "ok" | "warn" | "bad" };
  parts: ScorePart[];
  terms: JdTerm[];
  matched: JdTerm[];
  mustMissing: JdTerm[];
  niceMissing: JdTerm[];
  otherMissing: JdTerm[];
  title: { jd: string | null; match: "exact" | "partial" | "none"; missingWords: string[] };
  years: { required: YearsMention | null; resume: number | null; source: "dates" | "statement" | null };
  degree: { required: DegreeLevel | null; preferred: DegreeLevel | null; resume: DegreeLevel | null; orEquivalent: boolean };
  hygiene: HygieneCheck[];
  /** the normalized job post the spans point into */
  jdText: string;
  hasRequirementHeadings: boolean;
  notes: string[];
}

const TIER_WEIGHT: Record<Tier, number> = { must: 3, other: 2, nice: 1 };
const TIER_RANK: Record<Tier, number> = { must: 3, other: 2, nice: 1 };
const SKIP_SECTIONS = new Set(["about", "benefits", "apply", "other"]);

function kindWeight(kind: "skill" | "keyword", cat: SkillCategory | null): number {
  if (kind === "keyword") return 0.5;
  if (cat === "soft") return 0.5;
  if (cat === "language") return 0.75;
  return 1;
}

function whereFor(kind: "skill" | "keyword", cat: SkillCategory | null): string {
  if (kind === "keyword") return "A bullet or your summary, in your own words, if it is true of your work.";
  switch (cat) {
    case "soft":
      return "A bullet that shows it (who you worked with, presented to or led), not only a skills list.";
    case "certification":
      return "Certifications section, only if you hold it or are enrolled (say so).";
    case "language":
      return "Skills or languages line, with your level (for example, fluent or conversational).";
    case "tool":
      return "Skills section, and a bullet or project where you used it.";
    default:
      return "Skills section, and a bullet or project that shows how you used it.";
  }
}

function mapTier(t: LineTier, hasHeadings: boolean): Tier {
  if (t === "must") return "must";
  if (t === "nice") return "nice";
  return hasHeadings ? "other" : "must";
}

const LEVEL_WORDS = new Set(["junior", "jr", "senior", "sr", "intern", "internship", "trainee", "graduate", "grad", "new", "entry", "level", "i", "ii", "iii", "iv", "lead", "principal", "staff", "associate", "summer", "winter", "fall", "spring", "remote", "hybrid", "contract", "temporary", "part", "full", "time"]);

function titleCore(title: string): string[] {
  return tokenize(title)
    .map((t) => t.norm)
    .filter((w) => !LEVEL_WORDS.has(w) && !/^\d+$/.test(w) && !isNoise(w) && w.length > 1);
}

function band(score: number): MatchResult["band"] {
  if (score >= 75) return { label: "Strong match", tone: "ok" };
  if (score >= 60) return { label: "Good match", tone: "ok" };
  if (score >= 40) return { label: "Partial match", tone: "warn" };
  return { label: "Low match", tone: "bad" };
}

export function hygiene(resume: string, sections: ResumeSectionKind[]): HygieneCheck[] {
  const words = wordCount(resume);
  const email = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(resume);
  const phoneMatch = resume.match(/\+?\(?\d[\d\s().-]{7,}\d/g) ?? [];
  const phone = phoneMatch.some((p) => {
    const digits = p.replace(/\D/g, "");
    return digits.length >= 9 && digits.length <= 15 && !/^(?:19|20)\d{2}(?:19|20)\d{2}$/.test(digits);
  });
  const link = /linkedin\.com\/|github\.com\/|behance\.net\/|dribbble\.com\/|https?:\/\/|portfolio/i.test(resume);
  const has = (k: ResumeSectionKind) => sections.includes(k);
  const checks: HygieneCheck[] = [
    { id: "email", label: "Email address", ok: email, detail: email ? "Found." : "Add an email address near your name." },
    { id: "phone", label: "Phone number", ok: phone, detail: phone ? "Found." : "Add a phone number with your country code." },
    {
      id: "experience",
      label: "Experience or projects heading",
      ok: has("experience") || has("projects"),
      detail: has("experience") || has("projects") ? "Found." : 'Use a plain heading such as "Experience" or "Projects" so systems can find your work.',
    },
    { id: "education", label: "Education heading", ok: has("education"), detail: has("education") ? "Found." : 'Use a plain "Education" heading.' },
    { id: "skills", label: "Skills heading", ok: has("skills"), detail: has("skills") ? "Found." : 'Add a "Skills" section listing tools and methods you can back up.' },
    {
      id: "length",
      label: "Length",
      ok: words >= 200 && words <= 1000,
      detail:
        words < 200
          ? `${words} words: short. Most one-page resumes have 300 to 700 words; add detail to your bullets.`
          : words > 1000
            ? `${words} words: long. Early-career resumes usually fit one page; cut older or less relevant lines.`
            : `${words} words.`,
    },
  ];
  checks.push({ id: "links", label: "LinkedIn or portfolio link", ok: link, detail: link ? "Found (not scored)." : "Optional: add a LinkedIn, GitHub or portfolio link (not scored)." });
  return checks;
}

/** Compare a resume with a job post. Both are raw pasted text. `now` decides "Present" in dates. */
export function analyzeMatch(jobPost: string, resumeText: string, now: Date = new Date()): MatchResult {
  const jd = normalizeText(jobPost);
  const resume = normalizeText(resumeText);
  const notes: string[] = [];

  // ---- the post's lines and tiers
  const { lines, hasRequirementHeadings } = classifyJobLines(jd);
  const lineAt = (pos: number): TieredLine | undefined => lines.find((l) => pos >= l.start && pos < l.end);
  const usable = (l: TieredLine | undefined) => !!l && !SKIP_SECTIONS.has(l.section);
  if (!hasRequirementHeadings) {
    notes.push("The post has no requirements or preferred headings, so every skill in the role description counts as a must-have.");
  }

  // ---- skills
  const resumeSkills = new Set(findSkills(resume).map((m) => m.skill.id));
  const terms: JdTerm[] = [];
  const skillSpans: Span[] = [];
  for (const c of countSkills(jd)) {
    let tier: Tier | null = null;
    const spans: Span[] = [];
    for (const m of c.mentions) {
      const l = lineAt(m.start);
      if (!usable(l)) continue;
      spans.push({ start: m.start, end: m.end });
      const t = mapTier(l!.tier, hasRequirementHeadings);
      if (!tier || TIER_RANK[t] > TIER_RANK[tier]) tier = t;
    }
    for (const m of c.mentions) skillSpans.push({ start: m.start, end: m.end });
    if (!tier) continue;
    const kw = kindWeight("skill", c.skill.category);
    terms.push({
      key: c.skill.id,
      label: c.skill.name,
      kind: "skill",
      category: c.skill.category,
      tier,
      count: spans.length,
      weight: TIER_WEIGHT[tier] * kw * (1 + 0.25 * (Math.min(spans.length, 4) - 1)),
      found: resumeSkills.has(c.skill.id),
      spans,
      where: whereFor("skill", c.skill.category),
    });
  }

  // ---- repeated words and phrases (outside skills)
  const inSkill = (s: number, e: number) => skillSpans.some((sp) => s < sp.end && e > sp.start);
  const skipSpan = (s: number, e: number) => inSkill(s, e) || !usable(lineAt(s));
  const raw = extractKeyTerms(jd, { skip: skipSpan });
  const candidates = raw.filter((k) => {
    const n = k.stems.length;
    const tiers = k.positions.map((p) => lineAt(p.start)?.tier);
    const inMust = tiers.includes("must");
    if (k.display.length < 3) return false;
    if (n === 1) return k.count >= 3 || (k.count >= 2 && inMust);
    return k.count >= 2;
  });
  // drop a shorter term when a selected longer one covers all its mentions
  const chosen = candidates
    .filter((k) => !candidates.some((o) => o !== k && o.stems.length > k.stems.length && o.count >= k.count && o.key.includes(k.key)))
    .sort((a, b) => b.count * b.stems.length - a.count * a.stems.length)
    .slice(0, 12);
  const resumeStems = stemTokens(resume);
  for (const k of chosen) {
    let tier: Tier = "nice";
    let any = false;
    for (const p of k.positions) {
      const l = lineAt(p.start);
      if (!l) continue;
      const t = mapTier(l.tier, hasRequirementHeadings);
      if (!any || TIER_RANK[t] > TIER_RANK[tier]) tier = t;
      any = true;
    }
    if (!hasRequirementHeadings && tier === "must") tier = "other";
    terms.push({
      key: `kw:${k.key}`,
      label: k.display,
      kind: "keyword",
      category: null,
      tier,
      count: k.count,
      weight: TIER_WEIGHT[tier] * 0.5 * (1 + 0.25 * (Math.min(k.count, 4) - 1)),
      found: containsSequence(resumeStems, k.stems),
      spans: k.positions,
      where: whereFor("keyword", null),
    });
  }

  terms.sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier] || b.weight - a.weight || a.label.localeCompare(b.label));

  const coverage = (tier: Tier) => {
    const ts = terms.filter((t) => t.tier === tier);
    const total = ts.reduce((s, t) => s + t.weight, 0);
    const got = ts.filter((t) => t.found).reduce((s, t) => s + t.weight, 0);
    return { ts, total, ratio: total > 0 ? got / total : null, found: ts.filter((t) => t.found).length };
  };
  const must = coverage("must");
  const other = coverage("other");
  const nice = coverage("nice");

  const parts: ScorePart[] = [];
  parts.push({
    id: "must",
    label: "Must-have skills and keywords",
    max: 40,
    earned: must.ratio == null ? null : must.ratio * 40,
    detail: must.ratio == null ? "The post names no must-have skills we could find." : `${must.found} of ${must.ts.length} found, weighted by importance.`,
  });
  parts.push({
    id: "other",
    label: "Other skills and keywords in the role",
    max: 20,
    earned: other.ratio == null ? null : other.ratio * 20,
    detail: other.ratio == null ? "None beyond the must-haves." : `${other.found} of ${other.ts.length} found.`,
  });
  parts.push({
    id: "nice",
    label: "Nice-to-haves",
    max: 10,
    earned: nice.ratio == null ? null : nice.ratio * 10,
    detail: nice.ratio == null ? "The post lists no nice-to-haves." : `${nice.found} of ${nice.ts.length} found.`,
  });

  // ---- years of experience
  const required = headlineYears(extractYearsRequired(jd));
  const resumeSections = splitResume(resume);
  const sectionKinds = resumeSections.map((s) => s.kind);
  const workText = resumeSections
    .filter((s) => s.kind === "experience" || (!sectionKinds.includes("experience") && s.kind !== "education" && s.kind !== "projects" && s.kind !== "activities"))
    .map((s) => s.lines.map((l) => l.text).join("\n"))
    .join("\n");
  const ranges = extractDateRanges(workText, now);
  let resumeYears: number | null = ranges.length ? totalYears(ranges) : null;
  let yearsSource: MatchResult["years"]["source"] = ranges.length ? "dates" : null;
  const stated = headlineYears(extractYearsRequired(resume));
  if (stated && stated.min > (resumeYears ?? -1)) {
    resumeYears = stated.min;
    yearsSource = "statement";
  }
  if (!required || required.min === 0) {
    parts.push({ id: "years", label: "Years of experience", max: 10, earned: null, detail: required ? "The post says no experience is needed." : "The post does not ask for a number of years." });
  } else if (resumeYears == null) {
    parts.push({
      id: "years",
      label: "Years of experience",
      max: 10,
      earned: null,
      detail: `The post asks for ${describeYears(required)}. We found no dates in your experience, so this part is not scored. Add start and end months to each role (for example, "Jun 2024 - Present").`,
    });
  } else {
    const ratio = Math.min(1, resumeYears / required.min);
    parts.push({
      id: "years",
      label: "Years of experience",
      max: 10,
      earned: ratio * 10,
      detail: `The post asks for ${describeYears(required)}; your resume shows about ${resumeYears} year${resumeYears === 1 ? "" : "s"}${yearsSource === "dates" ? " from the dates of your roles (overlaps counted once)" : ""}.`,
    });
  }

  // ---- job title
  const jdTitle = extractTitle(jd);
  let titleMatch: MatchResult["title"]["match"] = "none";
  let missingWords: string[] = [];
  if (jdTitle) {
    const core = titleCore(jdTitle);
    if (core.length) {
      const coreStems = core.map(stem);
      const resumeStemSet = new Set(resumeStems);
      missingWords = core.filter((_, i) => !resumeStemSet.has(coreStems[i]));
      titleMatch = containsSequence(resumeStems, coreStems) ? "exact" : missingWords.length < core.length ? "partial" : "none";
      const earned = titleMatch === "exact" ? 10 : ((core.length - missingWords.length) / core.length) * 6;
      parts.push({
        id: "title",
        label: "Job title",
        max: 10,
        earned,
        detail:
          titleMatch === "exact"
            ? `Your resume uses the words of the title "${jdTitle}".`
            : titleMatch === "partial"
              ? `The title is "${jdTitle}". Missing from your resume: ${missingWords.join(", ")}. If it is honest, use the same words in your summary or a project title.`
              : `The title is "${jdTitle}". None of its words appear in your resume. If it fits, name the role in your summary ("Aspiring ${jdTitle}...").`,
      });
    }
  }
  if (!parts.some((p) => p.id === "title")) {
    parts.push({ id: "title", label: "Job title", max: 10, earned: null, detail: 'We could not find the job title. Put it on the first line of the post, or as "Title: ...".' });
  }

  // ---- degree
  const req = degreeRequirement(jd);
  const resumeDegree = highestDegree(resume);
  if (req.minimum) {
    const ok = resumeDegree != null && DEGREE_RANK[resumeDegree] >= DEGREE_RANK[req.minimum];
    parts.push({
      id: "degree",
      label: "Degree",
      max: 5,
      earned: ok ? 5 : 0,
      detail: ok
        ? `The post asks for a ${DEGREE_LABEL[req.minimum].toLowerCase()}; your resume shows one (finished or in progress).`
        : resumeDegree
          ? `The post asks for a ${DEGREE_LABEL[req.minimum].toLowerCase()}; the highest we found is a ${DEGREE_LABEL[resumeDegree].toLowerCase()}.${req.orEquivalent ? " It accepts equivalent experience." : ""}`
          : `The post asks for a ${DEGREE_LABEL[req.minimum].toLowerCase()}; we found no degree in your resume. Write it out (for example, "BSc Computer Science" or "B.Tech").`,
    });
  } else {
    parts.push({ id: "degree", label: "Degree", max: 5, earned: null, detail: "The post does not require a specific degree." });
  }

  // ---- basics
  const checks = hygiene(resume, sectionKinds);
  const scored = checks.filter((c) => c.id !== "links");
  const okCount = scored.filter((c) => c.ok).length;
  parts.push({ id: "basics", label: "Resume basics", max: 5, earned: (okCount / scored.length) * 5, detail: `${okCount} of ${scored.length} checks pass.` });

  // ---- total
  const applicable = parts.filter((p) => p.earned != null);
  const maxSum = applicable.reduce((s, p) => s + p.max, 0);
  const earnedSum = applicable.reduce((s, p) => s + (p.earned ?? 0), 0);
  const score = maxSum > 0 ? Math.round((earnedSum / maxSum) * 100) : 0;

  return {
    score,
    band: band(score),
    parts,
    terms,
    matched: terms.filter((t) => t.found),
    mustMissing: terms.filter((t) => !t.found && t.tier === "must"),
    niceMissing: terms.filter((t) => !t.found && t.tier === "nice"),
    otherMissing: terms.filter((t) => !t.found && t.tier === "other"),
    title: { jd: jdTitle, match: titleMatch, missingWords },
    years: { required, resume: resumeYears, source: yearsSource },
    degree: { required: req.minimum, preferred: req.preferred, resume: resumeDegree, orEquivalent: req.orEquivalent },
    hygiene: checks,
    jdText: jd,
    hasRequirementHeadings,
    notes,
  };
}

/** Plain-text report for copying or downloading. */
export function reportToText(r: MatchResult): string {
  const out: string[] = [];
  out.push(`Resume and job match${r.title.jd ? `: ${r.title.jd}` : ""}`);
  out.push(`Score: ${r.score} / 100 (${r.band.label}). A rough guide from keyword overlap, not a prediction.`);
  out.push("");
  out.push("Breakdown");
  for (const p of r.parts) {
    out.push(`- ${p.label}: ${p.earned == null ? "not scored" : `${Math.round(p.earned)} / ${p.max}`}. ${p.detail}`);
  }
  const list = (title: string, ts: JdTerm[], withWhere: boolean) => {
    if (!ts.length) return;
    out.push("", title);
    for (const t of ts) out.push(`- ${t.label}${withWhere ? `: ${t.where}` : ""}`);
  };
  list("Missing must-haves (most important first)", r.mustMissing, true);
  list("Missing from the rest of the role", r.otherMissing, true);
  list("Missing nice-to-haves", r.niceMissing, true);
  list("Already in your resume", r.matched, false);
  out.push("", "Resume basics");
  for (const c of r.hygiene) out.push(`- ${c.ok ? "OK" : "Fix"}: ${c.label}. ${c.detail}`);
  out.push("", "Only add skills you have and can talk about in an interview.");
  return out.join("\n");
}
