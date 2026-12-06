"use client";

import { useRef, useState } from "react";
import { analyze, type Analysis, type Level } from "@/lib/tools/pdf-ats-test/analyze";
import { copyText } from "@/lib/useLocalStorage";
import styles from "./pdf-ats-test.module.css";
import { handoffFile, useHandoff } from "@/lib/handoff";

const MAX_BYTES = 30 * 1024 * 1024;
const LEVEL_TAG: Record<Level, { cls: string; text: string }> = {
  pass: { cls: "tag--ok", text: "Pass" },
  warn: { cls: "tag--warn", text: "Check" },
  fail: { cls: "tag--bad", text: "Fix" },
};

type State =
  | { phase: "idle" }
  | { phase: "reading"; msg: string }
  | { phase: "error"; msg: string }
  | { phase: "done"; result: Analysis; kind: "pdf" | "docx" };

function kindOf(f: File): "pdf" | "docx" | null {
  const n = f.name.toLowerCase();
  if (f.type === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (n.endsWith(".docx") || f.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx";
  return null;
}

export function PdfAtsTest() {
  const [state, setState] = useState<State>({ phase: "idle" });
  const [over, setOver] = useState(false);
  const [view, setView] = useState<"stored" | "lines">("stored");
  const [copied, setCopied] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const run = async (file: File) => {
    const kind = kindOf(file);
    if (!kind) return setState({ phase: "error", msg: `"${file.name}" is not a PDF or Word (.docx) file.` });
    if (file.size > MAX_BYTES) return setState({ phase: "error", msg: "This file is over 30 MB. A resume should be well under 1 MB: remove large images and export again." });
    setState({ phase: "reading", msg: "Opening the file…" });
    setView("stored");
    try {
      const extracted =
        kind === "pdf"
          ? await (await import("@/lib/tools/pdf-ats-test/extract-pdf")).extractPdf(file, (msg) => setState({ phase: "reading", msg }))
          : await (await import("@/lib/tools/pdf-ats-test/extract-docx")).extractDocx(file);
      setState({ phase: "done", result: analyze(extracted), kind });
      requestAnimationFrame(() => resultsRef.current?.focus());
    } catch (e) {
      setState({ phase: "error", msg: e instanceof Error && e.message ? e.message : "This file could not be read." });
    }
  };

  const runExample = async () => {
    setState({ phase: "reading", msg: "Making the example resume…" });
    try {
      const [{ renderResumePdf }, { sampleResume }, { buildDoc }, { DEFAULT_SETTINGS }] = await Promise.all([
        import("@/components/tools/resume-builder/ResumePdf"),
        import("@/lib/resume/sample"),
        import("@/lib/resume/format"),
        import("@/lib/resume/schema"),
      ]);
      const blob = await renderResumePdf({ doc: buildDoc(sampleResume(), DEFAULT_SETTINGS), template: "classic", font: "sans", paper: "A4" });
      await run(new File([blob], "Alex-Morgan-Resume.pdf", { type: "application/pdf" }));
    } catch {
      setState({ phase: "error", msg: "The example could not be made in this browser." });
    }
  };

  useHandoff("pdf-ats-test", (h) => {
    void handoffFile(h).then((f) => f && run(f));
  });

  const onFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (f) void run(f);
  };

  const copy = async (text: string) => {
    const ok = await copyText(text);
    setCopied(ok ? "Copied" : "Copy failed");
    setTimeout(() => setCopied(""), 2000);
  };

  const result = state.phase === "done" ? state.result : null;
  const shownText = result ? (view === "lines" && result.lineText ? result.lineText : result.readingText) : "";
  const tally = result ? (["fail", "warn", "pass"] as Level[]).map((l) => ({ l, n: result.checks.filter((c) => c.level === l).length })).filter((x) => x.n) : [];

  return (
    <>
      <div
        className={styles.drop}
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onFiles(e.dataTransfer.files);
        }}
      >
        <p className={styles.dropTitle}>Drop your resume here</p>
        <p className="muted">PDF works best. Word (.docx) files are checked too.</p>
        <div className="btn-row">
          <button type="button" className="btn btn--primary" onClick={() => inputRef.current?.click()}>
            Choose a file to test
          </button>
          <button type="button" className="btn btn--secondary" onClick={runExample}>
            Try an example
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          hidden
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <p className={styles.privacy}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1.5 2.5 3.8v3.7c0 3.3 2.3 6 5.5 7 3.2-1 5.5-3.7 5.5-7V3.8z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
          Your file is read inside this browser. It is never uploaded.
        </p>
      </div>

      <div className={styles.status} aria-live="polite">
        {state.phase === "reading" ? <p>{state.msg}</p> : null}
        {state.phase === "error" ? <p className={styles.error}>{state.msg}</p> : null}
      </div>

      {result ? (
        <div ref={resultsRef} tabIndex={-1} className={styles.summary} aria-label="Test results" role="region">
          <div className="tool-panel tool-panel--surface">
            <div className={styles.summary}>
              <dl className={styles.facts}>
                {result.facts.map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd className="num">{f.value}</dd>
                  </div>
                ))}
              </dl>
              <div className={styles.tally}>
                {tally.map(({ l, n }) => (
                  <span key={l} className={`tag ${LEVEL_TAG[l].cls}`}>
                    {n} {l === "pass" ? "passed" : l === "warn" ? "to check" : "to fix"}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.results}>
            <div className={styles.col}>
              <div className="tool-panel">
                <h2 className={styles.h}>What to fix</h2>
                {result.fixes.length ? (
                  <ol className={styles.fixes}>
                    {result.fixes.map((c) => (
                      <li key={c.id}>
                        <strong>{c.title}.</strong> {c.fix}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>Nothing to fix. Parsers should read this file in the right order. Still compare the text on the right with your resume.</p>
                )}
              </div>

              <div className="tool-panel">
                <h2 className={styles.h}>Checks</h2>
                <ul className={styles.checks}>
                  {result.checks.map((c) => (
                    <li key={c.id} className={styles.check}>
                      <span className={`tag ${LEVEL_TAG[c.level].cls}`}>{LEVEL_TAG[c.level].text}</span>
                      <div>
                        <p className={styles.checkTitle}>{c.title}</p>
                        <p className={styles.checkDetail}>{c.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.col}>
              <div className="tool-panel">
                <div className={styles.textHead}>
                  <h2 className={styles.h} style={{ margin: 0 }}>What a parser reads</h2>
                  {result.lineText != null ? (
                    <div className={styles.views} role="group" aria-label="Text order">
                      <button type="button" className="chip" aria-pressed={view === "stored"} onClick={() => setView("stored")}>
                        Stored order
                      </button>
                      <button type="button" className="chip" aria-pressed={view === "lines"} onClick={() => setView("lines")}>
                        Line by line
                      </button>
                    </div>
                  ) : null}
                </div>
                <p className="t-small muted" style={{ marginBottom: "var(--s-3)" }}>
                  {view === "lines" && result.lineText != null
                    ? "Some systems read straight across the page. With columns, this view mixes lines from both sides."
                    : "The text in the order the file stores it, which is what most parsers use. Check it reads in the same order as your resume."}
                </p>
                <pre className={styles.text} tabIndex={0} aria-label="Extracted text">
                  {shownText || "(no text found)"}
                </pre>
                <div className={styles.copyRow}>
                  <button type="button" className={styles.inlineBtn} onClick={() => copy(shownText)} disabled={!shownText}>
                    Copy text
                  </button>
                  <span aria-live="polite">{copied}</span>
                  <span>{result.words} words</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
