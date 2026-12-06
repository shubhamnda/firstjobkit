/**
 * Text clean-up shared by every analyser in src/lib/text.
 *
 * Pasted text arrives from PDFs, Word, LinkedIn and job boards with smart quotes, odd dashes,
 * non-breaking spaces and bullet glyphs. `normalizeText` turns these into plain equivalents.
 * It keeps the string length the same for everything except NFKC compatibility characters
 * (ligatures such as "ﬁ"), so offsets found on normalized text should be shown on normalized text.
 */

/** Replace typographic characters with plain ones and unify line endings. */
export function normalizeText(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[‘’‚′`]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−﹘﹣－]/g, "-")
    .replace(/[  -   　]/g, " ")
    .replace(/[​-‍⁠﻿]/g, "")
    .replace(/\t/g, " ");
}

/** Bullet glyphs and list markers that may start a line. */
const BULLET_RE = /^\s*(?:[-*•·▪▫◦○●■□►▶➤➢✓✔→>]+|\(?\d{1,2}[.)]|\(?[a-z][.)](?=\s))\s*/u;

/** Remove a leading bullet or list number ("• ", "- ", "1. ", "a) ") from one line. */
export function stripBullet(line: string): string {
  return line.replace(BULLET_RE, "").trim();
}

/** True when the line starts with a bullet glyph or list number. */
export function hasBullet(line: string): boolean {
  return BULLET_RE.test(line) && line.trim().length > 0;
}

/** Collapse runs of spaces (not newlines) and trim each line. */
export function tidyWhitespace(text: string): string {
  return text
    .split("\n")
    .map((l) => l.replace(/ {2,}/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Count words the way a reader would (tokens with at least one letter or digit). */
export function wordCount(text: string): number {
  const m = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’+#.&/-]*/gu);
  return m ? m.length : 0;
}

/** Escape a string for use inside a RegExp. */
export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
