/**
 * Keywords across job posts: which skills, tools, certifications and short phrases several job posts
 * share, and which only one asks for. Deterministic, no AI, no network.
 *
 * How it works:
 * 1. Each post is cleaned (normalizeText) and split into lines and sections. Company blurbs,
 *    benefits, "how to apply" and one-line facts (location, salary) are left out, as in the ATS
 *    checker. If that leaves nothing, the whole post is used.
 * 2. Skills come from the shared skills dictionary (aliases resolved, so "JS" counts as JavaScript).
 * 3. Other terms are runs of 1 to 3 content words (stopwords, job-post filler and generic verbs
 *    removed), counted by word stems so "dashboard" and "dashboards" are one term.
 * 4. A term counts for a post when it appears there at least once. Phrases that appear in only one
 *    post are kept only when that post repeats them, so one-off wording does not flood the list.
 * 5. A shorter phrase that only ever appears inside a longer one ("power" inside "power bi") is
 *    dropped in favour of the longer one.
 * 6. Optional: a resume (CV) is checked for each term: skills under any alias, phrases by stems.
 */
import {
  classifyJobLines,
  containsSequence,
  countSkills,
  extractKeyTerms,
  findSkills,
  normalizeText,
  stemTokens,
} from "@/lib/text";
import type { SkillCategory, TieredLine } from "@/lib/text";

export const MIN_POSTS = 2;
export const MAX_POSTS = 6;

export interface PostInput {
  label: string;
  text: string;
}

export type Group = "all" | "most" | "some" | "one";

export interface CompareTerm {
  /** skill id, or "kw:<stems>" for a phrase */
  key: string;
  label: string;
  kind: "skill" | "phrase";
  category: SkillCategory | null;
  /** mentions in each compared post, in order */
  counts: number[];
  /** how many posts mention it */
  posts: number;
  /** mentions across all posts */
  total: number;
  group: Group;
  /** null when no resume was given */
  inResume: boolean | null;
}

export interface CompareResult {
  /** labels of the compared (non-empty) posts */
  labels: string[];
  terms: CompareTerm[];
  groups: Record<Group, CompareTerm[]>;
  /** terms only one post asks for, per post */
  onlyIn: CompareTerm[][];
  /** terms in two or more posts */
  shared: CompareTerm[];
  resume: { given: boolean; sharedFound: CompareTerm[]; sharedMissing: CompareTerm[] };
  notes: string[];
}

export const GROUP_NAME: Record<Group, string> = {
  all: "In every post",
  most: "In most posts",
  some: "In some posts",
  one: "In only one post",
};

export const CATEGORY_NAME: Record<SkillCategory, string> = {
  technical: "Skill",
  tool: "Tool",
  soft: "Soft skill",
  certification: "Certification",
  language: "Language",
};

/** Sections whose words say nothing about the job itself. */
const SKIP_SECTIONS = new Set(["about", "benefits", "apply", "other"]);

/** Job-post words that are about logistics, not skills: never a keyword on their own. */
const LOGISTICS = new Set(
  `remote hybrid onsite site office location locations based salary ctc lpa stipend annum pay paid month monthly hour hourly
  inr usd gbp eur aud cad sgd lakh lakhs email resume cv cover letter deadline immediate joiner joiners joining notice period
  shift shifts permanent temporary contract fulltime parttime week weekly daily hours`.split(/\s+/).filter(Boolean),
);

/** Describing words that carry no skill on their own ("clear communication" keeps only the skill). */
const WEAK_EDGE = new Set(
  `clear advanced basic intermediate working sound deep broad general early junior senior mid entry hands on day
  exposure some any plus`.split(/\s+/).filter(Boolean),
);

/** The display label of a post: its own label, or "Post N" (N counts from 1 over all boxes). */
export function postLabel(p: PostInput, index: number): string {
  const l = p.label.trim().replace(/\s+/g, " ");
  return l || `Post ${index + 1}`;
}

/** Which group a term falls into, from how many of `n` posts mention it. */
export function groupFor(posts: number, n: number): Group {
  if (posts >= n) return "all";
  if (posts <= 1) return "one";
  return posts * 2 > n ? "most" : "some";
}

interface PostTerms {
  skills: Map<string, { label: string; category: SkillCategory; count: number }>;
  phrases: Map<string, { stems: string[]; display: string; count: number; forms: Map<string, number> }>;
}

