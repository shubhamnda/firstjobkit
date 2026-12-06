/**
 * Key terms: the repeated words and short phrases that carry a text's meaning.
 *
 * RAKE-style: the text is cut into runs of content words at punctuation, line breaks, stopwords,
 * job-post filler and numbers. Each run gives n-grams of 1 to `maxWords` words. Terms are counted
 * by their stems, so "customer onboarding" and "customers onboarded" are one term; the display form
 * is the spelling seen most.
 *
 * `stemTokens` + `containsSequence` check whether another text (a resume) contains a term.
 */
import { tokenize } from "./tokenize";
import type { Token } from "./tokenize";
import { stem } from "./stem";
import { isNoise } from "./stopwords";

export interface KeyTerm {
  /** stems joined by spaces: the identity of the term */
  key: string;
  stems: string[];
  /** most common spelling, lower case */
  display: string;
  count: number;
  /** offsets of each mention */
  positions: { start: number; end: number }[];
}

export interface KeyTermOptions {
  /** longest phrase, in words (default 3) */
  maxWords?: number;
  /** return true for a span that should be ignored (for example, already matched as a skill) */
  skip?: (start: number, end: number) => boolean;
}

function isContent(t: Token): boolean {
  if (t.norm.length < 2) return false;
  if (/^\d/.test(t.norm)) return false;
  if (!/\p{L}/u.test(t.norm)) return false;
  return !isNoise(t.norm);
}

/** Runs of adjacent content tokens on one line, unbroken by punctuation. */
export function contentRuns(text: string, skip?: (s: number, e: number) => boolean): Token[][] {
  const toks = tokenize(text);
  const runs: Token[][] = [];
  let cur: Token[] = [];
  const flush = () => {
    if (cur.length) runs.push(cur);
    cur = [];
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const prev = toks[i - 1];
    if (prev && cur.length) {
      const gap = text.slice(prev.end, t.start);
      if (!/^[ -]*$/.test(gap) || gap.length > 2) flush();
    }
    if (!isContent(t) || (skip && skip(t.start, t.end))) {
      flush();
      continue;
    }
    cur.push(t);
  }
  flush();
  return runs;
}

/** Count key terms (1 to maxWords words) in a text. Unsorted. */
export function extractKeyTerms(text: string, opts: KeyTermOptions = {}): KeyTerm[] {
  const maxWords = opts.maxWords ?? 3;
  const map = new Map<string, KeyTerm & { forms: Map<string, number> }>();
  for (const run of contentRuns(text, opts.skip)) {
    const stems = run.map((t) => stem(t.norm));
    for (let n = 1; n <= Math.min(maxWords, run.length); n++) {
      for (let i = 0; i + n <= run.length; i++) {
        const st = stems.slice(i, i + n);
        const key = st.join(" ");
        const start = run[i].start;
        const end = run[i + n - 1].end;
        const form = text.slice(start, end).toLowerCase().replace(/\s+/g, " ");
        let k = map.get(key);
        if (!k) {
          k = { key, stems: st, display: form, count: 0, positions: [], forms: new Map() };
          map.set(key, k);
        }
        k.count++;
        k.positions.push({ start, end });
        k.forms.set(form, (k.forms.get(form) ?? 0) + 1);
      }
    }
  }
  return [...map.values()].map(({ forms, ...k }) => {
    let best = k.display;
    let bestN = 0;
    for (const [f, n] of forms) if (n > bestN) [best, bestN] = [f, n];
    return { ...k, display: best };
  });
}

/** Stems of every token in a text, in order (noise words included), for sequence checks. */
export function stemTokens(text: string): string[] {
  return tokenize(text).map((t) => stem(t.norm));
}

/** True when `needle` appears as a contiguous run inside `haystack`. */
export function containsSequence(haystack: readonly string[], needle: readonly string[]): boolean {
  if (!needle.length) return false;
  outer: for (let i = 0; i + needle.length <= haystack.length; i++) {
    for (let k = 0; k < needle.length; k++) if (haystack[i + k] !== needle[k]) continue outer;
    return true;
  }
  return false;
}

/** BM25-style saturation: repeated mentions count, with diminishing returns. */
export function saturate(count: number, k = 1.2): number {
  return (count * (k + 1)) / (count + k);
}
