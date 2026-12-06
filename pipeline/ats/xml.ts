/**
 * Minimal XML reading for flat job feeds (Personio, Teamtailor RSS, JazzHR). Not a general
 * parser: it finds elements by tag name, unwraps CDATA and decodes entities, which is all
 * these feeds need. Tag names may carry a namespace prefix ("tt:location").
 */
import { decodeEntities } from "../lib/text";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Inner XML of every `<tag>` element (outermost matches, in document order). */
export function xmlBlocks(xml: string, tag: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`<${esc(tag)}(?:\\s[^>]*)?(/>|>)`, "g");
  const closeTag = `</${tag}>`;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    if (m[1] === "/>") {
      out.push("");
      continue;
    }
    // match nested same-name elements
    let depth = 1;
    let pos = re.lastIndex;
    const openRe = new RegExp(`<${esc(tag)}(?:\\s[^>]*)?>`, "g");
    while (depth > 0) {
      const c = xml.indexOf(closeTag, pos);
      if (c < 0) return out;
      openRe.lastIndex = pos;
      const o = openRe.exec(xml);
      if (o && o.index < c) {
        depth++;
        pos = openRe.lastIndex;
      } else {
        depth--;
        if (depth === 0) {
          out.push(xml.slice(re.lastIndex, c));
          re.lastIndex = c + closeTag.length;
        }
        pos = c + closeTag.length;
      }
    }
  }
  return out;
}

/** Raw (still escaped) content of the first `<tag>`, CDATA unwrapped. */
export function xmlRaw(xml: string, tag: string): string {
  const b = xmlBlocks(xml, tag)[0];
  if (b === undefined) return "";
  return unCdata(b);
}

function unCdata(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim();
}

/** Decoded text of the first `<tag>` (CDATA unwrapped, entities decoded once). */
export function xmlText(xml: string, tag: string): string {
  const b = xmlBlocks(xml, tag)[0];
  if (b === undefined) return "";
  const cdata = /^\s*<!\[CDATA\[/.test(b);
  const v = unCdata(b);
  return cdata ? v : decodeEntities(v);
}

/** Decoded text of every `<tag>`. */
export function xmlTexts(xml: string, tag: string): string[] {
  return xmlBlocks(xml, tag).map((b) => {
    const cdata = /^\s*<!\[CDATA\[/.test(b);
    const v = unCdata(b);
    return cdata ? v : decodeEntities(v);
  });
}
