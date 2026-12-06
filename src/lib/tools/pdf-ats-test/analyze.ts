/**
 * Reads extracted resume text the way a parser would and checks it for the problems that break
 * applicant tracking systems: no text layer, scrambled order from columns, missing contact
 * details, unknown headings, broken characters. Heuristics only; every result says what it saw.
 */
import type { ExtractedDoc, PageText, TextRun } from "./types";

export type Level = "pass" | "warn" | "fail";

export interface Check {
  id: string;
  level: Level;
  title: string;
  detail: string;
  /** what to do about it, shown in the fix list when level is not pass */
  fix?: string;
}

export interface Analysis {
  /** text in stored order: what most parsers read */
  readingText: string;
  /** text line by line across each page: what layout-based parsers read (PDF only) */
  lineText: string | null;
  words: number;
  checks: Check[];
  fixes: Check[];
  facts: { label: string; value: string }[];
  headingsFound: string[];
}

/* ------------------------------------------------------------------ text assembly */

const isSpace = (s: string) => /^\s*$/.test(s);
const endsSpace = (s: string) => /\s$/.test(s);
const startsSpace = (s: string) => /^\s/.test(s);

/** Join runs in stored order, adding line breaks and spaces from positions the way pdf.js-based parsers do. */
export function streamText(page: PageText): string {
  let out = "";
  let prev: TextRun | null = null;
  for (const r of page.runs) {
    if (!r.str && !r.eol) continue;
    if (prev && r.str) {
      const h = Math.max(r.h, prev.h, 1);
      const newLine = Math.abs(r.y - prev.y) > h * 0.5;
      if (newLine) {
        if (!out.endsWith("\n")) out += "\n";
      } else {
        const gap = r.x - (prev.x + prev.w);
        if (gap > h * 0.18 && !endsSpace(out) && !startsSpace(r.str)) out += gap > h * 2.5 ? "   " : " ";
      }
    }
    out += r.str;
    if (r.eol && !out.endsWith("\n")) out += "\n";
    if (r.str) prev = r;
  }
  return out.replace(/[ \t]+\n/g, "\n").trim();
}

interface GeoLine {
  y: number;
  h: number;
  runs: TextRun[];
}

/** Group runs into visual lines (same baseline), left to right, top to bottom. */
function visualLines(page: PageText): GeoLine[] {
  const runs = page.runs.filter((r) => r.str && !isSpace(r.str));
  const sorted = [...runs].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: GeoLine[] = [];
  for (const r of sorted) {
    const h = Math.max(r.h, 1);
    const line = lines.find((l) => Math.abs(l.y - r.y) < Math.min(l.h, h) * 0.45);
    if (line) {
      line.runs.push(r);
      line.h = Math.max(line.h, h);
    } else lines.push({ y: r.y, h, runs: [r] });
  }
  for (const l of lines) l.runs.sort((a, b) => a.x - b.x);
  return lines.sort((a, b) => b.y - a.y);
}

/** Split a visual line into segments wherever there is a wide horizontal gap. */
function segments(line: GeoLine): { x: number; text: string }[] {
  const segs: { x: number; end: number; text: string }[] = [];
  for (const r of line.runs) {
    const last = segs[segs.length - 1];
    const gap = last ? r.x - last.end : 0;
    if (last && gap < line.h * 2.2) {
      last.text += (gap > line.h * 0.18 && !endsSpace(last.text) && !startsSpace(r.str) ? " " : "") + r.str;
      last.end = Math.max(last.end, r.x + r.w);
    } else segs.push({ x: r.x, end: r.x + r.w, text: r.str });
  }
  return segs.map((s) => ({ x: s.x, text: s.text.trim() }));
}

function lineByLine(page: PageText): string {
  return visualLines(page)
    .map((l) => segments(l).map((s) => s.text).join("   "))
    .join("\n");
}

/* ------------------------------------------------------------------ layout signals */

interface LayoutSignals {
  upwardJumps: number;
  columnPages: number;
  tableLines: number;
  totalLines: number;
}

