"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { copyText, downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { bulletsReport, checkBullets, scoreLabel } from "@/lib/tools/bullet-checker/check";
import type { BulletResult, Tense } from "@/lib/tools/bullet-checker/check";
import { SAMPLE_BULLETS } from "@/lib/tools/bullet-checker/sample";
import { VerbPicker } from "./VerbPicker";
import s from "./bullet-checker.module.css";
import { useHandoff } from "@/lib/handoff";

interface Saved {
  text: string;
  tense: Tense;
  checked: boolean;
}

const INITIAL: Saved = { text: "", tense: "past", checked: false };

function useCopied(): [string | null, (key: string, text: string) => void] {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 2000);
    }
  };
  return [copied, (k, t) => void copy(k, t)];
}

function BulletCard({ r, index, copied, onCopy }: { r: BulletResult; index: number; copied: boolean; onCopy: (text: string) => void }) {
  const label = scoreLabel(r.score);
  const issues = r.checks.filter((c) => c.status !== "ok");
  const works = r.checks.filter((c) => c.status === "ok" && c.max > 0).map((c) => c.label.toLowerCase());
  return (
    <li className={`tool-panel ${s.card}`}>
      <div className={s.cardHead}>
        <p className={s.quote}>
          <span className={s.num}>{index + 1}.</span>
          {r.text}
        </p>
        <div className={s.score}>
          <span className={s.scoreNum}>
            {r.score}
            <span className="muted t-small"> / 100</span>
          </span>
          <span className={`tag tag--${label.tone}`}>{label.label}</span>
        </div>
      </div>
      {issues.length > 0 && (
        <ul className={s.fixes} aria-label="Fixes">
          {issues.map((c) => (
            <li key={c.id} className={s.fix}>
              <span>
                <span className={`tag tag--${c.status}`}>{c.status === "bad" ? "Fix" : "Improve"}</span>
              </span>
              <span>
                <span className={s.fixLabel}>{c.label}.</span> {c.message}
              </span>
            </li>
          ))}
        </ul>
      )}
      {works.length > 0 && <p className={s.works}>Works: {works.join(", ")}.</p>}
      {r.template && (
        <div className={s.template}>
          <div className={s.templateHead}>
            <span className="t-label">Rewrite template</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onCopy(r.template ?? "")}>
              {copied ? "Copied" : "Copy template"}
            </button>
          </div>
          <p className={s.templateText}>{r.template}</p>
        </div>
      )}
    </li>
  );
}

export function BulletChecker() {
  const [data, setData, loaded] = useLocalStorage<Saved>("bullet-checker:v1", INITIAL);
  const [error, setError] = useState("");
  const [copied, copy] = useCopied();
  const headRef = useRef<HTMLHeadingElement>(null);
  const text = useDeferredValue(data.text);
  const results = useMemo(() => (data.checked && text.trim() ? checkBullets(text, data.tense) : []), [data.checked, text, data.tense]);

  const update = (patch: Partial<Saved>) => setData((prev) => ({ ...prev, ...patch }));
  useHandoff("bullet-checker", (h) => {
    if (h.text) update({ text: h.text, checked: true });
  });

  const check = () => {
    if (!data.text.trim()) {
      setError("Paste at least one bullet, one per line.");
      return;
    }
    setError("");
    update({ checked: true });
    requestAnimationFrame(() => headRef.current?.focus());
  };

  if (!loaded) return <div className={s.skeleton} aria-hidden="true" />;

  const avg = results.length ? Math.round(results.reduce((a, r) => a + r.score, 0) / results.length) : 0;
  const counts = { ok: 0, warn: 0, bad: 0 };
  for (const r of results) counts[scoreLabel(r.score).tone]++;
  const templates = results.flatMap((r) => (r.template ? [`• ${r.template}`] : [])).join("\n");

  return (
    <div className={s.stack}>
      <div className={s.row}>
        <div className="field">
          <label htmlFor="bc-text">Your bullets, one per line</label>
          <textarea
            id="bc-text"
            className="textarea"
            rows={9}
            value={data.text}
            onChange={(e) => update({ text: e.target.value })}
            placeholder={"• Built a budget tracker in Excel used by 12 student clubs\n• Led a team of 4 to plan a careers fair for 300 students"}
          />
        </div>
        <div className="field">
          <label htmlFor="bc-tense">These bullets describe</label>
          <select id="bc-tense" className="select" value={data.tense} onChange={(e) => update({ tense: e.target.value as Tense })}>
            <option value="past">A past role or project (past tense)</option>
            <option value="present">My current role (present tense)</option>
          </select>
          <p className="muted t-small">Past roles use past tense (&quot;Led&quot;). A current role can use present tense (&quot;Lead&quot;).</p>
        </div>
      </div>

      <div className="btn-row">
        <button type="button" className="btn btn--primary" onClick={check}>
          Check bullets
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => {
            setData({ text: SAMPLE_BULLETS, tense: "past", checked: true });
            setError("");
          }}
        >
          Try an example
        </button>
        {data.text.trim() && (
          <button type="button" className="btn btn--secondary" onClick={() => setData(INITIAL)}>
            Clear
          </button>
        )}
      </div>
      <p className={`${s.status} ${s.statusBad}`} role="alert">
        {error}
      </p>

      {results.length > 0 ? (
        <>
          <div className={`tool-panel ${s.summary}`}>
            <div className={s.summaryText}>
              <h2 className={s.h2} ref={headRef} tabIndex={-1}>
                Your bullets
              </h2>
              <p className="muted" aria-live="polite">
                {results.length} bullet{results.length === 1 ? "" : "s"}, average {avg} / 100: {counts.ok} strong, {counts.warn} need work, {counts.bad} weak.
              </p>
            </div>
            <div className="btn-row">
              {templates && (
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => copy("all", templates)}>
                  {copied === "all" ? "Copied" : "Copy all templates"}
                </button>
              )}
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => downloadFile("bullet-check.txt", bulletsReport(results, data.tense))}>
                Download report
              </button>
            </div>
          </div>
          <ol className={s.list}>
            {results.map((r, i) => (
              <BulletCard key={`${i}-${r.text}`} r={r} index={i} copied={copied === `t${i}`} onCopy={(t) => copy(`t${i}`, t)} />
            ))}
          </ol>
          <p className="muted t-small">
            Templates keep your words and add [placeholders]. Fill them only with numbers you can explain in an interview; a fair estimate
            (&quot;about 200&quot;, &quot;over 30%&quot;) is fine, an invented one is not.
          </p>
        </>
      ) : (
        <div className={`tool-panel tool-panel--surface ${s.empty}`}>
          <h2 className={s.h3}>What each bullet is checked for</h2>
          <ul>
            <li>Starts with a strong action verb, in the right tense.</li>
            <li>Has a number: how many, how much or how often.</li>
            <li>Shows a result, not just a duty.</li>
            <li>8 to 30 words, no weak phrases (&quot;responsible for&quot;, &quot;helped&quot;), no &quot;I&quot;, no buzzwords.</li>
          </ul>
        </div>
      )}

      <VerbPicker tense={data.tense} />
    </div>
  );
}
