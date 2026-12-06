/**
 * Light stemming. Two strengths:
 *
 * - `singularize` only folds plurals ("databases" -> "database", "companies" -> "company"). The
 *   skills matcher uses it, so "spreadsheets" finds "spreadsheet" but "marketing" never becomes
 *   "market".
 * - `stem` also folds -ing / -ed / final -e and doubled consonants, so "manage", "managed" and
 *   "managing" share a stem. Keyword overlap uses it. Stems are keys, not words: never show them.
 *
 * Only plain a-z words are changed; "c++", "s3", "node" pass through as they are.
 */

const KEEP_S = /(?:ss|us|is|ous)$/;
const NO_STRIP = new Set(["news", "series", "species", "sales", "logistics", "ethics", "analytics", "statistics", "economics", "physics", "mathematics", "graphics", "kubernetes", "always", "perhaps", "across", "towards", "afterwards", "besides", "us", "yes", "gas", "bias", "canvas", "aws", "ios", "macos", "redis", "pandas", "jenkins", "express", "excess", "process", "access", "less", "unless", "business", "this", "his", "has", "was", "does", "is", "its", "as", "plus", "status", "campus", "corpus", "focus", "bonus", "census", "consensus", "virus", "thus", "via"]);

/** Fold an English plural to its singular form. */
export function singularize(word: string): string {
  const w = word.toLowerCase();
  if (w.length <= 3 || !/^[a-z]+$/.test(w) || NO_STRIP.has(w)) return w;
  if (/[^aeiou]ies$/.test(w) && w.length > 4) return w.slice(0, -3) + "y";
  if (/(?:ches|shes|xes|zzes|sses)$/.test(w)) return w.slice(0, -2);
  if (KEEP_S.test(w)) return w;
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

/** A coarse stem for keyword overlap: plurals, -ing, -ed, final -e, doubled consonants. */
export function stem(word: string): string {
  let w = singularize(word);
  if (w.length <= 4 || !/^[a-z]+$/.test(w)) return w;
  if (w.endsWith("ied") && w.length > 5) w = w.slice(0, -3) + "y";
  else if (w.endsWith("ing") && w.length - 3 >= 4) w = w.slice(0, -3);
  else if (w.endsWith("ed") && w.length - 2 >= 4) w = w.slice(0, -2);
  if (w.endsWith("e") && w.length >= 5) w = w.slice(0, -1);
  if (/([b-df-hj-np-tv-z])\1$/.test(w) && w.length >= 4) w = w.slice(0, -1);
  return w;
}
