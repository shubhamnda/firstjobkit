/**
 * Search engine over the static v2 index (docs/SEARCH-INDEX.md). Runs in the browser (fetch) and in
 * Node (tests, benchmarks, scripts) with a file-system loader: both give it a `Loader`.
 *
 * Two plans:
 * - "cube" (no keyword, no country): counts and facets are exact, read from cube.json; result ids come
 *   from intersecting the filter posting lists, newest first, fetching only the parts that are needed.
 * - "stream" (keyword and/or country): the keyword and country posting lists carry each job's packed
 *   attributes, so the other filters and the facet counts are computed while intersecting them window by
 *   window from the newest id. Counts are exact when the lists are read to the end within the byte
 *   budget, otherwise extrapolated and flagged `exact: false` (shown as "about").
 */
import {
  A_EXP2,
  A_SALARY,
  A_VISA,
  CATEGORIES,
  DAY_OPTIONS,
  LEVELS,
  MODES,
  REGIONS,
  T,
  attrCategory,
  attrLevel,
  attrMode,
  attrRegions,
  cubeBucket,
  idBucket,
  isEarly,
  parseQuery,
  recordShard,
  type CubeFile,
  type IndexManifest,
  type PartFile,
  type PartRef,
  type TermEntry,
} from "./index-format";
import type { JobFilters } from "./filter";
import type { CompactJob, Level, Region, WorkMode } from "./schema";

/** Loads a JSON file by its path under /data/v2/ ("index.json", "b/<build>/r/0.json"). Throws NotFoundError on 404. */
export type Loader = (path: string) => Promise<unknown>;

export class NotFoundError extends Error {
  constructor(path: string) {
    super(`not found: ${path}`);
    this.name = "NotFoundError";
  }
}

export interface Facets {
  lv: Record<Level, number>;
  w: Record<WorkMode, number>;
  r: Record<Region, number>;
}

export interface SearchResult {
  /** the jobs of the requested page, newest first */
  jobs: CompactJob[];
  /** number of matching jobs; an estimate when `exact` is false */
  total: number;
  exact: boolean;
  /** for each facet: how many jobs match with that facet's own selection ignored */
  facets: Facets;
  hasMore: boolean;
  plan: "cube" | "stream";
}

export interface Engine {
  manifest(): Promise<IndexManifest>;
  search(query: string, filters: JobFilters, page?: number, pageSize?: number): Promise<SearchResult>;
  facets(query: string, filters: JobFilters): Promise<{ facets: Facets; total: number; exact: boolean }>;
  /** jobs by their stable id ("i"), in the given order; ids no longer listed are left out */
  getJobsByIds(ids: string[]): Promise<CompactJob[]>;
  /** exact number of matching jobs posted after `since` (YYYY-MM-DD): the "N new" badge of a saved search */
  countNew(filters: JobFilters, since: string): Promise<number>;
  /** paths fetched so far (for measurements) */
  fetched(): string[];
}

export const PAGE_SIZE = 20;
/**
 * Uncompressed bytes of posting parts a stream search may still read after the page is full, to make its
 * counts exact (JSON compresses ~3.5x on the wire, so ~350 KB transferred).
 */
const COUNT_BUDGET = 1_200_000;
/** Uncompressed bytes of new posting parts one call may read (~700 KB transferred); past this it stops and reports what it found. */
const CALL_BUDGET = 2_500_000;
const MAX_PREFIX_TERMS = 64;
const MAX_PREFIX_BLOCKS = 3;
const MIN_WINDOW = 4096;

// ── posting lists ───────────────────────────────────────────────────────────

interface PList {
  n: number;
  ids: number[];
  attrs: number[] | null;
  parts: PartRef[];
  /** next part to load */
  next: number;
}

function lowerBound<T extends number | string>(a: T[], v: T): number {
  let lo = 0;
  let hi = a.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (a[m] < v) lo = m + 1;
    else hi = m;
  }
  return lo;
}

function decode(d: number[], out: number[]) {
  let v = 0;
  for (const x of d) out.push((v += x));
}

/** A union of posting lists (a multi-select facet, or the expansions of a prefix). */
interface Clause {
  lists: PList[];
  /** posting count, for planning */
  n: number;
}

