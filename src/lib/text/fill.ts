/**
 * A tiny text template filler for the letter and email tools (offer reply, resignation letter).
 *
 * - `{name}` is replaced by `vars.name` (whitespace collapsed, trimmed; empty when missing).
 * - `[[ ... ]]` is an optional part: kept only when every `{token}` inside it has a value.
 * - `[[ main || fallback ]]` uses the fallback when the main part cannot be filled (and drops both
 *   when neither can).
 *
 * Values are inserted in one pass and never read again as template syntax, so a value such as
 * "{role}" or "[[x]]" stays literal. Spaces and punctuation left behind by dropped parts are tidied.
 */

export type Vars = Record<string, string | undefined>;

const TOKEN = /\{(\w+)\}/g;
const PART = /\[\[([\s\S]*?)\]\]|\{(\w+)\}/g;

/** A value as it goes into a sentence: one line, single spaces, trimmed. */
export function cleanValue(v: string | undefined): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
}

const has = (vars: Vars, key: string) => cleanValue(vars[key]) !== "";
const usable = (part: string, vars: Vars) => [...part.matchAll(TOKEN)].every((m) => has(vars, m[1]));
const fillTokens = (part: string, vars: Vars) => part.replace(TOKEN, (_m, key: string) => cleanValue(vars[key]));

/** Tidy what dropped parts leave behind: double spaces, a space before punctuation, empty lines. */
export function tidyText(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      line
        .replace(/[ \t]+/g, " ")
        .replace(/ +([,.;:?!)])/g, "$1")
        .replace(/\( +/g, "(")
        .replace(/\(\)/g, "")
        .replace(/,(?=[.;:?!])/g, "")
        .replace(/ +$/g, "")
        .replace(/^ +/g, ""),
    )
    .filter((line, i, all) => !(line === "-" || (line === "" && all[i - 1] === "" && i > 0)))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function fill(template: string, vars: Vars): string {
  const out = template.replace(PART, (_m, part: string | undefined, key: string | undefined) => {
    if (key !== undefined) return cleanValue(vars[key]);
    const [main, alt = ""] = (part ?? "").split("||");
    if (usable(main, vars)) return fillTokens(main, vars);
    if (alt && usable(alt, vars)) return fillTokens(alt, vars);
    return "";
  });
  return tidyText(out);
}

/**
 * Lines a person typed as a list: one per line, bullets and numbering stripped, empty lines and
 * exact repeats dropped, trailing full stops removed so each reads as a list item.
 */
export function parseLines(text: string, max = 12): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw
      .replace(/^\s*(?:[-*•·–]+|\d+[.)])\s*/, "")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[.;,\s]+$/, "");
    if (!line) continue;
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line);
    if (out.length >= max) break;
  }
  return out;
}

/** "1 February 2027": an unambiguous date for letters, read the same way in every country. */
export function letterDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}
