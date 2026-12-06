/**
 * Find skills from the curated dictionary in any text.
 *
 *   findSkills("Built dashboards in Postgres and JS")
 *   // -> PostgreSQL, JavaScript, Data visualization (with offsets)
 *
 * Matching is token based, longest alias first, left to right, without overlaps. Plurals fold
 * ("spreadsheets" = "spreadsheet"). Exact forms ("R", "Go", "Excel") must match capitalisation and
 * may not be glued to a hyphen ("Go-to-market" is not Go).
 */
import { SKILL_DATA } from "./skills-data";
import type { SkillCategory, SkillEntry, SkillField } from "./skills-data";
import { isJoined, tokenize } from "./tokenize";
import type { Token } from "./tokenize";
import { singularize } from "./stem";

export type { SkillCategory, SkillEntry, SkillField };

export interface SkillMatch {
  skill: SkillEntry;
  /** offsets in the searched text */
  start: number;
  end: number;
  /** the words as written */
  text: string;
}

interface Pattern {
  skill: SkillEntry;
  /** folded tokens (for case-insensitive) */
  keys: string[];
  /** exact token texts, or null for case-insensitive */
  exact: string[] | null;
}

let INDEX: Map<string, Pattern[]> | null = null;
let BY_ID: Map<string, SkillEntry> | null = null;

function buildIndex(): Map<string, Pattern[]> {
  const index = new Map<string, Pattern[]>();
  const seen = new Set<string>();
  const add = (skill: SkillEntry, form: string, exact: boolean) => {
    const toks = tokenize(form);
    if (!toks.length) return;
    const keys = toks.map((t) => singularize(t.norm));
    const sig = `${skill.id}|${exact ? toks.map((t) => t.text).join(" ") : keys.join(" ")}|${exact}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    const p: Pattern = { skill, keys, exact: exact ? toks.map((t) => t.text) : null };
    const bucket = index.get(keys[0]);
    if (bucket) bucket.push(p);
    else index.set(keys[0], [p]);
  };
  for (const s of SKILL_DATA) {
    for (const a of s.aliases) add(s, a, false);
    for (const e of s.exact) add(s, e, true);
  }
  for (const bucket of index.values()) bucket.sort((a, b) => b.keys.length - a.keys.length);
  return index;
}

function index(): Map<string, Pattern[]> {
  if (!INDEX) INDEX = buildIndex();
  return INDEX;
}

/** Every skill in the dictionary. */
export const SKILLS: readonly SkillEntry[] = SKILL_DATA;

/** Look a skill up by id. */
export function getSkill(id: string): SkillEntry | undefined {
  if (!BY_ID) BY_ID = new Map(SKILL_DATA.map((s) => [s.id, s]));
  return BY_ID.get(id);
}

function matchAt(text: string, toks: Token[], keys: string[], i: number, p: Pattern): boolean {
  const n = p.keys.length;
  if (i + n > toks.length) return false;
  for (let k = 0; k < n; k++) {
    const t = toks[i + k];
    if (p.exact ? t.text !== p.exact[k] : keys[i + k] !== p.keys[k]) return false;
    if (k > 0 && !isJoined(text, toks[i + k - 1], t)) return false;
  }
  if (p.exact) {
    const before = text[toks[i].start - 1];
    const after = text[toks[i + n - 1].end];
    if (before === "-" || after === "-") return false;
  }
  return true;
}

/** All skill mentions in a text, in order, without overlaps. */
export function findSkills(text: string): SkillMatch[] {
  const toks = tokenize(text);
  const keys = toks.map((t) => singularize(t.norm));
  const idx = index();
  const out: SkillMatch[] = [];
  let i = 0;
  while (i < toks.length) {
    const bucket = idx.get(keys[i]);
    let matched = 0;
    if (bucket) {
      for (const p of bucket) {
        if (matchAt(text, toks, keys, i, p)) {
          const start = toks[i].start;
          const end = toks[i + p.keys.length - 1].end;
          out.push({ skill: p.skill, start, end, text: text.slice(start, end) });
          matched = p.keys.length;
          break;
        }
      }
    }
    i += matched || 1;
  }
  return out;
}

export interface SkillCount {
  skill: SkillEntry;
  count: number;
  /** offset of the first mention */
  first: number;
  mentions: SkillMatch[];
}

/** Distinct skills in a text with how often each is mentioned, most frequent first. */
export function countSkills(text: string): SkillCount[] {
  const map = new Map<string, SkillCount>();
  for (const m of findSkills(text)) {
    const c = map.get(m.skill.id);
    if (c) {
      c.count++;
      c.mentions.push(m);
    } else map.set(m.skill.id, { skill: m.skill, count: 1, first: m.start, mentions: [m] });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.first - b.first);
}

/** The set of skill ids found in a text. */
export function skillIds(text: string): Set<string> {
  return new Set(findSkills(text).map((m) => m.skill.id));
}

/** Group skills by category, keeping order. */
export function groupByCategory<T extends { skill: SkillEntry }>(items: T[]): Record<SkillCategory, T[]> {
  const out: Record<SkillCategory, T[]> = { technical: [], tool: [], soft: [], certification: [], language: [] };
  for (const it of items) out[it.skill.category].push(it);
  return out;
}
