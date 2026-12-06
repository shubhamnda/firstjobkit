"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  GENUINE_EXAMPLE,
  REPORTING,
  SCAM_EXAMPLE,
  STRENGTH_NAME,
  assess,
  type CheckInput,
  type RiskLevel,
  type Strength,
} from "@/lib/tools/scam-checker/rules";
import styles from "./scam-checker.module.css";
import { useHandoff } from "@/lib/handoff";

const LEVEL: Record<RiskLevel, { name: string; tag: string; seg: string; line: string }> = {
  high: {
    name: "High risk",
    tag: "tag tag--bad",
    seg: styles.segHigh,
    line: "This message shows strong signs of a job scam. Do not pay, share documents or install anything until you have verified the employer yourself.",
  },
  medium: {
    name: "Medium risk",
    tag: "tag tag--warn",
    seg: styles.segMedium,
    line: "Some warning signs. Verify the company and the recruiter independently before you share personal details.",
  },
  low: {
    name: "Low risk",
    tag: "tag tag--ok",
    seg: styles.segLow,
    line: "No common scam signs found in this text. That does not prove it is genuine: still check the company yourself before sharing documents or money.",
  },
};

const STRENGTH_TAG: Record<Strength, string> = { 3: "tag tag--bad", 2: "tag tag--warn", 1: "tag" };

