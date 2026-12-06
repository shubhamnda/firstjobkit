/**
 * Read a Word .docx in the browser: unzip with DecompressionStream, walk word/document.xml in
 * document order (what parsers read), and note tables, text boxes, columns, images and header text.
 */
import type { ExtractedDoc } from "./types";

interface ZipEntry {
  name: string;
  method: number;
  compSize: number;
  offset: number;
}

function readZipDirectory(buf: Uint8Array): ZipEntry[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const out: ZipEntry[] = [];
  for (let k = 0; k < count && p + 46 <= buf.length; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const compSize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const offset = dv.getUint32(p + 42, true);
    out.push({ name: dec.decode(buf.subarray(p + 46, p + 46 + nameLen)), method, compSize, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

async function readEntry(buf: Uint8Array, e: ZipEntry): Promise<string> {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const start = e.offset + 30 + dv.getUint16(e.offset + 26, true) + dv.getUint16(e.offset + 28, true);
  const raw = buf.slice(start, start + e.compSize);
  if (e.method === 0) return new TextDecoder().decode(raw);
  if (e.method !== 8) throw new Error("unsupported compression");
  const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}

const kids = (el: Element) => Array.from(el.children);

/** Text of a part, paragraph by paragraph; tables cell by cell; skips mc:Fallback duplicates. */
function partText(xml: string, stats?: { tables: number; textBoxes: number }): string {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const lines: string[] = [];
  let line = "";
  const flush = () => {
    if (line.trim()) lines.push(line.replace(/[ \t]+/g, " ").trim());
    line = "";
  };
  const walk = (el: Element) => {
    const n = el.localName;
    if (n === "Fallback") return;
    if (n === "t") {
      line += el.textContent ?? "";
      return;
    }
    if (n === "tab") line += " ";
    if (n === "br" || n === "cr") flush();
    if (n === "tbl" && stats) stats.tables++;
    if (n === "txbxContent" && stats) stats.textBoxes++;
    kids(el).forEach(walk);
    if (n === "p") flush();
    if (n === "tc") flush();
  };
  if (doc.documentElement) walk(doc.documentElement);
  flush();
  return lines.join("\n");
}

export async function extractDocx(file: File): Promise<ExtractedDoc> {
  if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot open Word files. Update it, or test a PDF instead.");
  const buf = new Uint8Array(await file.arrayBuffer());
  let entries: ZipEntry[];
  try {
    entries = readZipDirectory(buf);
  } catch {
    throw new Error("This file is not a valid .docx document.");
  }
  const byName = (n: string) => entries.find((e) => e.name === n);
  const main = byName("word/document.xml");
  if (!main) throw new Error("This file is not a Word .docx document. Older .doc files are not supported: save as .docx or PDF.");

  const stats = { tables: 0, textBoxes: 0 };
  const xml = await readEntry(buf, main);
  const plainText = partText(xml, stats);
  const colMatch = [...xml.matchAll(/<w:cols\b[^>]*w:num="(\d+)"/g)].map((m) => Number(m[1]));
  const columns = colMatch.length ? Math.max(...colMatch) : 1;

  const hf: string[] = [];
  for (const e of entries.filter((x) => /^word\/(header|footer)\d*\.xml$/.test(x.name))) {
    try {
      hf.push(partText(await readEntry(buf, e)));
    } catch {
      /* skip unreadable part */
    }
  }

  const links: string[] = [];
  const rels = byName("word/_rels/document.xml.rels");
  if (rels) {
    try {
      for (const m of (await readEntry(buf, rels)).matchAll(/Target="([^"]+)"[^>]*TargetMode="External"/g)) links.push(m[1].replace(/&amp;/g, "&"));
    } catch {
      /* no links */
    }
  }

  let pages: number | null = null;
  const app = byName("docProps/app.xml");
  if (app) {
    try {
      const m = (await readEntry(buf, app)).match(/<Pages>(\d+)<\/Pages>/);
      if (m) pages = Number(m[1]) || null;
    } catch {
      /* no page count */
    }
  }

  return {
    kind: "docx",
    fileName: file.name,
    fileSize: file.size,
    pages,
    pagesEstimated: true,
    pageText: [],
    plainText,
    links,
    images: entries.filter((e) => /^word\/media\//.test(e.name)).length,
    fonts: null,
    producer: "",
    docx: { tables: stats.tables, textBoxes: stats.textBoxes, columns, headerFooterText: hf.join("\n").trim() },
  };
}
