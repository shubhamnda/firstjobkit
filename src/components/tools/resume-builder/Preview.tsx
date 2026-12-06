"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ResumeDoc } from "@/lib/resume/format";
import type { FontChoice, PaperSize, TemplateId } from "@/lib/resume/schema";
import { PAPER, PDF_FONTS, PT_TO_PX, TEMPLATES } from "@/lib/resume/templates";
import styles from "./resume-builder.module.css";

interface SheetOptions {
  template: TemplateId;
  paper: PaperSize;
  font: FontChoice;
}

function sheetVars({ template, paper, font }: SheetOptions): CSSProperties {
  const t = TEMPLATES[template];
  return {
    width: `${PAPER[paper].w}pt`,
    fontFamily: PDF_FONTS[font].css,
    "--my": `${t.marginY}pt`,
    "--mx": `${t.marginX}pt`,
    "--base": `${t.base}pt`,
    "--lh": String(t.lineHeight),
    "--name": `${t.nameSize}pt`,
    "--label": `${t.labelSize}pt`,
    "--heading": `${t.headingSize}pt`,
    "--section-gap": `${t.sectionGap}pt`,
    "--item-gap": `${t.itemGap}pt`,
    "--heading-gap": `${t.headingGap}pt`,
    "--align": t.align,
  } as CSSProperties;
}

/** The resume as HTML, laid out with the same sizes as the PDF. */
function SheetContent({ doc, accent }: { doc: ResumeDoc; accent: boolean }) {
  const empty = !doc.name && !doc.contact.length && !doc.summary && !doc.sections.length;
  return (
    <>
      <div className={styles.pHeader}>
        <p className={`${styles.pName} ${doc.name ? "" : styles.pPlaceholder}`}>{doc.name || "Your name"}</p>
        {doc.label ? <p className={styles.pLabel}>{doc.label}</p> : null}
        <p className={`${styles.pContact} ${doc.contact.length ? "" : styles.pPlaceholder}`}>{doc.contact.length ? doc.contact.join(" | ") : "City | email | phone | linkedin.com/in/you"}</p>
      </div>
      {accent ? <div className={styles.pRule} /> : null}
      {empty ? <p className={`${styles.pSummary} ${styles.pPlaceholder}`}>Your education, experience, projects and skills appear here as you type.</p> : null}
      {doc.summary ? <p className={styles.pSummary}>{doc.summary}</p> : null}
      {doc.sections.map((s) => (
        <div key={s.key} className={styles.pSection}>
          <p className={styles.pHeading}>{s.title}</p>
          {s.items.map((it, i) => (
            <div key={i} className={styles.pItem}>
              {it.title || it.titleRight ? (
                <div className={styles.pRow}>
                  <span className={styles.pTitle}>{it.title}</span>
                  {it.titleRight ? <span className={styles.pRight}>{it.titleRight}</span> : null}
                </div>
              ) : null}
              {it.sub || it.subRight ? (
                <div className={styles.pRow}>
                  <span className={styles.pSub}>{it.sub}</span>
                  {it.subRight ? <span className={styles.pSubRight}>{it.subRight}</span> : null}
                </div>
              ) : null}
              {it.text ? <p className={styles.pText}>{it.text}</p> : null}
              {it.bullets.length ? (
                <ul className={styles.pBullets}>
                  {it.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
          {s.lines.map((l, i) => (
            <p key={i} className={styles.pLine}>
              {l.label ? <b>{l.label}: </b> : null}
              {l.text}
            </p>
          ))}
        </div>
      ))}
    </>
  );
}

export function Preview({ doc, options, contentHeight, onContentHeight }: { doc: ResumeDoc; options: SheetOptions; contentHeight: number; onContentHeight: (px: number) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const t = TEMPLATES[options.template];
  const paper = PAPER[options.paper];
  const pageW = paper.w * PT_TO_PX;
  const pageH = paper.h * PT_TO_PX;
  const my = t.marginY * PT_TO_PX;
  const perPage = pageH - 2 * my;

  useEffect(() => {
    const wrap = wrapRef.current;
    const content = contentRef.current;
    if (!wrap || !content) return;
    const ro = new ResizeObserver(() => {
      // a hidden preview (phone, edit view) measures 0: keep the last real values
      if (wrap.clientWidth > 0) setWidth(wrap.clientWidth);
      if (content.offsetHeight > 0) onContentHeight(content.offsetHeight);
    });
    ro.observe(wrap);
    ro.observe(content);
    return () => ro.disconnect();
  }, [onContentHeight]);

  const scale = width ? width / pageW : 0;
  const sheetH = Math.max(pageH, contentHeight + 2 * my);
  const breaks = contentHeight > perPage + 1 ? Array.from({ length: Math.ceil(contentHeight / perPage) - 1 }, (_, k) => my + (k + 1) * perPage) : [];

  return (
    <div ref={wrapRef} className={styles.sheetWrap} style={{ height: scale ? sheetH * scale : undefined, aspectRatio: scale ? undefined : `${paper.w} / ${paper.h}` }}>
      <div
        className={styles.sheet}
        data-accent={t.accent}
        data-rule={t.headingRule}
        data-resume-sheet=""
        style={{ ...sheetVars(options), minHeight: `${paper.h}pt`, transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
      >
        <div ref={contentRef}>
          <SheetContent doc={doc} accent={t.accent} />
        </div>
        {breaks.map((y, k) => (
          <div key={k} className={styles.pageBreak} style={{ top: y }} aria-hidden="true">
            <span>Page {k + 2}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Print the resume on its own: an invisible iframe gets the same sheet and the site's stylesheets,
 * with @page set to the chosen paper and margins, so the browser prints only the resume.
 */
export function printResume(options: SheetOptions): boolean {
  const sheet = document.querySelector<HTMLElement>("[data-resume-sheet]");
  if (!sheet) return false;
  const t = TEMPLATES[options.template];
  const paper = options.paper === "A4" ? "A4" : "letter";
  const clone = sheet.cloneNode(true) as HTMLElement;
  clone.removeAttribute("data-resume-sheet");
  clone.classList.add(styles.printSheet);
  clone.style.transform = "none";
  clone.style.minHeight = "0";
  clone.style.visibility = "visible";
  clone.querySelectorAll(`.${styles.pageBreak}`).forEach((n) => n.remove());

  const css = [...document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>('link[rel="stylesheet"], style')]
    .map((n) => (n instanceof HTMLLinkElement ? `<link rel="stylesheet" href="${n.href}">` : `<style>${n.textContent ?? ""}</style>`))
    .join("");
  const name = sheet.querySelector(`.${styles.pName}`)?.textContent ?? "Resume";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name.replace(/</g, "")}</title>${css}<style>
    @page { size: ${paper}; margin: ${t.marginY}pt ${t.marginX}pt; }
    html, body { background: white !important; margin: 0; padding: 0; }
  </style></head><body>${clone.outerHTML}</body></html>`;

  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  const cleanup = () => setTimeout(() => frame.remove(), 500);
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) return cleanup();
    w.addEventListener("afterprint", cleanup);
    setTimeout(cleanup, 120_000);
    w.focus();
    w.print();
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
  return true;
}
