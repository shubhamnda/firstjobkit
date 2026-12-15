/**
 * The static search index ("v2"): shared constants, tokenizer and encodings used by both the
 * pipeline's index builder (pipeline/lib/index-builder.ts) and the reader (engine.ts).
 * The format is described in docs/SEARCH-INDEX.md. Keep this file free of browser- or
 * Node-only APIs: it runs in both, and in `node --test --experimental-strip-types`.
 */
import type { PlaceCount } from "./places";
import type { Category, CompactJob, Level, Region, WorkMode } from "./schema";

export const INDEX_VERSION = 2;

/** Fixed orders: an attribute stores the index into these lists. Never reorder, only append. */
export const LEVELS: Level[] = ["internship", "apprenticeship", "new_grad", "entry", "mid", "senior", "lead"];
export const MODES: WorkMode[] = ["onsite", "hybrid", "remote"];
export const CATEGORIES: Category[] = [
  "software", "data", "ai_ml", "design", "product", "marketing", "sales", "finance",
  "operations", "hardware", "research", "support", "people", "legal", "other",
];
export const REGIONS: Region[] = [
  "north_america", "latin_america", "europe", "uk_ireland", "india", "asia_pacific", "middle_east_africa", "remote_global",
];
/** "Posted within N days" options; the cube stores one age bucket per option plus "older". */
export const DAY_OPTIONS = [3, 7, 14, 30] as const;

const EARLY = new Set<Level>(["internship", "apprenticeship", "new_grad", "entry"]);
export const isEarly = (lv: Level) => EARLY.has(lv);
/** An early-career posting whose description asks for 2+ years (the "Asks N+ years" warning). */
export const asksExperience = (j: Pick<CompactJob, "lv" | "y">) => isEarly(j.lv) && (j.y ?? 0) >= 2;

// ── attributes ──────────────────────────────────────────────────────────────
// One integer per job, stored next to every posting of an "attributed" term (words, countries),
// so filters and facet counts on a keyword search need no other file.
//   bits 0-2 level · 3-4 mode · 5-8 category · 9-16 region mask · 17 visa yes · 18 salary
//   19 early-career asking 2+ years · 20 has graduation years

export const A_VISA = 1 << 17;
export const A_SALARY = 1 << 18;
export const A_EXP2 = 1 << 19;
export const A_GY = 1 << 20;

export function packAttr(j: CompactJob): number {
  let mask = 0;
  for (const r of j.r) {
    const i = REGIONS.indexOf(r);
    if (i >= 0) mask |= 1 << i;
  }
  return (
    Math.max(0, LEVELS.indexOf(j.lv)) |
    (Math.max(0, MODES.indexOf(j.w)) << 3) |
    (Math.max(0, CATEGORIES.indexOf(j.ca)) << 5) |
    (mask << 9) |
    (j.v === "yes" ? A_VISA : 0) |
    (j.sa ? A_SALARY : 0) |
    (asksExperience(j) ? A_EXP2 : 0) |
    (j.gy?.length ? A_GY : 0)
  );
}
export const attrLevel = (a: number) => a & 7;
export const attrMode = (a: number) => (a >> 3) & 3;
export const attrCategory = (a: number) => (a >> 5) & 15;
export const attrRegions = (a: number) => (a >> 9) & 255;

// ── cube ────────────────────────────────────────────────────────────────────
// Exact counts for every combination of the low-cardinality filters. A cell key packs
// level, mode, category, region mask, visa, salary, asks-2+-years and the age bucket:
//   bits 0-19 as in the attribute (without the graduation bit) · bits 20-22 age bucket

export function ageBucket(ageDays: number): number {
  for (let i = 0; i < DAY_OPTIONS.length; i++) if (ageDays <= DAY_OPTIONS[i]) return i;
  return DAY_OPTIONS.length;
}
export const cubeKey = (attr: number, bucket: number) => (attr & (A_GY - 1)) | (bucket << 20);
export const cubeBucket = (key: number) => key >> 20;

// ── terms ───────────────────────────────────────────────────────────────────
// Words are plain lowercase tokens. Filter terms contain ":" (tokens never do).
export const T = {
  level: (l: Level) => `lv:${l}`,
  /** union of the four early-career levels (one list instead of four) */
  early: "lv:early",
  mode: (w: WorkMode) => `w:${w}`,
  category: (c: Category) => `ca:${c}`,
  region: (r: Region) => `r:${r}`,
  country: (c: string) => `co:${c.toLowerCase()}`,
  visa: "visa:yes",
  salary: "sal:yes",
  exp2: "exp:2",
  /** postings that list graduation years but not this one (excluded by a graduation-year filter) */
  notGy: (y: number) => `nogy:${y}`,
};
/** Terms whose postings carry attributes. Everything else (level, mode, region, …) is ids only. */
export const isAttributed = (term: string) => !term.includes(":") || term.startsWith("co:") || term.startsWith("nogy:");

const STOP = new Set(
  "and or of the for in to at on with by from as an a & und oder der die das den dem des für fur im mit von zu bei et ou de la le les du des en au aux pour y o el los las del para con e il lo gli per di da m w d f h x mwd fmd hf fh mfd gn all genders".split(" "),
);
const KEEP_SHORT = new Set(["c", "r"]);

/** Lowercase, strip diacritics, unify a few letters. */
export function foldText(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[æ]/g, "ae")
    .replace(/[ø]/g, "o")
    .replace(/[ł]/g, "l");
}

