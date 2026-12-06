/** What the extractors (PDF via pdf.js, Word via unzip + XML) hand to the analysis. */

export interface TextRun {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
  eol: boolean;
}

export interface PageText {
  width: number;
  height: number;
  /** text runs in the order the file stores them (the order most parsers read) */
  runs: TextRun[];
}

export interface FontInfo {
  name: string;
  embedded: boolean;
  type3: boolean;
  symbolic: boolean;
}

export interface ExtractedDoc {
  kind: "pdf" | "docx";
  fileName: string;
  fileSize: number;
  /** null when the format does not know (Word only stores an estimate) */
  pages: number | null;
  pagesEstimated: boolean;
  /** PDF only: positioned text per page */
  pageText: PageText[];
  /** Word only: the body text in document order */
  plainText: string;
  /** link targets (hyperlinks) found in the file */
  links: string[];
  images: number;
  fonts: FontInfo[] | null;
  producer: string;
  /** Word only */
  docx?: { tables: number; textBoxes: number; columns: number; headerFooterText: string };
}
