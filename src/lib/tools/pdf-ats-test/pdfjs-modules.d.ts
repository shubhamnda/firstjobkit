// pdf.js ships no types for its worker bundle; it is imported only for its side effect
// (it sets globalThis.pdfjsWorker so pdf.js can parse on the main thread).
declare module "pdfjs-dist/legacy/build/pdf.worker.min.mjs";