function layoutSignals(pages: PageText[]): LayoutSignals {
  let upwardJumps = 0;
  let columnPages = 0;
  let tableLines = 0;
  let totalLines = 0;
  for (const p of pages) {
    // stored order jumping back up the page means the file holds blocks out of reading order
    let prev: TextRun | null = null;
    for (const r of p.runs) {
      if (!r.str || isSpace(r.str)) continue;
      if (prev && r.y - prev.y > Math.max(r.h, prev.h, 1) * 4) upwardJumps++;
      prev = r;
    }
    // columns: many lines split by a gap whose right part starts at the same x, with real text in it
    const lines = visualLines(p);
    totalLines += lines.length;
    const bins = new Map<number, number[]>();
    for (const l of lines) {
      const segs = segments(l);
      if (segs.length >= 3) tableLines++;
      for (const s of segs.slice(1)) {
        if (s.x > p.width * 0.62) continue; // right-aligned dates and locations sit further right
        const bin = Math.round(s.x / 8);
        const arr = bins.get(bin) ?? [];
        arr.push(s.text.length);
        bins.set(bin, arr);
      }
    }
    for (const lens of bins.values()) {
      const sorted = [...lens].sort((a, b) => a - b);
      if (sorted.length >= 5 && sorted[Math.floor(sorted.length / 2)] >= 12) {
        columnPages++;
        break;
      }
    }
  }
  return { upwardJumps, columnPages, tableLines, totalLines };
}

/* ------------------------------------------------------------------ content checks */

export const HEADINGS: { name: string; core: boolean; words: string[] }[] = [
  { name: "Education", core: true, words: ["education", "academic background", "academics", "academic qualifications", "educational qualifications", "qualifications", "education and training"] },
  { name: "Experience", core: true, words: ["experience", "work experience", "professional experience", "employment", "employment history", "work history", "internships", "internship experience", "relevant experience", "career history"] },
  { name: "Projects", core: false, words: ["projects", "academic projects", "personal projects", "key projects", "selected projects", "project experience"] },
  { name: "Skills", core: true, words: ["skills", "technical skills", "key skills", "core skills", "skills and tools", "competencies", "core competencies", "skills and interests", "technical expertise"] },
  { name: "Summary", core: false, words: ["summary", "profile", "professional summary", "objective", "career objective", "about me", "personal statement", "personal profile"] },
  { name: "Certifications", core: false, words: ["certifications", "certificates", "licenses", "licences", "licenses and certifications", "courses and certifications"] },
  { name: "Achievements", core: false, words: ["achievements", "awards", "honors", "honours", "awards and achievements", "accomplishments", "honors and awards"] },
  { name: "Leadership and activities", core: false, words: ["leadership", "volunteering", "volunteer experience", "extracurricular activities", "extracurriculars", "activities", "positions of responsibility", "leadership and activities"] },
  { name: "Languages", core: false, words: ["languages", "language skills"] },
  { name: "Publications", core: false, words: ["publications", "research"] },
];

function normaliseHeading(line: string): string {
  let s = line.trim();
  // "E X P E R I E N C E" -> "EXPERIENCE"
  if (/^(?:\p{L} ){3,}\p{L}$/u.test(s)) s = s.replace(/ /g, "");
  return s.toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export function findHeadings(text: string): string[] {
  const found = new Set<string>();
  for (const raw of text.split("\n")) {
    const n = normaliseHeading(raw);
    if (!n || n.split(" ").length > 5) continue;
    for (const h of HEADINGS) if (h.words.some((w) => n === w || n.startsWith(w + " "))) found.add(h.name);
  }
  return HEADINGS.map((h) => h.name).filter((n) => found.has(n));
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const LINKEDIN_RE = /linkedin\.com\/(?:in|pub)\/[^\s|,)]+/i;
const GITHUB_RE = /github\.com\/[^\s|,)]+/i;
const URL_RE = /\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|dev|io|me|org|net|app|site|in|co|uk|ai|xyz|page|tech|design|portfolio)(?:\/[^\s|,)]*)?/gi;

