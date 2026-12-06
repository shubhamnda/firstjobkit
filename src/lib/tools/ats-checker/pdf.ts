/**
 * Read the text of a PDF in the browser with pdfjs-dist, loaded only when a file is chosen.
 * Lines are rebuilt from the position of each text item (top to bottom, left to right), which is
 * close to what an applicant tracking system reads. Browser only: call from an event handler.
 */

export interface PdfText {
  text: string;
  pages: number;
}

interface Item {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

type PdfJs = typeof import("pdfjs-dist");

let loading: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  if (!loading) {
    loading = import("pdfjs-dist").then((pdfjs) => {
      if (!pdfjs.GlobalWorkerOptions.workerPort && !pdfjs.GlobalWorkerOptions.workerSrc) {
        try {
          // the bundler emits the worker as its own file, which works in a static export
          pdfjs.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
        } catch {
          pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        }
      }
      return pdfjs;
    });
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}

function rebuildLines(items: Item[]): string {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: Item[][] = [];
  for (const it of sorted) {
    const line = lines[lines.length - 1];
    const tol = Math.max(2, Math.min(it.h, line?.[0]?.h ?? it.h) * 0.5);
    if (line && Math.abs(line[0].y - it.y) <= tol) line.push(it);
    else lines.push([it]);
  }
  return lines
    .map((line) => {
      line.sort((a, b) => a.x - b.x);
      let s = "";
      let prevEnd: number | null = null;
      for (const it of line) {
        if (prevEnd != null && it.x - prevEnd > Math.max(1, it.h * 0.15) && !s.endsWith(" ") && !it.str.startsWith(" ")) s += " ";
        s += it.str;
        prevEnd = it.x + it.w;
      }
      return s.replace(/\s+/g, " ").trim();
    })
    .filter(Boolean)
    .join("\n");
}

/** Extract the text of a PDF file. Throws a readable Error when it cannot. */
export async function extractPdfText(file: File): Promise<PdfText> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  let doc;
  try {
    doc = await task.promise;
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    if (name === "PasswordException") throw new Error("This PDF is password protected. Remove the password and try again, or paste the text.");
    void task.destroy();
    throw new Error("This file could not be read as a PDF. Paste the text of your resume instead.");
  }
  try {
    const pages: string[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const items: Item[] = [];
      for (const it of content.items) {
        if (!("str" in it) || !it.str) continue;
        const t = it.transform as number[];
        items.push({ str: it.str, x: t[4], y: t[5], w: it.width, h: Math.abs(it.height || t[3] || 10) });
      }
      pages.push(rebuildLines(items));
      page.cleanup();
    }
    return { text: pages.join("\n\n").trim(), pages: doc.numPages };
  } finally {
    void task.destroy();
  }
}
