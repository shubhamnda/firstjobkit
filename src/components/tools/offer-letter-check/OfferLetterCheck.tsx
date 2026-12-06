"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { EXAMPLES, SEVERITY_NAME, checkOffer, type Finding, type Severity } from "@/lib/tools/offer-letter-check/rules";
import { escapeHtml, printDocument } from "@/lib/tools/questions-to-ask/print";
import { copyText, downloadFile } from "@/lib/useLocalStorage";
import { useFlash } from "@/components/tools/interview-questions/useFlash";
import styles from "./offer-letter-check.module.css";
import { useHandoff } from "@/lib/handoff";

const SEVERITY_TAG: Record<Severity, string> = { review: "tag tag--bad", ask: "tag tag--warn", info: "tag" };
const GROUP_LINE: Record<Severity, string> = {
  review: "Clauses that can cost you money or limit your next move. Understand them before you sign.",
  ask: "Common clauses where the details matter. Ask how they work in practice.",
  info: "Standard items, explained so you know what to expect.",
};

export function OfferLetterCheck() {
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<string | null>(null);
  const [exampleId, setExampleId] = useState(EXAMPLES[0].id);
  const [error, setError] = useState<string | null>(null);
  const [flashMsg, flash] = useFlash();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusResult = useRef(false);
  const ids = useId();

  const result = useMemo(() => (checked ? checkOffer(checked) : null), [checked]);
  const stale = checked !== null && checked !== text;

  useEffect(() => {
    if (result && focusResult.current) {
      focusResult.current = false;
      headingRef.current?.focus();
    }
  }, [result]);

  function run(t = text) {
    if (t.trim().split(/\s+/).length < 15) {
      setError("Paste the full offer letter or contract text: at least a few sentences.");
      setChecked(null);
      return;
    }
    setError(null);
    focusResult.current = true;
    setChecked(t);
  }

  useHandoff("offer-letter-check", (h) => {
    if (!h.text) return;
    setText(h.text);
    run(h.text);
  });

  function loadExample() {
    const ex = EXAMPLES.find((e) => e.id === exampleId) ?? EXAMPLES[0];
    setText(ex.text);
    run(ex.text);
  }

  const counts = result
    ? (["review", "ask", "info"] as const).map((s) => ({ s, n: result.findings.filter((f) => f.severity === s).length }))
    : [];

  const questionsText = () => (result ? `Questions to ask before you sign\n\n${result.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n` : "");

  async function copyQuestions() {
    flash((await copyText(questionsText())) ? "Questions copied" : "Copy failed. Select the text and copy it instead.");
  }

  function downloadReport() {
    if (!result) return;
    const lines = [
      "Offer letter check (FirstJobKit). Not legal advice.",
      "",
      ...(result.terms.length ? ["Key terms", ...result.terms.map((t) => `  ${t.label}: ${t.value}`), ""] : []),
      ...result.findings.flatMap((f) => [
        `[${SEVERITY_NAME[f.severity]}] ${f.title}${f.value ? ` (${f.value})` : ""}`,
        `  ${f.explain}`,
        ...f.excerpts.map((e) => `  From the letter: "${e}"`),
        "",
      ]),
      ...(result.missing.length ? ["Not found in the letter", ...result.missing.map((m) => `  - ${m.title}`), ""] : []),
      questionsText(),
    ];
    downloadFile("offer-letter-check.txt", lines.join("\n"));
    flash("Downloaded");
  }

  function printQuestions() {
    if (!result) return;
    printDocument(
      "Questions to ask before you sign",
      `<h1>Questions to ask before you sign</h1><p class="meta">From the FirstJobKit offer letter check. Not legal advice.</p><ol>${result.questions
        .map((q) => `<li>${escapeHtml(q)}</li>`)
        .join("")}</ol>`,
    );
  }

  return (
    <>
      <form
        className={`tool-panel tool-panel--surface ${styles.form}`}
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <div className="field">
          <label htmlFor={`${ids}-text`}>Offer letter or contract text</label>
          <textarea
            id={`${ids}-text`}
            className={`textarea ${styles.letter}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Copy the text from the PDF or email and paste it here."
            aria-describedby={`${ids}-hint${error ? ` ${ids}-err` : ""}`}
            aria-invalid={error ? true : undefined}
          />
          {error ? <p id={`${ids}-err`} className="t-small" style={{ color: "var(--bad)" }}>{error}</p> : null}
          <p id={`${ids}-hint`} className={styles.hint}>Nothing you paste is saved or uploaded. You can remove names and addresses first if you prefer.</p>
        </div>
        <div className="btn-row">
          <button type="submit" className="btn btn--primary">Check offer letter</button>
          {text ? (
            <button type="button" className="btn btn--secondary" onClick={() => { setText(""); setChecked(null); setError(null); }}>Clear</button>
          ) : null}
        </div>
        <div className={styles.exampleRow}>
          <div className="field">
            <label htmlFor={`${ids}-ex`}>Example letter</label>
            <select id={`${ids}-ex`} className="select" value={exampleId} onChange={(e) => setExampleId(e.target.value)}>
              {EXAMPLES.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={loadExample}>Try an example</button>
          </div>
        </div>
      </form>

      <p className="sr-only" aria-live="polite">
        {result ? `${result.findings.length} clauses found. ${counts.map((c) => `${c.n} ${SEVERITY_NAME[c.s].toLowerCase()}`).join(", ")}.` : ""}
      </p>

      {result ? (
        <>
          <div className={`tool-panel ${styles.summary}`}>
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="t-card">Summary</h2>
              {stale ? <p className="t-small" style={{ color: "var(--warn)", marginTop: "var(--s-2)" }}>You have edited the text since this check. Check it again to update.</p> : null}
            </div>
            <div className={styles.counts}>
              {counts.map((c) => (
                <span key={c.s} className={c.n ? SEVERITY_TAG[c.s] : "tag"}>
                  <span className="num">{c.n}</span>&nbsp;{SEVERITY_NAME[c.s].toLowerCase()}
                </span>
              ))}
            </div>
            {result.terms.length ? (
              <dl className={styles.terms}>
                {result.terms.map((t) => (
                  <div key={t.label} className={styles.term}>
                    <dt>{t.label}</dt>
                    <dd>{t.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {!result.findings.length ? (
              <p>No common clauses were recognised. The text may be short, unusual or formatted as a table: read it carefully, and use the questions below.</p>
            ) : null}
            {result.findings.some((f) => f.id === "ctc") ? (
              <p className="t-small">
                To estimate monthly in-hand pay from a CTC figure, try the <Link className="link" href="/tools/take-home-pay/">take-home pay calculator</Link>
              </p>
            ) : null}
          </div>

          {(["review", "ask", "info"] as const).map((sev) => {
            const list = result.findings.filter((f) => f.severity === sev);
            if (!list.length) return null;
            return (
              <div key={sev} className={styles.group}>
                <div className={styles.groupHead}>
                  <h2 className="t-card">{SEVERITY_NAME[sev]}</h2>
                  <span className="t-small muted num">{list.length}</span>
                </div>
                <p className="muted">{GROUP_LINE[sev]}</p>
                <ul className={styles.findings}>
                  {list.map((f) => <FindingItem key={f.id} f={f} />)}
                </ul>
              </div>
            );
          })}

          {result.missing.length ? (
            <div className="tool-panel">
              <h2 className="t-card" style={{ marginBottom: "var(--s-2)" }}>Not found in the letter</h2>
              <p className="muted" style={{ marginBottom: "var(--s-3)" }}>These are usually written down somewhere. They may be in a separate contract or policy, so ask where.</p>
              <ul className={styles.missing}>
                {result.missing.map((m) => <li key={m.title}>{m.title}</li>)}
              </ul>
            </div>
          ) : null}

          <div className="tool-panel tool-panel--surface" style={{ display: "grid", gap: "var(--s-4)" }}>
            <h2 className="t-card">Ask before you sign</h2>
            <p className="muted">Asking politely, by email, is normal. Written answers are easier to refer back to.</p>
            <ol className={styles.questions}>
              {result.questions.map((q) => <li key={q}>{q}</li>)}
            </ol>
            <div className="btn-row">
              <button type="button" className="btn btn--secondary" onClick={copyQuestions}>Copy questions</button>
              <button type="button" className="btn btn--secondary" onClick={printQuestions}>Print questions</button>
              <button type="button" className="btn btn--secondary" onClick={downloadReport}>Download full report</button>
            </div>
            <p className="t-small muted" aria-live="polite">{flashMsg ?? ""}</p>
          </div>

          <p className="t-small muted">
            This check looks for common wording and explains it in general terms. It is not legal advice and can miss clauses or
            misread unusual wording. Laws on bonds, non-competes, notice and deductions differ by country and state. For anything
            that worries you, ask the employer in writing, or get advice from a lawyer, a university careers service, a union or
            an official employment advice service where you live.
          </p>
        </>
      ) : null}
    </>
  );
}

function FindingItem({ f }: { f: Finding }) {
  return (
    <li className={styles.finding}>
      <div className={styles.findingHead}>
        <span className={styles.findingTitle}>{f.title}</span>
        <span className={SEVERITY_TAG[f.severity]}>{SEVERITY_NAME[f.severity]}</span>
      </div>
      {f.value ? <p className={styles.value}>{f.value}</p> : null}
      <p>{f.explain}</p>
      {f.excerpts.length ? (
        <div>
          <p className={styles.label}>From your letter</p>
          <div className={styles.quotes}>
            {f.excerpts.map((e) => <p key={e} className={styles.quote}>{e}</p>)}
          </div>
        </div>
      ) : null}
      {f.ask.length ? (
        <div>
          <p className={styles.label}>You could ask</p>
          <ul className={styles.asks}>
            {f.ask.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </div>
      ) : null}
    </li>
  );
}
