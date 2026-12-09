"use client";

import { useEffect, useRef, useState } from "react";
import { formatDuration, resultToText, type Result } from "@/lib/tools/aptitude-practice/practice";
import { topicName } from "@/lib/tools/aptitude-practice/types";
import { downloadFile } from "@/lib/useLocalStorage";
import s from "./aptitude-practice.module.css";

const accuracyTag = (p: number) => (p >= 70 ? "tag tag--ok" : p >= 40 ? "tag tag--warn" : "tag tag--bad");

export function Results({
  result,
  retry,
  finishedAt,
  onRetry,
  onNew,
  onSettings,
}: {
  result: Result;
  retry: boolean;
  finishedAt: number;
  onRetry: () => void;
  onNew: () => void;
  onSettings: () => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const missed = result.total - result.correct;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const weakest = result.byTopic.filter((t) => t.percent < 70).slice(0, 2);

  return (
    <div className={`tool-panel ${s.results}`}>
      <div className={s.scoreHead}>
        <h2 ref={headingRef} tabIndex={-1} className={s.scoreTitle}>
          {retry ? "Retry results" : "Your score"}
        </h2>
        <p className={s.score}>
          <span className="num">
            {result.correct} of {result.total}
          </span>
          <span className={s.scorePct}>{result.percent}%</span>
        </p>
        <div className={s.stats}>
          <span className="tag tag--ok">{result.correct} correct</span>
          <span className={result.wrong ? "tag tag--bad" : "tag"}>{result.wrong} wrong</span>
          <span className="tag">{result.unanswered} not answered</span>
          <span className="t-small muted num">
            {formatDuration(result.durationMs)} in total · about {formatDuration(result.avgMs)} per question
          </span>
        </div>
        {weakest.length ? (
          <p className="muted">
            Practise next: {weakest.map((t) => t.name).join(" and ")}. Pick {weakest.length === 1 ? "it" : "them"} under Topics for a focused round.
          </p>
        ) : result.total ? (
          <p className="muted">Every topic in this test was at 70% or better. Try a harder difficulty or the timer at 30 seconds per question.</p>
        ) : null}
      </div>

      <div className="btn-row">
        {missed > 0 ? (
          <>
            <button type="button" className="btn btn--primary" onClick={onRetry}>
              Retry {missed} wrong {missed === 1 ? "answer" : "answers"}
            </button>
            <button type="button" className="btn btn--secondary" onClick={onNew}>
              New test
            </button>
          </>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onNew}>
            New test
          </button>
        )}
        <button type="button" className="btn btn--secondary" onClick={onSettings}>
          Change settings
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => downloadFile("aptitude-results.txt", resultToText(result, new Date(finishedAt)), "text/plain;charset=utf-8")}>
          Download results (TXT)
        </button>
      </div>

      <div className={s.block}>
        <h3 className="t-card">By topic</h3>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Topic</th>
                <th scope="col">Correct</th>
                <th scope="col">Accuracy</th>
              </tr>
            </thead>
            <tbody>
              {result.byTopic.map((t) => (
                <tr key={t.id}>
                  <th scope="row">{t.name}</th>
                  <td className="num">
                    {t.correct} of {t.total}
                  </td>
                  <td>
                    <span className={accuracyTag(t.percent)}>{t.percent}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={s.block}>
        <div className={s.reviewHead}>
          <h3 className="t-card">Question by question</h3>
          <button type="button" className={s.textBtn} aria-pressed={showAll} onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show explanations for wrong answers only" : "Show all explanations"}
          </button>
        </div>
        <ol className={s.review}>
          {result.items.map((it, i) => {
            const status = it.correct ? "Correct" : it.choice === null ? "Not answered" : "Wrong";
            const tag = it.correct ? "tag tag--ok" : it.choice === null ? "tag tag--warn" : "tag tag--bad";
            const explain = showAll || !it.correct;
            return (
              <li key={it.q.id} className={s.reviewItem}>
                <div className={s.reviewMeta}>
                  <span className="num">{i + 1}.</span>
                  <span className={tag}>{status}</span>
                  <span className="tag">{topicName(it.q.topic)}</span>
                  <span className="t-small muted num">{formatDuration(it.spentMs)}</span>
                </div>
                <p className={s.reviewQ}>
                  {it.q.text.split("\n").map((line, k) => (
                    <span key={k} className={s.qLine}>
                      {line}
                    </span>
                  ))}
                </p>
                {it.choice !== null && !it.correct ? (
                  <p>
                    <span className="muted">Your answer: </span>
                    {it.q.options[it.choice]}
                  </p>
                ) : null}
                <p>
                  <span className="muted">Correct answer: </span>
                  <strong className={s.strong}>{it.q.options[it.q.answer]}</strong>
                </p>
                {explain ? <p className={s.explain}>{it.q.explanation}</p> : null}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
