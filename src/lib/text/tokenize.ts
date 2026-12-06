/**
 * A small tokenizer tuned for resumes and job posts.
 *
 * Words are runs of letters and digits (any script). It keeps the shapes that matter in job text:
 * "C++", "C#", "F#", ".NET", "R&D", "P&L", "AT&T", "3+". Hyphens, slashes and dots split words, so
 * "front-end", "CI/CD" and "Node.js" become two tokens each; the skills dictionary is tokenized the
 * same way, so "front-end" and "front end" match each other.
 *
 * Every token keeps its offsets in the original string so callers can highlight it.
 */

export interface Token {
  /** the token as written */
  text: string;
  /** lower case, possessive "'s" removed */
  norm: string;
  /** offset of the first character in the source string */
  start: number;
  /** offset after the last character */
  end: number;
}

const TOKEN_RE = /[\p{L}\p{N}]+(?:['’][\p{L}]+)?(?:&[\p{L}\p{N}]+)*(?:\+\+|\+|#)?/gu;

/** Split text into tokens with offsets. */
export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN_RE.exec(text))) {
    let start = m.index;
    let raw = m[0];
    // ".NET", ".js" as a word on its own: keep the leading dot when it follows a space or start
    if (start > 0 && text[start - 1] === "." && (start === 1 || /[\s(,/]/.test(text[start - 2]))) {
      start -= 1;
      raw = "." + raw;
    }
    out.push({ text: raw, norm: normToken(raw), start, end: m.index + m[0].length });
  }
  return out;
}

/** Lower-case a token and drop a possessive ending ("Excel's" -> "excel"). */
export function normToken(raw: string): string {
  return raw.toLowerCase().replace(/['’]s$/u, "").replace(/’/g, "'");
}

/** Just the normalized words of a text. */
export function words(text: string): string[] {
  return tokenize(text).map((t) => t.norm);
}

/**
 * True when the characters between two tokens are only joiners on one line
 * (spaces, hyphens, slashes, dots), so the tokens read as one phrase.
 */
export function isJoined(text: string, a: Token, b: Token): boolean {
  if (b.start - a.end > 3) return false;
  const gap = text.slice(a.end, b.start);
  return /^[ \-/.]*$/.test(gap);
}