function analysePost(raw: string): PostTerms {
  const text = normalizeText(raw);
  const { lines } = classifyJobLines(text);
  const lineAt = (pos: number): TieredLine | undefined => lines.find((l) => pos >= l.start && pos < l.end);
  const usable = (pos: number) => {
    const l = lineAt(pos);
    return !!l && !SKIP_SECTIONS.has(l.section);
  };
  // when the sections leave nothing usable (a pasted blurb only), read the whole post
  const anyUsable = lines.some((l) => !SKIP_SECTIONS.has(l.section) && l.text.trim());
  const keep = anyUsable ? usable : () => true;

  const skills: PostTerms["skills"] = new Map();
  const skillSpans: { start: number; end: number }[] = [];
  for (const c of countSkills(text)) {
    for (const m of c.mentions) skillSpans.push({ start: m.start, end: m.end });
    const n = c.mentions.filter((m) => keep(m.start)).length;
    if (n) skills.set(c.skill.id, { label: c.skill.name, category: c.skill.category, count: n });
  }

  const inSkill = (s: number, e: number) => skillSpans.some((sp) => s < sp.end && e > sp.start);
  const phrases: PostTerms["phrases"] = new Map();
  for (const k of extractKeyTerms(text, { maxWords: 3, skip: (s, e) => inSkill(s, e) || !keep(s) })) {
    if (k.display.replace(/[^\p{L}\p{N}]/gu, "").length < 3) continue;
    const w = k.display.split(/[\s-]+/);
    const edge = (x: string) => LOGISTICS.has(x) || WEAK_EDGE.has(x);
    if (edge(w[0]) || edge(w[w.length - 1])) continue;
    phrases.set(k.key, { stems: k.stems, display: k.display, count: k.count, forms: new Map([[k.display, k.count]]) });
  }
  return { skills, phrases };
}

/** True when `inner` appears as a contiguous run inside `outer`. */
function within(outer: readonly string[], inner: readonly string[]): boolean {
  return outer.length > inner.length && containsSequence(outer, inner);
}

const GROUP_ORDER: Group[] = ["all", "most", "some", "one"];

/**
 * Compare job posts. Empty posts are skipped; at least two non-empty posts are needed for a
 * comparison (with fewer, every term is "only one"). `resume` is optional.
 */
export function comparePosts(posts: PostInput[], resume = ""): CompareResult {
  const used = posts.map((p, i) => ({ ...p, index: i })).filter((p) => p.text.trim());
  const labels = used.map((p) => postLabel(p, p.index));
  const n = used.length;
  const analysed = used.map((p) => analysePost(p.text));
  const notes: string[] = [];

  // ---- skills
  const terms: CompareTerm[] = [];
  const skillIds = new Map<string, { label: string; category: SkillCategory }>();
  for (const a of analysed) for (const [id, s] of a.skills) if (!skillIds.has(id)) skillIds.set(id, s);
  for (const [id, s] of skillIds) {
    const counts = analysed.map((a) => a.skills.get(id)?.count ?? 0);
    terms.push(makeTerm(id, s.label, "skill", s.category, counts, n));
  }

  // ---- phrases
  const phraseKeys = new Map<string, { stems: string[]; forms: Map<string, number> }>();
  for (const a of analysed) {
    for (const [key, p] of a.phrases) {
      const cur = phraseKeys.get(key);
      if (!cur) phraseKeys.set(key, { stems: p.stems, forms: new Map(p.forms) });
      else for (const [f, c] of p.forms) cur.forms.set(f, (cur.forms.get(f) ?? 0) + c);
    }
  }
  const phraseTerms: { term: CompareTerm; stems: string[] }[] = [];
  for (const [key, p] of phraseKeys) {
    const counts = analysed.map((a) => a.phrases.get(key)?.count ?? 0);
    const postsWith = counts.filter((c) => c > 0).length;
    // a phrase only one post uses must be repeated there to count
    if (postsWith < 2 && Math.max(...counts) < 2) continue;
    let display = "";
    let best = 0;
    for (const [f, c] of p.forms) if (c > best || (c === best && f < display)) [display, best] = [f, c];
    phraseTerms.push({ term: makeTerm(`kw:${key}`, display, "phrase", null, counts, n), stems: p.stems });
  }
  // drop a phrase that only ever appears inside a longer kept phrase (same count in every post)
  const kept = phraseTerms.filter(
    (k) => !phraseTerms.some((o) => o !== k && within(o.stems, k.stems) && o.term.counts.every((c, i) => c >= k.term.counts[i])),
  );
  // a phrase spelled like a skill name is that skill: keep the skill only
  const skillLabels = new Set(terms.map((t) => t.label.toLowerCase()));
  for (const k of kept) if (!skillLabels.has(k.term.label)) terms.push(k.term);

  // ---- resume
  const hasResume = !!resume.trim();
  if (hasResume) {
    const r = normalizeText(resume);
    const rSkills = new Set(findSkills(r).map((m) => m.skill.id));
    const rStems = stemTokens(r);
    for (const t of terms) {
      t.inResume = t.kind === "skill" ? rSkills.has(t.key) : containsSequence(rStems, t.key.slice(3).split(" "));
    }
  }

  terms.sort(compareTerms);
  const groups: Record<Group, CompareTerm[]> = { all: [], most: [], some: [], one: [] };
  for (const t of terms) groups[t.group].push(t);
  const onlyIn = used.map((_, i) => groups.one.filter((t) => t.counts[i] > 0));
  const shared = GROUP_ORDER.filter((g) => g !== "one").flatMap((g) => groups[g]);

  if (n < MIN_POSTS) notes.push("Paste at least two job posts to see what they share.");
  else if (!shared.length) notes.push("These posts share no skills or phrases. Check that they are for similar roles.");

  return {
    labels,
    terms,
    groups,
    onlyIn,
    shared,
    resume: {
      given: hasResume,
      sharedFound: hasResume ? shared.filter((t) => t.inResume) : [],
      sharedMissing: hasResume ? shared.filter((t) => !t.inResume) : [],
    },
    notes,
  };
}

