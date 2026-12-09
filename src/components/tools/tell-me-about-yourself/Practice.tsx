"use client";

import { useEffect, useRef, useState } from "react";
import { estimate, formatClock, type Target } from "@/lib/tools/tell-me-about-yourself/pitch";
import s from "./tell-me-about-yourself.module.css";

/** A stopwatch for saying the answer out loud. Nothing is recorded; runs are kept until you leave. */
export function Practice({ text, target, onBack }: { text: string; target: Target; onBack: () => void }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [banked, setBanked] = useState(0);
  const [now, setNow] = useState(0);
  const [runs, setRuns] = useState<number[]>([]);
  const [hideText, setHideText] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const running = startedAt !== null;
  const elapsed = banked + (running ? Math.max(0, now - startedAt) : 0);
  const targetMs = target * 1000;
  const over = elapsed > targetMs;
  const fraction = Math.min(1, elapsed / targetMs);
  const words = estimate(text).words;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(t);
  }, [running]);

  function start() {
    const t = Date.now();
    setNow(t);
    setStartedAt(t);
  }
  function pause() {
    if (startedAt === null) return;
    setBanked((b) => b + Math.max(0, Date.now() - startedAt));
    setStartedAt(null);
  }
  function finish() {
    const total = banked + (startedAt !== null ? Math.max(0, Date.now() - startedAt) : 0);
    if (total >= 1000) setRuns((r) => [...r, total]);
    setStartedAt(null);
    setBanked(0);
    setNow(0);
  }

  // Space starts or pauses, Enter finishes the run
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, button, a, [contenteditable='true']")) return;
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        if (running) pause();
        else start();
      } else if (e.key === "Enter" && (running || banked > 0)) {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const verdict = (ms: number) => {
    const diff = Math.round((ms - targetMs) / 1000);
    if (Math.abs(diff) <= Math.max(3, target * 0.1)) return { tag: "tag tag--ok", text: "On target" };
    return diff > 0 ? { tag: "tag tag--warn", text: `${diff} s over` } : { tag: "tag", text: `${-diff} s under` };
  };

  return (
    <div className={`tool-panel ${s.practice}`}>
      <div className={s.practiceHead}>
        <h2 ref={headingRef} tabIndex={-1} className="t-h3">
          Practise out loud
        </h2>
        <button type="button" className="btn btn--secondary btn--sm" onClick={onBack}>
          Back to editing
        </button>
      </div>
      <p className="muted">
        Say the answer as if the interviewer were in front of you. Aim for {target} seconds ({words} words in this version). Nothing is recorded.
      </p>

      <div className={s.timer}>
        <span className={s.clockLabel}>{running ? "Speaking" : banked > 0 ? "Paused" : "Ready"} · target {formatClock(targetMs)}</span>
        <span className={`${s.clock} ${over ? s.clockOver : ""}`} role="timer" aria-live="off">
          {formatClock(elapsed)}
        </span>
        <div className={s.bar} aria-hidden="true">
          <div className={`${s.barFill} ${over ? s.barOver : ""}`} style={{ width: `${fraction * 100}%` }} />
        </div>
        <p className="sr-only" aria-live="polite">
          {over ? "Past your target time." : ""}
        </p>
        {over ? <p className={s.warn}>Past your target. Wrap up with why this role.</p> : null}
      </div>

      <div className="btn-row">
        {running ? (
          <button type="button" className="btn btn--primary" onClick={pause}>
            Pause timer
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={start}>
            {banked > 0 ? "Resume timer" : "Start timer"}
          </button>
        )}
        <button type="button" className="btn btn--secondary" disabled={!running && banked === 0} onClick={finish}>
          Finish this run
        </button>
        <button type="button" className="btn btn--secondary" aria-pressed={hideText} onClick={() => setHideText((v) => !v)}>
          {hideText ? "Show the text" : "Hide the text"}
        </button>
      </div>
      <p className={s.keys}>
        <kbd className={s.kbd}>Space</kbd> start or pause · <kbd className={s.kbd}>Enter</kbd> finish this run
      </p>

      {hideText ? (
        <p className="muted">Text hidden. Try saying it from memory: who you are, what you did, why this role.</p>
      ) : (
        <div className={s.script}>
          {text.split(/\n{2,}/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}

      {runs.length ? (
        <div className={s.runs} aria-live="polite">
          <h3 className="t-card">Your runs</h3>
          <ol>
            {runs.map((ms, i) => {
              const v = verdict(ms);
              return (
                <li key={i}>
                  <span className="num">
                    Run {i + 1}: {formatClock(ms)}
                  </span>
                  <span className={v.tag}>{v.text}</span>
                </li>
              );
            })}
          </ol>
          <p className="t-small muted">Runs are not saved. Keep going until a few runs in a row land on target.</p>
        </div>
      ) : null}
    </div>
  );
}
