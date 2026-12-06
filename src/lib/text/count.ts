/**
 * Small text-measuring helpers shared by the writing tools (cover letter, outreach messages,
 * answer bank, LinkedIn headline). Pure functions, no DOM.
 */

/** Words as people count them: runs of letters/digits, with apostrophes and hyphens kept inside. */
export function countWords(text: string): number {
  const m = text.trim().match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu);
  return m ? m.length : 0;
}

/** Characters as most sites count them (code points, so an emoji or accented letter is one). */
export function countChars(text: string): number {
  return Array.from(text).length;
}

/** "1 word" / "3 words". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Collapse runs of spaces and trim each line; keep paragraph breaks. */
export function tidy(text: string): string {
  return text
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Trim and drop a trailing full stop, so a fragment can be placed inside a sentence. */
export function fragment(text: string): string {
  return text.trim().replace(/[.!\s]+$/, "");
}

/** Lower-case the first letter unless the first word looks like a name or acronym. */
export function lowerFirst(text: string): string {
  const t = text.trim();
  if (!t) return t;
  const first = t.split(/\s+/)[0];
  if (/^I(?:['’][a-z]+)?$/.test(first)) return t; // "I", "I've", "I’m"
  if (first.length > 1 && first === first.toUpperCase()) return t; // acronym: "SQL", "AWS"
  return t.charAt(0).toLowerCase() + t.slice(1);
}

/** A file-name-safe slug: "Kestrel Labs" -> "kestrel-labs". */
export function slugify(text: string, fallback = "file"): string {
  const s = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return s || fallback;
}