function makeTerm(key: string, label: string, kind: CompareTerm["kind"], category: SkillCategory | null, counts: number[], n: number): CompareTerm {
  const posts = counts.filter((c) => c > 0).length;
  return {
    key,
    label,
    kind,
    category,
    counts,
    posts,
    total: counts.reduce((s, c) => s + c, 0),
    group: groupFor(posts, Math.max(n, 2)),
    inResume: null,
  };
}

/** More posts first; then skills before phrases; then more mentions; then A to Z. */
function compareTerms(a: CompareTerm, b: CompareTerm): number {
  return (
    b.posts - a.posts ||
    (a.kind === b.kind ? 0 : a.kind === "skill" ? -1 : 1) ||
    b.total - a.total ||
    a.label.localeCompare(b.label)
  );
}

// ---------------------------------------------------------------- export

/** Quote a CSV cell when needed (commas, quotes, line breaks) and defuse spreadsheet formulas. */
export function csvCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** The shared keywords as one line each (for copying into notes or a skills list). */
export function sharedToList(r: CompareResult): string {
  return r.shared.map((t) => t.label).join("\n");
}

/** A plain-text report: shared keywords by group, and the resume check if a resume was given. */
export function sharedToText(r: CompareResult): string {
  const n = r.labels.length;
  const out: string[] = [`Keywords across ${n} job posts: ${r.labels.join(", ")}`, ""];
  for (const g of GROUP_ORDER.filter((x) => x !== "one")) {
    const ts = r.groups[g];
    if (!ts.length) continue;
    out.push(`${GROUP_NAME[g]} (${ts.length})`);
    for (const t of ts) {
      const res = t.inResume == null ? "" : t.inResume ? " - in your resume" : " - missing from your resume";
      out.push(`- ${t.label} (${t.posts} of ${n} posts)${res}`);
    }
    out.push("");
  }
  if (!r.shared.length) out.push("No shared keywords found.", "");
  return out.join("\n").trimEnd() + "\n";
}

/** CSV of the shared keywords: keyword, type, posts, mentions per post, resume. */
export function sharedToCsv(r: CompareResult): string {
  const head = ["Keyword", "Type", "Posts", ...r.labels, ...(r.resume.given ? ["In resume"] : [])];
  const rows = r.shared.map((t) => [
    t.label,
    t.kind === "skill" && t.category ? CATEGORY_NAME[t.category] : "Phrase",
    `${t.posts} of ${r.labels.length}`,
    ...t.counts.map(String),
    ...(r.resume.given ? [t.inResume ? "Yes" : "No"] : []),
  ]);
  return [head, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}
