/**
 * Company and job-title matching for the job-data tools. Case- and accent-insensitive, using the job
 * index's own tokenizer so a name typed here finds the same jobs the search does.
 */
import { foldText, tokenize } from "@/lib/jobs/index-format";

/** Lowercase, accents removed, "&" read as "and", punctuation as spaces: "Hims & Hers" -> "hims and hers". */
export function foldName(s: string): string {
  return foldText(s)
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Legal-form words dropped from the end of a company name, so "Kong Inc." and "Kong" are one company. */
const LEGAL = new Set(
  "inc incorporated ltd limited llc llp lp gmbh mbh plc corp corporation co sa se ag bv nv pvt private srl sarl sas spa oy ab as aps kg kgaa pty pte".split(" "),
);

/** The key two company names share when they are the same company: "Proxima Fusion GmbH" -> "proxima fusion". */
export function companyKey(name: string): string {
  const words = foldName(name).split(" ").filter(Boolean);
  for (;;) {
    if (words.length > 1 && LEGAL.has(words[words.length - 1])) {
      words.pop();
      continue;
    }
    // a dotted legal form: "S.A." -> "s a", "S.p.A." -> "s p a"
    const n = words.length;
    const letters = n >= 3 && words[n - 1].length === 1 && words[n - 2].length === 1 ? (n >= 4 && words[n - 3].length === 1 ? 3 : 2) : 0;
    if (letters && n - letters >= 1 && LEGAL.has(words.slice(n - letters).join(""))) {
      words.splice(n - letters);
      continue;
    }
    break;
  }
  return words.join(" ");
}

/**
 * An engine query that matches every job of a company: the name's search tokens as exact words
 * (the trailing space stops the last word being read as a prefix). "" when the name has no searchable word.
 */
export function exactQuery(text: string): string {
  const words = [...new Set(tokenize(text))];
  return words.length ? `${words.join(" ")} ` : "";
}

/** The words of a company key, for "every typed word starts a word of the name" matching. */
const keyWords = (key: string) => key.split(" ").filter(Boolean);

/** True when every word typed starts a word of the company name ("red b" matches "Red Bull"). */
export function companyMatches(typed: string, name: string): boolean {
  const want = keyWords(companyKey(typed));
  if (!want.length) return false;
  const have = keyWords(foldName(name));
  const joined = have.join("");
  return want.every((w) => have.some((h) => h.startsWith(w))) || joined.startsWith(want.join(""));
}

/** Words that say the level or a number, not the job: left out when comparing titles. */
const TITLE_NOISE = new Set(
  "senior sr junior jr intern internship trainee graduate grad entry level mid lead principal staff head associate assistant i ii iii iv v 1 2 3 4 remote hybrid onsite contract temporary temp part full time fixed term permanent new".split(
    " ",
  ),
);

/** The words that describe a role: "Senior Software Engineer II (Remote)" -> ["software", "engineer"]. */
export function titleWords(title: string): string[] {
  const all = tokenize(title);
  const core = all.filter((t) => !TITLE_NOISE.has(t) && !/^\d+$/.test(t));
  return [...new Set(core.length ? core : all)];
}

/** Jaccard similarity of two titles' role words, 0 to 1. */
export function titleSimilarity(a: string, b: string): number {
  const x = new Set(titleWords(a));
  const y = new Set(titleWords(b));
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both);
}

/** Share of the typed title's role words found in a job title, 0 to 1 ("data analyst" in "Junior Data Analyst" = 1). */
export function titleCoverage(typed: string, title: string): number {
  const want = titleWords(typed);
  if (!want.length) return 0;
  const have = new Set(tokenize(title));
  return want.filter((w) => have.has(w)).length / want.length;
}