function findPhone(text: string): string | null {
  for (const m of text.match(PHONE_RE) ?? []) {
    const digits = m.replace(/\D/g, "");
    if (digits.length >= 9 && digits.length <= 15 && !/^(19|20)\d{2}\s*[-–]\s*(19|20)\d{2}$/.test(m.trim())) return m.trim();
  }
  return null;
}

interface CharIssues {
  ligatures: string[];
  privateUse: number;
  replacement: number;
  control: number;
  unusual: string[];
  spacedLetters: string[];
  glued: string[];
}

function charIssues(text: string): CharIssues {
  const lig = new Set<string>();
  const unusual = new Set<string>();
  let privateUse = 0;
  let replacement = 0;
  let control = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (c >= 0xfb00 && c <= 0xfb06) lig.add(ch);
    else if ((c >= 0xe000 && c <= 0xf8ff) || c >= 0xf0000) privateUse++;
    else if (c === 0xfffd) replacement++;
    else if ((c < 0x20 && c !== 10 && c !== 9 && c !== 13) || (c >= 0x7f && c < 0xa0)) control++;
    else if ((c >= 0x2190 && c <= 0x21ff) || (c >= 0x2500 && c <= 0x27bf && c !== 0x25cf && c !== 0x25aa) || (c >= 0x2b00 && c <= 0x2bff) || /\p{Extended_Pictographic}/u.test(ch)) unusual.add(ch);
  }
  const spaced = [...text.matchAll(/(?:^|\n|\s{2,})((?:\p{Lu} ){3,}\p{Lu})(?=\s|$)/gu)].map((m) => m[1]);
  const glued = text
    .split(/\s+/)
    .filter((w) => !/[./@:]/.test(w))
    .map((w) => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""))
    .filter((w) => (w.length >= 24 && /^\p{L}+$/u.test(w)) || (w.length >= 14 && (w.match(/\p{Ll}\p{Lu}/gu)?.length ?? 0) >= 2));
  return { ligatures: [...lig], privateUse, replacement, control, unusual: [...unusual], spacedLetters: [...new Set(spaced)].slice(0, 4), glued: [...new Set(glued)].slice(0, 5) };
}

const STANDARD_FONTS = /^(Helvetica|Arial|Times|TimesNewRoman|Courier|Symbol|ZapfDingbats)/i;
const ICON_FONTS = /fontawesome|awesome|material|icon|glyph|wingding|dingbat|symbol/i;

