/**
 * A small, safe Markdown reader for the README preview. It turns Markdown into a plain tree that
 * React renders as elements, so no HTML string is ever built or injected.
 *
 * Supported: headings (#), paragraphs, bullet and numbered lists (one level), horizontal rules,
 * fenced code blocks, and inline bold, italics, `code`, links, images and backslash escapes.
 * Raw HTML is shown as text. Only http(s) and mailto links are kept as links.
 */

export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "em"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "image"; alt: string; src: string };

export type Block =
  | { t: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; c: Inline[] }
  | { t: "paragraph"; c: Inline[] }
  | { t: "list"; ordered: boolean; items: Inline[][] }
  | { t: "rule" }
  | { t: "code"; v: string };

/** A link target the preview may follow: http(s) or mailto, nothing else. */
export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^mailto:[^\s]+@[^\s]+$/i.test(h)) return h;
  try {
    const u = new URL(h);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©" };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const PUNCT = /[!-/:-@[-`{-~]/;

/** Find the index of `close` at or after `from`, skipping backslash-escaped characters. */
function findClose(s: string, close: string, from: number): number {
  for (let i = from; i <= s.length - close.length; i++) {
    if (s[i] === "\\") {
      i++;
      continue;
    }
    if (s.startsWith(close, i)) return i;
  }
  return -1;
}

/** Find the "]" that closes a "[" at `open`, allowing nested brackets. */
function closeBracket(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") {
      i++;
      continue;
    }
    if (c === "`") {
      const end = s.indexOf("`", i + 1);
      if (end > 0) i = end;
      continue;
    }
    if (c === "[") depth++;
    else if (c === "]" && --depth === 0) return i;
  }
  return -1;
}

/** A link destination after "](" at `at`: returns the URL and the index after ")". */
function readDest(s: string, at: number): { url: string; end: number } | null {
  if (s[at] === "<") {
    const close = s.indexOf(">", at);
    if (close < 0 || s[close + 1] !== ")") return null;
    return { url: s.slice(at + 1, close), end: close + 2 };
  }
  let depth = 0;
  for (let i = at; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") {
      i++;
      continue;
    }
    if (c === " ") {
      // an optional "title" after the URL
      const rest = s.slice(i).match(/^ +(?:"[^"]*"|'[^']*')? *\)/);
      return rest ? { url: s.slice(at, i), end: i + rest[0].length } : null;
    }
    if (c === "(") depth++;
    else if (c === ")") {
      if (depth === 0) return { url: s.slice(at, i), end: i + 1 };
      depth--;
    }
  }
  return null;
}

