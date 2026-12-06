/**
 * Read a PDF in the browser with pdf.js: positioned text in stored order, images, fonts, links.
 *
 * Worker setup: importing the worker module sets `globalThis.pdfjsWorker`, and pdf.js then runs its
 * parser on the main thread ("fake worker"). That avoids a separate worker URL, which is fragile in a
 * static export with Turbopack; a one- or two-page resume parses in well under a second this way.
 * The legacy build is used for older Safari and Chrome versions students may have.
 */
import type { ExtractedDoc, FontInfo, PageText, TextRun } from "./types";

export class PdfReadError extends Error {
  constructor(
    message: string,
    public code: "password" | "invalid" | "other",
  ) {
    super(message);
  }
}

type PdfJs = typeof import("pdfjs-dist");
let loader: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  loader ??= (async () => {
    await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs");
    const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as PdfJs;
    return pdfjs;
  })().catch((e) => {
    loader = null;
    throw e;
  });
  return loader;
}

interface LoadedFont {
  name?: string;
  loadedName?: string;
  missingFile?: boolean;
  isType3Font?: boolean;
  isSymbolicFont?: boolean;
}

export async function extractPdf(file: File, onProgress?: (msg: string) => void): Promise<ExtractedDoc> {
  const data = new Uint8Array(await file.arrayBuffer());
  onProgress?.("Loading the PDF reader…");
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({
    data,
    disableFontFace: true,
    fontExtraProperties: true,
    useSystemFonts: false,
    stopAtErrors: false,
    verbosity: 0,
  });
  let doc: Awaited<typeof task.promise>;
  const close = () => void task.destroy().catch(() => {});
  try {
    doc = await task.promise;
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    close();
    if (name === "PasswordException") throw new PdfReadError("This PDF is password-protected. Most application forms cannot read protected files: save a copy without a password and test that.", "password");
    if (name === "InvalidPDFException") throw new PdfReadError("This file is not a valid PDF, or it is damaged.", "invalid");
    throw new PdfReadError("This PDF could not be read.", "other");
  }

  try {
    const pageText: PageText[] = [];
    const links = new Set<string>();
    const fonts = new Map<string, FontInfo>();
    let images = 0;
    const OPS = pdfjs.OPS;
    const imageOps = new Set<number>([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageXObjectRepeat, OPS.paintImageMaskXObject, OPS.paintImageMaskXObjectRepeat, OPS.paintImageMaskXObjectGroup, OPS.paintInlineImageXObjectGroup]);

    for (let n = 1; n <= doc.numPages; n++) {
      onProgress?.(`Reading page ${n} of ${doc.numPages}…`);
      const page = await doc.getPage(n);
      const vp = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();
      const runs: TextRun[] = [];
      for (const it of tc.items) {
        if (!("str" in it)) continue;
        const [a, b, , , e, f] = it.transform;
        runs.push({ str: it.str, x: e, y: f, w: it.width, h: it.height || Math.hypot(a, b), eol: it.hasEOL });
      }
      pageText.push({ width: vp.width, height: vp.height, runs });

      try {
        const ops = await page.getOperatorList();
        const fontIds = new Set<string>();
        ops.fnArray.forEach((fn, i) => {
          if (imageOps.has(fn)) images++;
          else if (fn === OPS.setFont) {
            const id = ops.argsArray[i]?.[0];
            if (typeof id === "string") fontIds.add(id);
          }
        });
        for (const id of fontIds) {
          if (fonts.has(id) || !page.commonObjs.has(id)) continue;
          const f = page.commonObjs.get(id) as LoadedFont;
          fonts.set(id, { name: (f.name || f.loadedName || id).replace(/^[A-Z]{6}\+/, ""), embedded: !f.missingFile, type3: !!f.isType3Font, symbolic: !!f.isSymbolicFont });
        }
      } catch {
        /* operator list is optional: keep the text */
      }

      try {
        for (const a of await page.getAnnotations()) {
          const url = (a as { url?: unknown }).url;
          if (typeof url === "string" && url) links.add(url);
        }
      } catch {
        /* no annotations */
      }
      page.cleanup();
    }

    let producer = "";
    try {
      const meta = await doc.getMetadata();
      const info = meta.info as { Producer?: unknown; Creator?: unknown };
      const c = typeof info.Creator === "string" ? info.Creator : "";
      const p = typeof info.Producer === "string" ? info.Producer : "";
      producer = (c && !/^(unknown)?$/i.test(c) ? c : p).slice(0, 80);
    } catch {
      /* metadata is optional */
    }

    // the same font can be loaded once per page under different ids: count unique names
    const unique = new Map<string, FontInfo>();
    for (const f of fonts.values()) if (!unique.has(f.name)) unique.set(f.name, f);

    return {
      kind: "pdf",
      fileName: file.name,
      fileSize: file.size,
      pages: doc.numPages,
      pagesEstimated: false,
      pageText,
      plainText: "",
      links: [...links],
      images,
      fonts: [...unique.values()],
      producer,
    };
  } finally {
    close();
  }
}