function kb(n: number): string {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/* ------------------------------------------------------------------ main */

export function analyze(d: ExtractedDoc): Analysis {
  const isPdf = d.kind === "pdf";
  const readingText = isPdf ? d.pageText.map(streamText).filter(Boolean).join("\n\n") : d.plainText.trim();
  const lineText = isPdf ? d.pageText.map(lineByLine).filter(Boolean).join("\n\n") : null;
  const nonSpace = readingText.replace(/\s/g, "").length;
  const words = readingText.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const pages = d.pages ?? 1;
  const checks: Check[] = [];
  const add = (c: Check) => checks.push(c);

  // 1. text layer
  if (nonSpace < 40) {
    add({
      id: "text", level: "fail", title: "No readable text",
      detail: d.images ? "The pages are pictures (a scan, a photo or an exported image). A parser sees an empty document." : "Almost no text could be read from this file.",
      fix: "Export the resume from Word, Google Docs or a resume builder as a PDF, rather than scanning or saving it as an image.",
    });
  } else if (isPdf && nonSpace / pages < 250) {
    add({ id: "text", level: "warn", title: "Very little text per page", detail: `About ${words} words over ${pages} page${pages > 1 ? "s" : ""}. Some content may be in images.`, fix: "Make sure every heading and bullet is real text, not part of an image or graphic." });
  } else add({ id: "text", level: "pass", title: "Text can be read", detail: `${words} words of selectable text.` });

  // 2. pages
  if (d.pages != null) {
    const est = d.pagesEstimated ? "about " : "";
    if (pages <= 1) add({ id: "pages", level: "pass", title: "One page", detail: "The usual length for students and new graduates." });
    else if (pages === 2) add({ id: "pages", level: "pass", title: `${est}2 pages`, detail: "Fine for a UK or European CV, or with real experience. In the US and India one page is usual for students.", fix: "If you are a student applying in the US or India, cut to one page." });
    else add({ id: "pages", level: "warn", title: `${est}${pages} pages`, detail: "Long for a student or new graduate resume.", fix: "Cut to one or two pages: keep recent, relevant items and remove older or repeated ones." });
  }

  if (nonSpace >= 40) {
    // 3. contact
    const top = readingText.slice(0, Math.max(400, Math.floor(readingText.length * 0.25)));
    const email = readingText.match(EMAIL_RE)?.[0];
    const headerText = d.docx?.headerFooterText ?? "";
    if (email) {
      const atTop = top.includes(email);
      add({ id: "email", level: atTop ? "pass" : "warn", title: atTop ? "Email found at the top" : "Email found, but not at the top", detail: email, fix: atTop ? undefined : "Put your email, phone and links on the first lines, under your name." });
    } else if (EMAIL_RE.test(headerText)) {
      add({ id: "email", level: "warn", title: "Email only in the page header", detail: "Some systems skip Word headers and footers.", fix: "Move your contact details out of the header into the body of the document." });
    } else add({ id: "email", level: "fail", title: "No email address found", detail: "A parser could not find an email address in the text.", fix: "Add your email address as plain text near the top (not only as an icon or a link)." });

    const phone = findPhone(readingText);
    add(phone ? { id: "phone", level: "pass", title: "Phone number found", detail: phone } : { id: "phone", level: "warn", title: "No phone number found", detail: "Recruiters often call first.", fix: "Add a phone number with your country code, as text." });

    const li = readingText.match(LINKEDIN_RE)?.[0];
    const gh = readingText.match(GITHUB_RE)?.[0];
    const noEmails = readingText.replace(new RegExp(EMAIL_RE.source, "gi"), " ");
    const otherUrl = (noEmails.match(URL_RE) ?? []).find((u) => !/linkedin|github/i.test(u));
    const hiddenProfile = d.links.find((l) => /linkedin\.com|github\.com/i.test(l) && !readingText.toLowerCase().includes(l.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "").toLowerCase()));
    if (li || gh || otherUrl) {
      add({ id: "links", level: hiddenProfile ? "warn" : "pass", title: "Profile links found", detail: [li, gh, otherUrl].filter(Boolean).join(", "), fix: hiddenProfile ? "Some links are hidden behind words: write out the full address (linkedin.com/in/yourname) so parsers can read it." : undefined });
    } else if (hiddenProfile) {
      add({ id: "links", level: "warn", title: "Links hidden behind words", detail: `The file links to ${hiddenProfile}, but the text only shows a word such as "LinkedIn".`, fix: "Write out the full address (linkedin.com/in/yourname) instead of a linked word or icon." });
    } else add({ id: "links", level: "warn", title: "No LinkedIn, GitHub or portfolio link", detail: "Not required, but most employers look for one.", fix: "Add a LinkedIn profile, or GitHub or portfolio link if it fits your field." });

    // 4. headings
    const found = findHeadings(readingText);
    const core = HEADINGS.filter((h) => h.core).map((h) => h.name);
    const hasExpOrProj = found.includes("Experience") || found.includes("Projects");
    const missing = ["Education", "Skills"].filter((h) => !found.includes(h)).concat(hasExpOrProj ? [] : ["Experience or Projects"]);
    add({
      id: "headings",
      level: missing.length === 0 ? "pass" : missing.length === 1 ? "warn" : "fail",
      title: missing.length === 0 ? "Standard section headings" : `Missing heading${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`,
      detail: found.length ? `Found: ${found.join(", ")}.` : "No standard headings were found.",
      fix: missing.length ? `Use plain headings such as ${core.join(", ")} and Projects, each on its own line, so parsers can sort your content.` : undefined,
    });

    // 5. layout
    if (isPdf) {
      const sig = layoutSignals(d.pageText);
      if (sig.columnPages > 0 || sig.upwardJumps >= 3) {
        add({
          id: "layout", level: "warn", title: "Signs of a multi-column layout",
          detail: [sig.columnPages ? `${sig.columnPages} page${sig.columnPages > 1 ? "s have" : " has"} text side by side in columns` : "", sig.upwardJumps >= 3 ? `the stored text jumps back up the page ${sig.upwardJumps} times` : ""].filter(Boolean).join("; ") + ". Compare the two text views below: if lines from different columns are mixed, a parser will mix them too.",
          fix: "Use a single-column layout. Sidebars and two-column designs are often read across both columns, mixing your sections.",
        });
      } else add({ id: "layout", level: "pass", title: "Single-column reading order", detail: "Text reads top to bottom in one stream." });
      if (sig.tableLines >= 4)
        add({ id: "tables", level: "warn", title: "Table-like rows", detail: `${sig.tableLines} lines have three or more separate blocks of text side by side.`, fix: "Replace tables and grids with plain lines: Job title, Organisation, Dates." });
    } else if (d.docx) {
      const x = d.docx;
      if (x.columns > 1) add({ id: "layout", level: "warn", title: `${x.columns}-column page layout`, detail: "The document uses Word columns.", fix: "Use a single column so sections are read in order." });
      else add({ id: "layout", level: "pass", title: "Single-column layout", detail: "No Word columns found." });
      if (x.tables) add({ id: "tables", level: "warn", title: `${x.tables} table${x.tables > 1 ? "s" : ""}`, detail: "Many parsers read tables cell by cell, out of order, or skip them.", fix: "Replace tables with plain lines of text." });
      if (x.textBoxes) add({ id: "textboxes", level: "warn", title: `${x.textBoxes} text box${x.textBoxes > 1 ? "es" : ""}`, detail: "Text in text boxes and shapes is often skipped.", fix: "Move text out of text boxes into the normal body of the document." });
    }

    // 6. characters
    const ci = charIssues(readingText);
    const enc: string[] = [];
    if (ci.privateUse) enc.push(`${ci.privateUse} private-use glyphs (usually icons or a font without a text map)`);
    if (ci.replacement) enc.push(`${ci.replacement} unreadable characters (�)`);
    if (ci.control) enc.push(`${ci.control} control characters`);
    if (enc.length) add({ id: "encoding", level: "fail", title: "Characters that cannot be read", detail: enc.join("; ") + ".", fix: "Replace icon fonts with words (Email, Phone) and re-export with a standard font such as Arial, Calibri or Helvetica." });
    if (ci.ligatures.length) add({ id: "ligatures", level: "warn", title: "Ligature characters", detail: `Found ${ci.ligatures.join(" ")}: "fi" may be read as one symbol, so words like "certified" may not match a search.`, fix: "Turn off ligatures in your editor or use a different font, then export again." });
    if (ci.unusual.length) add({ id: "symbols", level: "warn", title: "Unusual symbols", detail: `Found ${ci.unusual.slice(0, 8).join(" ")}. Parsers may drop or garble arrows, icons and decorative bullets.`, fix: "Use plain bullets (•, -) and write labels as words instead of icons." });
    if (ci.spacedLetters.length) add({ id: "spaced", level: "warn", title: "Letter-spaced text", detail: `Read as separate letters: ${ci.spacedLetters.map((s) => `"${s}"`).join(", ")}.`, fix: "Remove extra letter spacing from headings so they read as whole words." });
    if (ci.glued.length >= 2) add({ id: "glued", level: "warn", title: "Words run together", detail: `For example: ${ci.glued.slice(0, 3).join(", ")}. Spaces between words are missing in the text layer.`, fix: "Re-export with a standard font, or from a different app. Check that you can copy a sentence from the PDF with its spaces." });
    if (!enc.length && !ci.ligatures.length && !ci.unusual.length && !ci.spacedLetters.length && ci.glued.length < 2)
      add({ id: "chars", level: "pass", title: "Clean characters", detail: "No broken glyphs, ligatures or icon characters." });

    // 7. long lines
    const long = readingText.split("\n").filter((l) => l.length > 180).length;
    if (long >= 3) add({ id: "long", level: "warn", title: "Very long lines", detail: `${long} lines run past 180 characters, usually because line breaks are missing or text from columns is merged.`, fix: "Check the extracted text below. Keep each bullet on its own line in a single column." });
  }

  // 8. file
  add(
    d.fileSize <= 1024 * 1024
      ? { id: "size", level: "pass", title: "Small file", detail: kb(d.fileSize) }
      : d.fileSize <= 5 * 1024 * 1024
        ? { id: "size", level: "warn", title: "Large file", detail: `${kb(d.fileSize)}. Some application forms cap uploads at 2 MB.`, fix: "Compress images or remove the photo to bring the file under 1 MB." }
        : { id: "size", level: "fail", title: "File too large", detail: `${kb(d.fileSize)}. Many forms reject files over 5 MB.`, fix: "Remove large images and export again; a text resume is usually under 200 KB." },
  );

  // 9. images
  if (d.images > 0)
    add({ id: "images", level: "warn", title: `${d.images} image${d.images > 1 ? "s" : ""}`, detail: "Photos, logos, icons and charts are ignored by parsers, and any text inside them is lost.", fix: "Remove skill bars, icons and logos; keep information as text. Leave out a photo unless the country expects one." });
  else add({ id: "images", level: "pass", title: "No images", detail: "Everything is text." });

  // 10. fonts (PDF)
  if (d.fonts) {
    const notEmbedded = d.fonts.filter((f) => !f.embedded && !STANDARD_FONTS.test(f.name.replace(/^[A-Z]{6}\+/, "")));
    const type3 = d.fonts.filter((f) => f.type3);
    const icon = d.fonts.filter((f) => ICON_FONTS.test(f.name));
    if (type3.length || notEmbedded.length || icon.length) {
      add({
        id: "fonts", level: "warn", title: `${d.fonts.length} font${d.fonts.length === 1 ? "" : "s"}, some may cause trouble`,
        detail: [notEmbedded.length ? `not embedded: ${notEmbedded.map((f) => f.name).join(", ")}` : "", type3.length ? `${type3.length} Type 3 (drawn) font${type3.length > 1 ? "s" : ""}, which often lose their text` : "", icon.length ? `icon fonts: ${icon.map((f) => f.name).join(", ")}` : ""].filter(Boolean).join("; ") + ".",
        fix: "Export with embedded standard fonts (in Word: Save as PDF with ISO 19005 / embed fonts) and replace icon fonts with words.",
      });
    } else if (d.fonts.length) add({ id: "fonts", level: d.fonts.length > 4 ? "warn" : "pass", title: `${d.fonts.length} font${d.fonts.length === 1 ? "" : "s"}`, detail: d.fonts.length > 4 ? "Many fonts. Two (one for headings, one for text) look cleaner." : "Embedded or standard fonts.", fix: d.fonts.length > 4 ? "Use one or two fonts." : undefined });
  }

  // 11. file name
  const base = d.fileName.replace(/\.[^.]+$/, "");
  if (/^(resume|cv|document|untitled|final|new|my ?resume|scan|download)[\s_()\d-]*$/i.test(base) || /\(\d+\)|copy|final|v\d+$/i.test(base))
    add({ id: "name", level: "warn", title: "Generic file name", detail: `"${d.fileName}" does not say whose resume it is.`, fix: "Name the file Firstname-Lastname-Resume.pdf." });

  const order: Record<Level, number> = { fail: 0, warn: 1, pass: 2 };
  checks.sort((a, b) => order[a.level] - order[b.level]);
  const fixes = checks.filter((c) => c.level !== "pass" && c.fix);

  const facts = [
    { label: "File", value: `${d.fileName}, ${kb(d.fileSize)}` },
    ...(d.pages != null ? [{ label: "Pages", value: `${d.pagesEstimated ? "about " : ""}${d.pages}` }] : []),
    { label: "Words", value: String(words) },
    ...(d.fonts ? [{ label: "Fonts", value: String(d.fonts.length) }] : []),
    { label: "Images", value: String(d.images) },
    ...(d.producer ? [{ label: "Made with", value: d.producer }] : []),
  ];
  return { readingText, lineText, words, checks, fixes, facts, headingsFound: nonSpace >= 40 ? findHeadings(readingText) : [] };
}
