"use client";

import { useEffect, useId, useRef } from "react";
import { questionById } from "@/lib/tools/aptitude-practice/bank";
import { elapsedMs, formatClock, remainingMs, type Action, type Session } from "@/lib/tools/aptitude-practice/practice";
import { topicName } from "@/lib/tools/aptitude-practice/types";
import { DataTableView } from "./DataTableView";
import s from "./aptitude-practice.module.css";

const DIFF_NAME = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

export function Runner({ session, now, dispatch }: { session: Session; now: number; dispatch: (a: Action) => void }) {
  const ids = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const q = questionById(session.ids[session.index])!;
  const total = session.ids.length;
  const choice = session.answers[session.index];
  const isLast = session.index + 1 >= total;
  const left = remainingMs(session, now);
  const answered = session.answers.filter((a) => a !== null).length;
  const lowTime = left !== null && session.limitMs !== null && left <= Math.min(60_000, session.limitMs * 0.2);

  // move focus to each new question so screen readers read it
  useEffect(() => {
    headingRef.current?.focus();
  }, [session.index]);

  // 1-4 pick an answer, Enter goes on
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("select, textarea, input:not([type='radio']), [contenteditable='true']")) return;
      if (/^[1-4]$/.test(e.key)) {
        e.preventDefault();
        dispatch({ type: "select", choice: Number(e.key) - 1 });
      } else if (e.key === "Enter") {
        if (target?.closest("button, a")) return; // the focused button handles Enter itself
        e.preventDefault();
        dispatch({ type: "next", now: Date.now() });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  const minuteLeft = left !== null && left <= 60_000 && left > 59_000;

  return (
    <div className={`tool-panel ${s.run}`}>
      <p className="sr-only" aria-live="polite">
        {minuteLeft ? "One minute left." : ""}
      </p>
      <div className={s.runHead}>
        <div className={s.runMeta}>
          <span className="num">
            Question {session.index + 1} of {total}
          </span>
          <span className="tag">{topicName(q.topic)}</span>
          <span className="tag">{DIFF_NAME[q.difficulty]}</span>
        </div>
        <div className={s.clockWrap}>
          <span className={s.clockLabel}>{left === null ? "Time used" : "Time left"}</span>
          <span className={`${s.clock} ${lowTime ? s.clockLow : ""}`} role="timer" aria-live="off">
            {formatClock(left ?? elapsedMs(session, now))}
          </span>
        </div>
      </div>
      <div className={s.progress} aria-hidden="true">
        <div className={s.progressFill} style={{ width: `${((session.index + 1) / total) * 100}%` }} />
      </div>

      {q.passage ? (
        <div className={s.passage}>
          <span className="t-label">Read the passage</span>
          <p>{q.passage}</p>
        </div>
      ) : null}
      {q.table ? <DataTableView table={q.table} /> : null}

      <fieldset className={s.fieldset}>
        <legend className={s.legend}>
          <h2 ref={headingRef} tabIndex={-1} className={s.question}>
            {q.text.split("\n").map((line, i) => (
              <span key={i} className={s.qLine}>
                {line}
              </span>
            ))}
          </h2>
        </legend>
        <div className={s.options}>
          {q.options.map((o, i) => (
            <label key={i} className={s.option}>
              <input type="radio" name={`${ids}-q${session.index}`} checked={choice === i} onChange={() => dispatch({ type: "select", choice: i })} />
              <span className={s.key} aria-hidden="true">
                {i + 1}
              </span>
              <span className={s.optionText}>{o}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={s.runActions}>
        <div className="btn-row">
          <button type="button" className="btn btn--primary" onClick={() => dispatch({ type: "next", now: Date.now() })}>
            {isLast ? "Finish and see results" : choice === null ? "Skip question" : "Next question"}
          </button>
          <button type="button" className="btn btn--secondary" disabled={session.index === 0} onClick={() => dispatch({ type: "prev", now: Date.now() })}>
            Previous
          </button>
          {choice !== null ? (
            <button type="button" className="btn btn--secondary" onClick={() => dispatch({ type: "clear" })}>
              Clear answer
            </button>
          ) : null}
        </div>
        {!isLast ? (
          <button type="button" className={s.textBtn} onClick={() => dispatch({ type: "finish", now: Date.now() })}>
            Finish test now ({answered} of {total} answered)
          </button>
        ) : null}
      </div>

      <nav aria-label="Questions" className={s.nav}>
        {session.ids.map((id, i) => (
          <button
            key={id}
            type="button"
            className={`${s.navBtn} ${session.answers[i] !== null ? s.navDone : ""}`}
            aria-current={i === session.index ? "step" : undefined}
            aria-label={`Question ${i + 1}${session.answers[i] !== null ? ", answered" : ""}`}
            onClick={() => dispatch({ type: "goto", index: i, now: Date.now() })}
          >
            {i + 1}
          </button>
        ))}
      </nav>
      <p className={s.keys}>
        <kbd className={s.kbd}>1</kbd>–<kbd className={s.kbd}>4</kbd> pick an answer · <kbd className={s.kbd}>Enter</kbd> {isLast ? "finish" : "next question"}
      </p>
    </div>
  );
}