const unescape = (s: string) => decodeEntities(s.replace(/\\([!-/:-@[-`{-~])/g, "$1"));

function isWordChar(c: string | undefined): boolean {
  return !!c && /[\p{L}\p{N}]/u.test(c);
}

/** Parse inline Markdown. `depth` stops runaway nesting on hostile input. */
export function parseInline(s: string, depth = 0): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push({ t: "text", v: decodeEntities(text) });
    text = "";
  };
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "\\" && i + 1 < s.length && PUNCT.test(s[i + 1])) {
      text += s[i + 1] === "&" ? "&amp;" : s[i + 1];
      i += 2;
      continue;
    }
    if (c === "`") {
      const run = s.slice(i).match(/^`+/)![0];
      const end = s.indexOf(run, i + run.length);
      if (end > 0) {
        flush();
        out.push({ t: "code", v: s.slice(i + run.length, end).replace(/^ (.+) $/, "$1") });
        i = end + run.length;
        continue;
      }
      text += run;
      i += run.length;
      continue;
    }
    if (depth < 8 && (c === "[" || (c === "!" && s[i + 1] === "["))) {
      const open = c === "!" ? i + 1 : i;
      const close = closeBracket(s, open);
      if (close > 0 && s[close + 1] === "(") {
        const dest = readDest(s, close + 2);
        if (dest) {
          flush();
          const inner = s.slice(open + 1, close);
          const url = unescape(dest.url);
          if (c === "!") out.push({ t: "image", alt: unescape(inner), src: url });
          else {
            const href = safeHref(url);
            const kids = parseInline(inner, depth + 1);
            if (href) out.push({ t: "link", href, c: kids });
            else out.push(...kids);
          }
          i = dest.end;
          continue;
        }
      }
    }
    if (depth < 8 && (c === "*" || c === "_")) {
      const double = s[i + 1] === c;
      const mark = double ? c + c : c;
      const after = s[i + mark.length];
      // an opening mark is followed by a non-space; "_" must not sit inside a word
      const canOpen = after !== undefined && !/\s/.test(after) && after !== c && !(c === "_" && isWordChar(s[i - 1]));
      if (canOpen) {
        let end = findClose(s, mark, i + mark.length);
        while (end > 0 && (/\s/.test(s[end - 1]) || (c === "_" && isWordChar(s[end + mark.length])) || (!double && s[end + 1] === c))) {
          end = findClose(s, mark, end + (!double && s[end + 1] === c ? 2 : 1));
        }
        if (end > 0) {
          flush();
          const kids = parseInline(s.slice(i + mark.length, end), depth + 1);
          out.push(double ? { t: "strong", c: kids } : { t: "em", c: kids });
          i = end + mark.length;
          continue;
        }
      }
      text += mark;
      i += mark.length;
      continue;
    }
    text += c;
    i++;
  }
  flush();
  return out;
}

const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const RULE = /^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const BULLET = /^ {0,3}[-*+][ \t]+(.*)$/;
const NUMBER = /^ {0,3}\d{1,9}[.)][ \t]+(.*)$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/** Parse Markdown into blocks. */
export function parseMarkdown(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const endPara = () => {
    if (para.length) blocks.push({ t: "paragraph", c: parseInline(para.join(" ")) });
    para = [];
  };
  const endList = () => {
    if (list) blocks.push({ t: "list", ordered: list.ordered, items: list.items.map((x) => parseInline(x)) });
    list = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(FENCE);
    if (fence) {
      endPara();
      endList();
      const code: string[] = [];
      let j = i + 1;
      while (j < lines.length && !lines[j].trimStart().startsWith(fence[1])) code.push(lines[j++]);
      blocks.push({ t: "code", v: code.join("\n") });
      i = j;
      continue;
    }
    if (!line.trim()) {
      endPara();
      endList();
      continue;
    }
    const h = line.match(HEADING);
    if (h) {
      endPara();
      endList();
      blocks.push({ t: "heading", level: h[1].length as 1 | 2 | 3 | 4 | 5 | 6, c: parseInline((h[2] ?? "").trim()) });
      continue;
    }
    if (RULE.test(line)) {
      endPara();
      endList();
      blocks.push({ t: "rule" });
      continue;
    }
    const b = line.match(BULLET);
    const n = b ? null : line.match(NUMBER);
    if (b || n) {
      endPara();
      const ordered = !!n;
      const cur = list as { ordered: boolean; items: string[] } | null;
      if (cur && cur.ordered !== ordered) endList();
      if (!list) list = { ordered, items: [] };
      list.items.push((b ?? n)![1]);
      continue;
    }
    // a line under a list item continues it; otherwise it is paragraph text
    const curList = list as { ordered: boolean; items: string[] } | null;
    if (curList && /^\s+/.test(line)) {
      curList.items[curList.items.length - 1] += ` ${line.trim()}`;
      continue;
    }
    endList();
    para.push(line.trim());
  }
  endPara();
  endList();
  return blocks;
}

/** The plain text of inline nodes (for labels and tests). */
export function inlineText(nodes: Inline[]): string {
  return nodes
    .map((n) => {
      switch (n.t) {
        case "text":
        case "code":
          return n.v;
        case "image":
          return n.alt;
        default:
          return inlineText(n.c);
      }
    })
    .join("");
}
