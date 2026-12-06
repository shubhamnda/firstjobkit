/**
 * Print a clean document (a list, a set of stories) without the site around it: the content is
 * written into a hidden iframe and printed from there. Nothing leaves the browser.
 */

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const PRINT_CSS = `
  body { font: 12pt/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: #111; margin: 18mm; }
  h1 { font-size: 18pt; margin: 0 0 4pt; }
  h2 { font-size: 13pt; margin: 16pt 0 6pt; }
  p { margin: 0 0 6pt; }
  ol, ul { margin: 0 0 8pt; padding-left: 18pt; }
  li { margin: 0 0 6pt; }
  .meta { color: #555; font-size: 10pt; margin-bottom: 12pt; }
  .label { font-weight: 600; }
  section { break-inside: avoid; }
`;

/** Print `bodyHtml` (already escaped) under `title`. Call from a click handler. */
export function printDocument(title: string, bodyHtml: string): void {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.position = "fixed";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  frame.style.right = "0";
  frame.style.bottom = "0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${PRINT_CSS}</style></head><body>${bodyHtml}</body></html>`,
  );
  doc.close();
  const cleanup = () => window.setTimeout(() => frame.remove(), 500);
  win.addEventListener("afterprint", cleanup, { once: true });
  window.setTimeout(() => {
    win.focus();
    win.print();
    // some browsers never fire afterprint inside an iframe
    window.setTimeout(() => frame.remove(), 60_000);
  }, 50);
}