/** Search tokens of a text: letters/digits runs (keeping a trailing + or #, so "c++" and "c#" work), stop words removed. */
export function tokenize(s: string): string[] {
  const out: string[] = [];
  for (const m of foldText(s).matchAll(/[\p{L}\p{N}]+[+#]*/gu)) {
    const t = m[0].slice(0, 40);
    if (STOP.has(t)) continue;
    if (t.length === 1 && !KEEP_SHORT.has(t) && !/\d/.test(t)) continue;
    out.push(t);
  }
  return out;
}

let countryNames: Intl.DisplayNames | null = null;
const countryNameCache = new Map<string, string>();
/** English country name for an ISO2 code ("" when unknown), so "germany" finds jobs in "Berlin". */
function countryWords(code: string): string {
  let n = countryNameCache.get(code);
  if (n === undefined) {
    try {
      countryNames ??= new Intl.DisplayNames(["en"], { type: "region" });
      n = countryNames.of(code) ?? "";
    } catch {
      n = "";
    }
    if (n === code) n = "";
    countryNameCache.set(code, n);
  }
  return n;
}

/**
 * Other names of the same Indian city, so "bengaluru" also finds "Bangalore" postings, and "ncr"
 * finds Delhi, Gurugram, Noida and nearby. Added to a job's tokens, never removed.
 */
const PLACE_ALIASES: Record<string, string[]> = {
  bangalore: ["bengaluru"],
  bengaluru: ["bangalore"],
  gurgaon: ["gurugram", "ncr"],
  gurugram: ["gurgaon", "ncr"],
  noida: ["ncr"],
  delhi: ["ncr"],
  ghaziabad: ["ncr"],
  faridabad: ["ncr"],
  bombay: ["mumbai"],
  thane: ["mumbai"],
  madras: ["chennai"],
  secunderabad: ["hyderabad"],
  poona: ["pune"],
};

/** Every distinct search token of a job: title, company, location (plus its countries' names) and skills. */
export function jobTokens(j: CompactJob): string[] {
  const toks = new Set(tokenize(`${j.t} ${j.c} ${j.l} ${j.k.join(" ")} ${j.co.map(countryWords).join(" ")}`));
  if (j.co.includes("IN")) for (const t of tokenize(j.l)) for (const a of PLACE_ALIASES[t] ?? []) toks.add(a);
  return [...toks];
}

/**
 * Split a query into exact words and a final prefix. "data eng" -> { words: ["data"], prefix: "eng" }.
 * A query ending in a space has no prefix: every word must match exactly.
 */
export function parseQuery(q: string): { words: string[]; prefix: string | null } {
  const toks = tokenize(q);
  if (!toks.length) return { words: [], prefix: null };
  const endsOpen = /[\p{L}\p{N}+#]$/u.test(q.trim()) && !/\s$/.test(q);
  if (!endsOpen) return { words: [...new Set(toks)], prefix: null };
  const last = toks[toks.length - 1];
  return { words: [...new Set(toks.slice(0, -1))].filter((w) => w !== last), prefix: last };
}

// ── file shapes ─────────────────────────────────────────────────────────────

/** A posting list part: [first id, last id, count, part file number, size in bytes]. */
export type PartRef = [number, number, number, number, number];

/**
 * A term in a term block. Small lists are inline: `d` = id deltas (first value absolute),
 * `a` = attributes (attributed terms only). Large lists are split into part files (`p`).
 */
export interface TermEntry {
  /** number of postings */
  n: number;
  d?: number[];
  a?: number[];
  p?: PartRef[];
}
/**
 * A part file: [deltas, attribute indexes?, attribute dictionary?] with the first delta absolute.
 * Attributes repeat a lot, so a part stores each distinct value once (most frequent first) and an index per posting.
 */
export type PartFile = [number[], number[]?, number[]?];

export interface IndexManifest {
  version: 2;
  /** build id; the immutable files live under `base` */
  build: string;
  /** path of the build directory relative to /data/v2/, e.g. "b/20261206-0417/" */
  base: string;
  updatedAt: string;
  total: number;
  companies: number;
  /** jobs per record shard: job id n is in r/<floor(n / shardSize)>.json */
  shardSize: number;
  shards: number;
  /** id-map buckets: bucket = parseInt(i.slice(0, 3), 16) >> idShift */
  idBuckets: number;
  idShift: number;
  /** distinct posting dates, newest first, with the first job id of each date */
  dates: [string, number][];
  /** first term of each term block, sorted; block k is t/<k>.json */
  blocks: string[];
  /** exact global counts (the unfiltered view and the filter lists) */
  counts: {
    level: Record<string, number>;
    mode: Record<string, number>;
    region: Record<string, number>;
    category: Record<string, number>;
    /** ISO2 -> jobs */
    country: Record<string, number>;
    /** graduation year -> jobs mentioning it */
    gy: Record<string, number>;
    visa: number;
    salary: number;
    exp2: number;
    sources: Record<string, number>;
  };
  /** posting count of every filter term, so the reader can pick the cheapest list without fetching */
  df: Record<string, number>;
  /** search-box suggestions file, relative to `base` (absent in builds made before it existed) */
  suggest?: string;
  files: { records: number; blocks: number; parts: number; idmap: number; total: number; bytes: number };
}

/** cube.json: sorted cell keys as deltas, and the job count of each cell. */
export interface CubeFile {
  k: number[];
  n: number[];
}

/** Build-time files for the website (landing pages, home page), never fetched by the browser search. */
export interface SegmentSummary {
  total: number;
  companies: number;
  jobs: CompactJob[];
}
export interface SiteFiles {
  segments: Record<string, SegmentSummary>;
  /** a varied newest set for the home page ("Hiring now"), preferring early-career roles */
  showcase: CompactJob[];
  /** jobs per place on the home page globe (absent in builds made before it existed) */
  places?: PlaceCount[];
}

export const recordShard = (id: number, shardSize: number) => Math.floor(id / shardSize);
export const idBucket = (hashId: string, shift: number) => parseInt(hashId.slice(0, 3), 16) >> shift;