/** Entries of a clause in [lo, hi): sorted unique ids and (when known) their attributes. */
function windowOf(c: Clause, lo: number, hi: number): { ids: number[]; attrs: number[] | null } {
  if (c.lists.length === 1) {
    const l = c.lists[0];
    const a = lowerBound(l.ids, lo);
    const b = lowerBound(l.ids, hi);
    return { ids: l.ids.slice(a, b), attrs: l.attrs ? l.attrs.slice(a, b) : null };
  }
  const m = new Map<number, number>();
  let hasAttr = true;
  for (const l of c.lists) {
    const a = lowerBound(l.ids, lo);
    const b = lowerBound(l.ids, hi);
    if (!l.attrs) hasAttr = false;
    for (let i = a; i < b; i++) m.set(l.ids[i], l.attrs ? l.attrs[i] : 0);
  }
  const ids = [...m.keys()].sort((x, y) => x - y);
  return { ids, attrs: hasAttr ? ids.map((id) => m.get(id)!) : null };
}

// ── facets and predicates ───────────────────────────────────────────────────

const emptyFacets = (): Facets => ({
  lv: Object.fromEntries(LEVELS.map((l) => [l, 0])) as Facets["lv"],
  w: Object.fromEntries(MODES.map((m) => [m, 0])) as Facets["w"],
  r: Object.fromEntries(REGIONS.map((r) => [r, 0])) as Facets["r"],
});

/** Filters compiled to bit masks over the packed attribute. */
interface Pred {
  lv: number; // bitmask over LEVELS, 0 = any
  w: number;
  r: number;
  ca: number;
  visa: boolean;
  salary: boolean;
  noExp: boolean;
  /** max age bucket (cube only), -1 = any */
  age: number;
}

function compilePred(f: JobFilters): Pred {
  const mask = <T>(sel: T[], all: T[]) => sel.reduce((m, v) => (all.indexOf(v) >= 0 ? m | (1 << all.indexOf(v)) : m), 0);
  return {
    lv: mask(f.lv, LEVELS),
    w: mask(f.w, MODES),
    r: mask(f.r, REGIONS),
    ca: mask(f.ca, CATEGORIES),
    visa: f.visa,
    salary: f.salary,
    noExp: f.noExp,
    age: f.days ? DAY_OPTIONS.findIndex((d) => d >= f.days) : -1,
  };
}

/**
 * Adds `n` jobs with attribute `a` to the counts. Returns true when they match every filter.
 * A facet counts jobs that pass every filter except its own.
 */
function tally(p: Pred, a: number, n: number, facets: Facets, bucket = 0): boolean {
  if (p.ca && !(p.ca & (1 << attrCategory(a)))) return false;
  if (p.visa && !(a & A_VISA)) return false;
  if (p.salary && !(a & A_SALARY)) return false;
  if (p.noExp && a & A_EXP2) return false;
  if (p.age >= 0 && bucket > p.age) return false;
  const lv = attrLevel(a);
  const w = attrMode(a);
  const rm = attrRegions(a);
  const lvOk = !p.lv || !!(p.lv & (1 << lv));
  const wOk = !p.w || !!(p.w & (1 << w));
  const rOk = !p.r || !!(p.r & rm);
  if (wOk && rOk) facets.lv[LEVELS[lv]] += n;
  if (lvOk && rOk) facets.w[MODES[w]] += n;
  if (lvOk && wOk) for (let i = 0; i < REGIONS.length; i++) if (rm & (1 << i)) facets.r[REGIONS[i]] += n;
  return lvOk && wOk && rOk;
}

function scaleFacets(f: Facets, k: number): Facets {
  const s = <T extends Record<string, number>>(o: T) => Object.fromEntries(Object.entries(o).map(([key, v]) => [key, Math.round(v * k)])) as T;
  return { lv: s(f.lv), w: s(f.w), r: s(f.r) };
}

/** Round an estimate to 2 significant figures so it doesn't look exact. */
export function roundEstimate(n: number): number {
  if (n < 100) return Math.round(n);
  const p = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}

const isEmpty = (f: JobFilters) =>
  !f.q.trim() && !f.lv.length && !f.r.length && !f.w.length && !f.ca.length && !f.co && !f.visa && !f.noExp && !f.salary && !f.days && !f.gy;

// ── engine ──────────────────────────────────────────────────────────────────