export function ScamChecker() {
  const [text, setText] = useState("");
  const [sender, setSender] = useState("");
  const [company, setCompany] = useState("");
  const [checked, setChecked] = useState<CheckInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const focusResult = useRef(false);
  const ids = useId();

  const result = useMemo(() => (checked ? assess(checked) : null), [checked]);
  const stale = !!checked && (checked.text !== text || checked.senderEmail !== sender || checked.companyDomain !== company);

  useEffect(() => {
    if (result && focusResult.current) {
      focusResult.current = false;
      resultRef.current?.focus();
    }
  }, [result]);

  function check(input: CheckInput = { text, senderEmail: sender, companyDomain: company }) {
    if (!input.text.trim()) {
      setError("Paste the message, job post or email first.");
      setChecked(null);
      return;
    }
    setError(null);
    focusResult.current = true;
    setChecked({ ...input });
  }

  function load(ex: Required<CheckInput>) {
    setText(ex.text);
    setSender(ex.senderEmail);
    setCompany(ex.companyDomain);
    check(ex);
  }

  useHandoff("scam-checker", (h) => {
    if (!h.text) return;
    setText(h.text);
    check({ text: h.text, senderEmail: "", companyDomain: "" });
  });

  function clear() {
    setText("");
    setSender("");
    setCompany("");
    setChecked(null);
    setError(null);
  }

  return (
    <>
      <form
        className={`tool-panel tool-panel--surface ${styles.form}`}
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <div className="field">
          <label htmlFor={`${ids}-text`}>Message, job post or email</label>
          <textarea
            id={`${ids}-text`}
            className={`textarea ${styles.message}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the full text, including any links and contact details."
            aria-describedby={error ? `${ids}-err` : undefined}
            aria-invalid={error ? true : undefined}
          />
          {error ? <p id={`${ids}-err`} className="t-small" style={{ color: "var(--bad)" }}>{error}</p> : null}
        </div>
        <div className={styles.pair}>
          <div className="field">
            <label htmlFor={`${ids}-sender`}>Sender&rsquo;s email address (optional)</label>
            <input id={`${ids}-sender`} className="input" type="text" inputMode="email" autoComplete="off" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="recruiter@company.com" />
          </div>
          <div className="field">
            <label htmlFor={`${ids}-company`}>Company&rsquo;s real website (optional)</label>
            <input id={`${ids}-company`} className="input" type="text" inputMode="url" autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="company.com" aria-describedby={`${ids}-company-hint`} />
            <p id={`${ids}-company-hint`} className={styles.hint}>Find it yourself with a search, not from the message. It lets the check spot lookalike addresses.</p>
          </div>
        </div>
        <div className="btn-row">
          <button type="submit" className="btn btn--primary">Check message</button>
          <button type="button" className="btn btn--secondary" onClick={() => load(SCAM_EXAMPLE)}>Try a scam example</button>
          <button type="button" className="btn btn--secondary" onClick={() => load(GENUINE_EXAMPLE)}>Try a genuine example</button>
          {text || sender || company ? <button type="button" className="btn btn--secondary" onClick={clear}>Clear</button> : null}
        </div>
        <p className={styles.hint}>Nothing you paste is saved or sent anywhere. The check runs on this page only.</p>
      </form>

      <p className="sr-only" aria-live="polite">
        {result ? `${LEVEL[result.level].name}. ${result.signals.length} ${result.signals.length === 1 ? "sign" : "signs"} found.` : ""}
      </p>
      <div>
        {result ? (
          <div className={`tool-panel ${styles.result}`}>
            <div className={styles.levelRow}>
              <h2 ref={resultRef} tabIndex={-1} className={styles.level}>{LEVEL[result.level].name}</h2>
              <span className={LEVEL[result.level].tag}>
                {result.signals.length} {result.signals.length === 1 ? "sign" : "signs"} found
              </span>
            </div>
            <div aria-hidden="true">
              <div className={styles.levelBar}>
                {(["low", "medium", "high"] as const).map((l, i) => (
                  <span key={l} className={`${styles.levelSeg} ${i <= ["low", "medium", "high"].indexOf(result.level) ? LEVEL[result.level].seg : ""}`} />
                ))}
              </div>
              <div className={styles.levelScale}><span>Low</span><span>Medium</span><span>High</span></div>
            </div>
            <p>{LEVEL[result.level].line}</p>
            {stale ? <p className={styles.stale}>You have changed the text since this check. Check it again to update the result.</p> : null}
            {result.wordCount < 15 ? <p className="muted">This is a short text. Paste the full message for a more useful check.</p> : null}

            {result.signals.length ? (
              <div>
                <h3 className="t-card" style={{ marginBottom: "var(--s-3)" }}>Signs found</h3>
                <ul className={styles.signals}>
                  {result.signals.map((s) => (
                    <li key={s.id} className={styles.signal}>
                      <div className={styles.signalHead}>
                        <span className={styles.signalTitle}>{s.title}</span>
                        <span className={STRENGTH_TAG[s.strength]}>{STRENGTH_NAME[s.strength]}</span>
                      </div>
                      <p>{s.why}</p>
                      {s.evidence.length ? (
                        <div className={styles.evidence}>
                          {s.evidence.map((ev) => (
                            <p key={ev} className={styles.quote}><span className="sr-only">Found: </span>{ev}</p>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div>
              <h3 className="t-card" style={{ marginBottom: "var(--s-3)" }}>What to do next</h3>
              <ol className={styles.steps}>
                {result.nextSteps.map((s) => <li key={s}>{s}</li>)}
              </ol>
            </div>

            <p className="t-small muted">
              This is an automatic check for common warning signs, not a guarantee. Scams change, and a real job can look
              unusual. When in doubt, verify with the company directly.
            </p>
          </div>
        ) : null}
      </div>

      <div className="tool-panel">
        <h2 className="t-card" style={{ marginBottom: "var(--s-2)" }}>Where to report a job scam</h2>
        <p className="muted" style={{ marginBottom: "var(--s-4)" }}>Reporting helps others even if you did not lose anything. If you lost money, contact your bank first.</p>
        <div className={styles.report}>
          {REPORTING.map((r) => (
            <div key={r.region} className={styles.region}>
              <p className={styles.regionName}>{r.region}</p>
              <ul>
                {r.where.map((w) => (
                  <li key={w.name}>
                    {w.url ? (
                      <a className={styles.ext} href={w.url} target="_blank" rel="noopener noreferrer">{w.name}</a>
                    ) : (
                      w.name
                    )}
                    {w.note ? <span className="muted">: {w.note}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
