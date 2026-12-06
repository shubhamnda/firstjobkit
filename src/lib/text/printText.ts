/**
 * Print plain text (a letter, a set of answers) on its own clean page, without the site around it.
 * Writes the text into a hidden iframe and prints that frame. Call only from a click handler.
 */
export function printPlainText(title: string, text: string): void {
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
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = text
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  doc.open();
  doc.write(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>` +
      `<style>@page{margin:22mm}body{font:11.5pt/1.5 Georgia,"Times New Roman",serif;color:#000;margin:0}p{margin:0 0 1em;max-width:42em}</style>` +
      `</head><body>${body}</body></html>`,
  );
  doc.close();

  const cleanup = () => setTimeout(() => frame.remove(), 500);
  win.addEventListener("afterprint", cleanup, { once: true });
  setTimeout(() => {
    win.focus();
    win.print();
    // Safari does not always fire afterprint on a frame
    setTimeout(() => frame.parentNode && frame.remove(), 60_000);
  }, 50);
}