export function createEngine(load: Loader): Engine {
  let cache = new Map<string, Promise<unknown>>();
  let lists = new Map<string, PList | null>();
  let manifestP: Promise<IndexManifest> | null = null;
  const log: string[] = [];

  const reset = () => {
    cache = new Map();
    lists = new Map();
    manifestP = null;
  };

  const get = <T>(path: string): Promise<T> => {
    let p = cache.get(path);
    if (!p) {
      log.push(path);
      p = load(path);
      p.catch(() => cache.delete(path));
      cache.set(path, p);
    }
    return p as Promise<T>;
  };

  const manifest = (): Promise<IndexManifest> => {
    manifestP ??= (load("index.json") as Promise<IndexManifest>).then((m) => {
      if (m.version !== 2) throw new Error("Unsupported job index version.");
      return m;
    });
    manifestP.catch(() => (manifestP = null));
    return manifestP;
  };
  const file = async <T>(rel: string): Promise<T> => get<T>(`${(await manifest()).base}${rel}`);

  /** Block number that would hold `term`. */
  const blockFor = (m: IndexManifest, term: string) => Math.max(0, lowerBound(m.blocks, term + "\u0000") - 1);

  async function entry(term: string): Promise<TermEntry | null> {
    const m = await manifest();
    if (!m.blocks.length) return null;
    const block = await file<Record<string, TermEntry>>(`t/${blockFor(m, term)}.json`);
    return block[term] ?? null;
  }

  async function list(term: string): Promise<PList | null> {
    if (lists.has(term)) return lists.get(term)!;
    const e = await entry(term);
    let l: PList | null = null;
    if (e) {
      l = { n: e.n, ids: [], attrs: null, parts: e.p ?? [], next: 0 };
      if (e.d) {
        decode(e.d, l.ids);
        l.attrs = e.a ?? null;
      }
    }
    lists.set(term, l);
    return l;
  }

  /** Load the parts of `l` up to id `upTo` (inclusive), in parallel. */
  async function ensure(l: PList, upTo: number): Promise<void> {
    const want: PartRef[] = [];
    for (let k = l.next; k < l.parts.length && l.parts[k][0] <= upTo; k++) want.push(l.parts[k]);
    if (!want.length) return;
    const files = await Promise.all(want.map((p) => file<PartFile>(`p/${p[3]}.json`)));
    // another call may have appended them meanwhile
    for (let k = 0; k < want.length; k++) {
      if (l.parts[l.next] !== want[k]) continue;
      const [d, a, dict] = files[k];
      decode(d, l.ids);
      if (a) {
        const out = (l.attrs ??= []);
        for (const x of a) out.push(dict ? dict[x] : x);
      }
      l.next++;
    }
  }

  const neededBytes = (l: PList, upTo: number) => {
    let b = 0;
    for (let k = l.next; k < l.parts.length && l.parts[k][0] <= upTo; k++) b += l.parts[k][4];
    return b;
  };

  const unloadedBytes = (l: PList, below: number) => {
    let b = 0;
    for (let k = l.next; k < l.parts.length && l.parts[k][0] < below; k++) b += l.parts[k][4];
    return b;
  };

  /** Prefix expansion: the most common terms starting with `prefix` (exact term only for very short prefixes). */
  async function expand(prefix: string): Promise<string[]> {
    const m = await manifest();
    const a = blockFor(m, prefix);
    const b = blockFor(m, prefix + "￿");
    if (b - a + 1 > MAX_PREFIX_BLOCKS) return (await entry(prefix)) ? [prefix] : [];
    const found: [string, number][] = [];
    for (let k = a; k <= b; k++) {
      const block = await file<Record<string, TermEntry>>(`t/${k}.json`);
      for (const [t, e] of Object.entries(block)) if (t.startsWith(prefix) && !t.includes(":")) found.push([t, e.n]);
    }
    found.sort((x, y) => y[1] - x[1]);
    return found.slice(0, MAX_PREFIX_TERMS).map(([t]) => t);
  }

  async function clause(terms: string[]): Promise<Clause> {
    const ls = (await Promise.all(terms.map(list))).filter((l): l is PList => !!l);
    return { lists: ls, n: ls.reduce((s, l) => s + l.n, 0) };
  }

  /** First job id posted on or before `date` (ids are sorted newest first). */
  const firstIdOnOrBefore = (m: IndexManifest, date: string) => {
    for (const [d, id] of m.dates) if (d <= date) return id;
    return m.total;
  };
  const idLimitForDays = (m: IndexManifest, days: number) => {
    if (!days) return m.total;
    const since = new Date(Date.parse(`${m.updatedAt.slice(0, 10)}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
    // keep d >= since: stop at the first id older than `since`
    for (const [d, id] of m.dates) if (d < since) return id;
    return m.total;
  };

  interface Plan {
    kind: "cube" | "stream";
    clauses: Clause[];
    negatives: PList[];
    pred: Pred;
    /** jobs with ids >= limit are out of range (date filter) */
    limit: number;
    /** a required term does not exist: nothing matches */
    none: boolean;
  }

  async function plan(query: string, f: JobFilters): Promise<Plan> {
    const m = await manifest();
    const { words, prefix } = parseQuery(query);
    const pred = compilePred(f);
    const stream = words.length > 0 || !!prefix || !!f.co;
    const out: Plan = { kind: stream ? "stream" : "cube", clauses: [], negatives: [], pred, limit: idLimitForDays(m, f.days), none: false };
    const add = async (terms: string[]) => {
      const c = await clause(terms);
      if (!c.lists.length) out.none = true;
      out.clauses.push(c);
    };
    if (stream) {
      for (const w of words) await add([w]);
      if (prefix) await add(await expand(prefix));
      if (f.co) await add([T.country(f.co)]);
    } else {
      const early = LEVELS.filter(isEarly);
      if (f.lv.length) await add(f.lv.length === early.length && early.every((l) => f.lv.includes(l)) ? [T.early] : f.lv.map(T.level));
      if (f.w.length) await add(f.w.map(T.mode));
      if (f.ca.length) await add(f.ca.map(T.category));
      if (f.r.length) await add(f.r.map(T.region));
      if (f.visa) await add([T.visa]);
      if (f.salary) await add([T.salary]);
      if (f.noExp) {
        const l = await list(T.exp2);
        if (l) out.negatives.push(l);
      }
    }
    if (f.gy) {
      const l = await list(T.notGy(f.gy));
      if (l) out.negatives.push(l);
    }
    return out;
  }

  /** End of the useful id range: nothing matches beyond the last id of the sparsest clause. */
  const rangeEnd = (p: Plan, total: number) => {
    let e = Math.min(p.limit, total);
    for (const c of p.clauses) {
      let last = -1;
      for (const l of c.lists) last = Math.max(last, l.parts.length ? l.parts[l.parts.length - 1][1] : l.ids.length ? l.ids[l.ids.length - 1] : -1);
      e = Math.min(e, last + 1);
    }
    return e;
  };

  interface Run {
    hits: number[];
    matched: number;
    facets: Facets;
    /** ids [0, pos) are fully processed */
    pos: number;
    end: number;
  }

  /**
   * Walk the id space from the newest job in growing windows. Stops when `want` hits are found and
   * (stream plan) the counts are exact or the byte budget would be exceeded; `full` forces a walk of the
   * whole range (used by countNew).
   */
  async function run(p: Plan, want: number, density: number, full = false): Promise<Run> {
    const m = await manifest();
    const end = rangeEnd(p, m.total);
    const r: Run = { hits: [], matched: 0, facets: emptyFacets(), pos: 0, end };
    if (p.none) {
      r.pos = end;
      return r;
    }
    let win = Math.max(MIN_WINDOW, Math.ceil((want / Math.max(density, 1e-7)) * 1.5));
    let budget = COUNT_BUDGET;
    let spent = 0;
    const all = [...p.clauses.flatMap((c) => c.lists), ...p.negatives];
    // Stream windows end on a day boundary: within a day, jobs are grouped by category and region, so
    // only whole days are a fair sample to extrapolate counts from.
    const dayStarts = m.dates.map((d) => d[1]);
    const snap = (id: number) => {
      if (p.kind !== "stream") return id;
      const k = lowerBound(dayStarts, id);
      return k < dayStarts.length ? dayStarts[k] : m.total;
    };
    while (r.pos < end) {
      const hi = Math.min(end, Math.max(r.pos + 1, snap(r.pos + win)));
      const need = all.reduce((s, l) => s + neededBytes(l, hi - 1), 0);
      if (!full && spent > 0 && spent + need > CALL_BUDGET) break;
      spent += need;
      await Promise.all(all.map((l) => ensure(l, hi - 1)));
      step(p, r, r.pos, hi, want);
      r.pos = hi;
      win *= 2;
      if (r.hits.length >= want && !full) {
        if (p.kind === "cube") break;
        const rest = all.reduce((s, l) => s + unloadedBytes(l, end), 0);
        if (rest > budget) break;
        budget -= rest;
        win = end; // finish in one go: everything left fits the budget
      }
    }
    return r;
  }

  /** Process ids [lo, hi). */
  function step(p: Plan, r: Run, lo: number, hi: number, want: number) {
    let ids: number[];
    let attrs: number[] | null;
    if (!p.clauses.length) {
      ids = [];
      for (let i = lo; i < hi; i++) ids.push(i);
      attrs = null;
    } else {
      // drive with the smallest clause; its attributes travel with the surviving ids
      const ws = p.clauses.map((c) => windowOf(c, lo, hi)).sort((x, y) => x.ids.length - y.ids.length);
      ({ ids, attrs } = ws[0]);
      for (let k = 1; k < ws.length && ids.length; k++) {
        const o = ws[k].ids;
        const keep: number[] = [];
        const keepA: number[] = [];
        let j = 0;
        for (let i = 0; i < ids.length; i++) {
          while (j < o.length && o[j] < ids[i]) j++;
          if (j < o.length && o[j] === ids[i]) {
            keep.push(ids[i]);
            if (attrs) keepA.push(attrs[i]);
          }
        }
        ids = keep;
        if (attrs) attrs = keepA;
      }
    }
    // negatives
    const neg = p.negatives.map((l) => windowOf({ lists: [l], n: l.n }, lo, hi).ids);
    const ptr = neg.map(() => 0);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      let out = false;
      for (let k = 0; k < neg.length; k++) {
        const a = neg[k];
        while (ptr[k] < a.length && a[ptr[k]] < id) ptr[k]++;
        if (ptr[k] < a.length && a[ptr[k]] === id) out = true;
      }
      if (out) continue;
      const ok = p.kind === "stream" && attrs ? tally(p.pred, attrs[i], 1, r.facets) : true;
      if (!ok) continue;
      r.matched++;
      if (r.hits.length < want) r.hits.push(id);
    }
  }

  /** Exact counts and facets of a filter-only search, from the cube. */
  async function cubeCounts(p: Plan, f: JobFilters): Promise<{ total: number; facets: Facets }> {
    const m = await manifest();
    const facets = emptyFacets();
    let total = 0;
    if (isEmpty(f)) {
      for (const l of LEVELS) facets.lv[l] = m.counts.level[l] ?? 0;
      for (const w of MODES) facets.w[w] = m.counts.mode[w] ?? 0;
      for (const rg of REGIONS) facets.r[rg] = m.counts.region[rg] ?? 0;
      return { total: m.total, facets };
    }
    const cube = await file<CubeFile>("cube.json");
    let key = 0;
    for (let i = 0; i < cube.k.length; i++) {
      key += cube.k[i];
      if (tally(p.pred, key, cube.n[i], facets, cubeBucket(key))) total += cube.n[i];
    }
    if (f.gy) {
      // subtract jobs that list graduation years but not this one
      const l = await list(T.notGy(f.gy));
      if (l) {
        await ensure(l, Infinity);
        const minus = emptyFacets();
        const today = Date.parse(`${m.updatedAt.slice(0, 10)}T00:00:00Z`);
        let di = 0;
        for (let i = 0; i < l.ids.length; i++) {
          const id = l.ids[i];
          while (di + 1 < m.dates.length && m.dates[di + 1][1] <= id) di++;
          const age = Math.round((today - Date.parse(`${m.dates[di][0]}T00:00:00Z`)) / 86_400_000);
          const bucket = DAY_OPTIONS.findIndex((d) => age <= d);
          if (tally(p.pred, l.attrs ? l.attrs[i] : 0, 1, minus, bucket < 0 ? DAY_OPTIONS.length : bucket)) total--;
        }
        for (const k of ["lv", "w", "r"] as const)
          for (const [v, n] of Object.entries(minus[k])) (facets[k] as Record<string, number>)[v] -= n;
      }
    }
    return { total, facets };
  }

  async function records(ids: number[]): Promise<CompactJob[]> {
    const m = await manifest();
    const shards = [...new Set(ids.map((id) => recordShard(id, m.shardSize)))];
    const files = new Map(await Promise.all(shards.map(async (s) => [s, await file<CompactJob[]>(`r/${s}.json`)] as const)));
    return ids.map((id) => files.get(recordShard(id, m.shardSize))![id % m.shardSize]).filter(Boolean);
  }

  /** Retry once with a fresh manifest when a file of an older build is gone (a new crawl was deployed). */
  async function fresh<R>(fn: () => Promise<R>): Promise<R> {
    try {
      return await fn();
    } catch (e) {
      if (!(e instanceof NotFoundError) || !manifestP) throw e;
      reset();
      return fn();
    }
  }

  async function searchImpl(query: string, f: JobFilters, page: number, pageSize: number): Promise<SearchResult> {
    const m = await manifest();
    const p = await plan(query, f);
    const want = (page + 1) * pageSize + 1;
    if (p.kind === "cube") {
      const counts = await cubeCounts(p, f);
      const r = await run(p, want, counts.total / Math.max(1, m.total));
      const pageIds = r.hits.slice(page * pageSize, (page + 1) * pageSize);
      return { jobs: await records(pageIds), total: counts.total, exact: true, facets: counts.facets, hasMore: counts.total > (page + 1) * pageSize, plan: "cube" };
    }
    // stream: guess density from the clause sizes, assuming independence
    let density = 1;
    for (const c of p.clauses) density *= Math.min(1, c.n / Math.max(1, m.total));
    const r = await run(p, want, density);
    const exact = r.pos >= r.end;
    const k = exact || r.pos === 0 ? 1 : r.end / r.pos;
    const pageIds = r.hits.slice(page * pageSize, (page + 1) * pageSize);
    return {
      jobs: await records(pageIds),
      total: exact ? r.matched : Math.max(r.matched, roundEstimate(r.matched * k)),
      exact,
      facets: exact ? r.facets : scaleFacets(r.facets, k),
      // more hits than shown, or the walk stopped early (byte budget) and may find more
      hasMore: r.hits.length > (page + 1) * pageSize || !exact,
      plan: "stream",
    };
  }

  return {
    manifest,
    fetched: () => [...log],
    search: (query, f, page = 0, pageSize = PAGE_SIZE) => fresh(() => searchImpl(query, f, page, pageSize)),
    facets: (query, f) =>
      fresh(async () => {
        const r = await searchImpl(query, f, 0, 0);
        return { facets: r.facets, total: r.total, exact: r.exact };
      }),
    getJobsByIds: (ids) =>
      fresh(async () => {
        if (!ids.length) return [];
        const m = await manifest();
        const buckets = [...new Set(ids.map((i) => idBucket(i, m.idShift)))];
        const maps = await Promise.all(buckets.map((b) => file<Record<string, number>>(`id/${b}.json`)));
        const rank = new Map<string, number>();
        for (const map of maps) for (const i of ids) if (map[i] !== undefined) rank.set(i, map[i]);
        const found = ids.filter((i) => rank.has(i));
        const jobs = await records(found.map((i) => rank.get(i)!));
        return jobs.filter((j, k) => j.i === found[k]);
      }),
    countNew: (f, since) =>
      fresh(async () => {
        const m = await manifest();
        const p = await plan(f.q, f);
        p.limit = Math.min(p.limit, firstIdOnOrBefore(m, since));
        if (p.kind === "cube" && !f.gy && !f.noExp && !p.clauses.length) return p.limit;
        const r = await run(p, 0, 1, true);
        return r.matched;
      }),
  };
}

/** Browser loader: /data/v2/<path> with the site's base path. Build files are immutable; index.json is revalidated. */
export function httpLoader(baseUrl: string): Loader {
  return async (path) => {
    const res = await fetch(`${baseUrl}${path}`, path === "index.json" ? { cache: "no-cache" } : undefined);
    if (res.status === 404) throw new NotFoundError(path);
    if (!res.ok) throw new Error(`Could not load the job list (${res.status}).`);
    return res.json();
  };
}
