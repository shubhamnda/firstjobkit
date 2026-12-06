"use client";

import { useRef, useState } from "react";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import { countWords } from "@/lib/text/count";
import { LIMITS, QUESTIONS, type WordLimit } from "@/lib/tools/answer-bank/questions";
import { findCliches } from "@/lib/tools/cover-letter/checks";
import { todayISO } from "@/lib/tools/tracker/dates";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import s from "./answer-bank.module.css";

interface Draft {
  text: string;
  limit: WordLimit;
}
interface State {
  selected: string;
  drafts: Record<string, Draft>;
}

const INITIAL: State = { selected: QUESTIONS[0].id, drafts: {} };

function exportText(drafts: Record<string, Draft>): string {
  const parts = QUESTIONS.filter((q) => drafts[q.id]?.text.trim()).map((q) => {
    const d = drafts[q.id];
    return `${q.question}\n(${countWords(d.text)} words, limit ${d.limit})\n\n${d.text.trim()}`;
  });
  return `My application answers\n\n${parts.join("\n\n----------------------------------------\n\n")}\n`;
}

export function AnswerBank() {
  const [state, setState, loaded] = useLocalStorage<State>("answer-bank:v1", INITIAL);
  const drafts = state.drafts ?? {};
  const q = QUESTIONS.find((x) => x.id === state.selected) ?? QUESTIONS[0];
  const idx = QUESTIONS.indexOf(q);
  const draft: Draft = drafts[q.id] ?? { text: "", limit: q.defaultLimit };
  const words = countWords(draft.text);
  const over = words > draft.limit;
  const cliches = draft.text.trim() ? findCliches(draft.text) : [];
  const drafted = QUESTIONS.filter((x) => drafts[x.id]?.text.trim()).length;
  const fileRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [msg, setMsg] = useState("");

  const setDraft = (patch: Partial<Draft>) =>
    setState((p) => {
      const cur = p.drafts?.[q.id] ?? { text: "", limit: q.defaultLimit };
      return { ...p, drafts: { ...p.drafts, [q.id]: { ...cur, ...patch } } };
    });
  const select = (id: string) => setState((p) => ({ ...p, selected: id }));

  const importFile = async (f: File) => {
    try {
      const data: unknown = JSON.parse(await f.text());
      const incoming = (data as { drafts?: unknown })?.drafts;
      if (!incoming || typeof incoming !== "object") throw new Error("no answers");
      let n = 0;
      const next: Record<string, Draft> = {};
      for (const qq of QUESTIONS) {
        const d = (incoming as Record<string, unknown>)[qq.id] as Partial<Draft> | undefined;
        if (d && typeof d.text === "string") {
          next[qq.id] = { text: d.text.slice(0, 20000), limit: LIMITS.includes(d.limit as WordLimit) ? (d.limit as WordLimit) : qq.defaultLimit };
          n++;
        }
      }
      setState((p) => ({ ...p, drafts: { ...p.drafts, ...next } }));
      setMsg(`Imported ${n} ${n === 1 ? "answer" : "answers"}.`);
    } catch {
      setMsg("That file is not an answer bank backup.");
    }
  };

  return (
    <div className={s.layout}>
      <nav className={s.nav} aria-label="Questions">
        <div className={`field ${s.mobileOnly}`}>
          <label htmlFor="ab-q">Question</label>
          <select id="ab-q" className="select" value={q.id} onChange={(e) => select(e.target.value)}>
            {QUESTIONS.map((x, i) => (
              <option key={x.id} value={x.id}>
                {i + 1}. {x.question}
                {drafts[x.id]?.text.trim() ? " (drafted)" : ""}
              </option>
            ))}
          </select>
        </div>
        <ol className={`${s.list} ${s.desktopOnly}`}>
          {QUESTIONS.map((x) => {
            const d = drafts[x.id];
            const has = !!d?.text.trim();
            const isOver = has && countWords(d.text) > d.limit;
            return (
              <li key={x.id}>
                <button type="button" className={s.item} aria-current={x.id === q.id ? "true" : undefined} onClick={() => select(x.id)}>
                  <span>{x.question}</span>
                  {loaded && has && <span className={isOver ? "tag tag--warn" : "tag tag--ok"}>{isOver ? "Over limit" : "Drafted"}</span>}
                </button>
              </li>
            );
          })}
        </ol>
        <p className={`t-small muted ${s.desktopOnly}`}>
          {drafted} of {QUESTIONS.length} drafted
        </p>
      </nav>

      <div className={w.stackLg}>
        <section className="tool-panel" aria-labelledby="ab-h">
          <div className={w.stackLg}>
            <div className={w.stackSm}>
              <span className="t-label muted">
                Question {idx + 1} of {QUESTIONS.length}
              </span>
              <h2 id="ab-h" className="t-h3">
                {q.question}
              </h2>
              <p className="muted">Also asked as: {q.alsoAsked.join("; ")}</p>
            </div>

            <div className={s.guide}>
              <div className={w.stackSm}>
                <h3 className="t-label">What a good answer covers</h3>
                <ul className="checks">
                  {q.covers.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className={w.stackSm}>
                <h3 className="t-label">Structure</h3>
                <ol className={w.steps}>
                  {q.structure.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ol>
              </div>
            </div>
            {q.note && <p className={s.note}>{q.note}</p>}

            <fieldset className={w.fieldset}>
              <legend>Word limit on the form</legend>
              <div className={w.chips}>
                {LIMITS.map((l) => (
                  <button key={l} type="button" className="chip" aria-pressed={draft.limit === l} onClick={() => setDraft({ limit: l })}>
                    {l} words
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field">
              <div className={w.head}>
                <label htmlFor="ab-text">Your answer</label>
                {!draft.text.trim() && (
                  <button
                    type="button"
                    className={w.textBtn}
                    onClick={() => {
                      setDraft({ text: q.starter });
                      editorRef.current?.focus();
                    }}
                  >
                    Start from the outline
                  </button>
                )}
              </div>
              <textarea
                ref={editorRef}
                id="ab-text"
                className="textarea"
                rows={draft.limit >= 150 ? 10 : 6}
                value={loaded ? draft.text : ""}
                placeholder={q.starter}
                aria-describedby="ab-count"
                onChange={(e) => setDraft({ text: e.target.value })}
              />
              <div id="ab-count" className={w.counter} aria-live="polite">
                <span className="num">
                  {words} / {draft.limit} words
                </span>
                {draft.text.trim() && (
                  <span className={over ? "tag tag--bad" : words >= draft.limit * 0.6 ? "tag tag--ok" : "tag"}>
                    {over ? `${words - draft.limit} over: cut before you paste` : words >= draft.limit * 0.6 ? "Good length" : "Room to add evidence"}
                  </span>
                )}
                {/\[[^\]]+\]/.test(draft.text) && <span className="tag tag--warn">Replace the [brackets]</span>}
              </div>
            </div>

            {cliches.length > 0 && (
              <ul className={w.issues}>
                {cliches.map((h) => (
                  <li key={h.cliche.id} className={w.issueWarn}>
                    <strong>{h.cliche.label}</strong>
                    <span>{h.cliche.fix}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="btn-row">
              <CopyButton text={draft.text.trim()} label="Copy answer" className="btn btn--primary" disabled={!draft.text.trim()} />
              {idx < QUESTIONS.length - 1 && (
                <button type="button" className="btn btn--secondary" onClick={() => select(QUESTIONS[idx + 1].id)}>
                  Next question
                </button>
              )}
            </div>
            <p className="t-small muted">Saved in this browser as you type.</p>
          </div>
        </section>

        <section className="tool-panel tool-panel--surface" aria-labelledby="ab-export-h">
          <div className={w.stack}>
            <h2 id="ab-export-h" className="t-card">
              All your answers
            </h2>
            <p>
              {drafted} of {QUESTIONS.length} questions drafted. Download them as one text file to keep next to your resume (CV), or a backup to move to another
              browser.
            </p>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn--secondary"
                disabled={!drafted}
                onClick={() => downloadFile(`application-answers-${todayISO()}.txt`, exportText(drafts))}
              >
                Download answers (.txt)
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                disabled={!drafted}
                onClick={() =>
                  downloadFile(
                    `answer-bank-backup-${todayISO()}.json`,
                    JSON.stringify({ format: "firstjobkit-answer-bank", version: 1, drafts }, null, 2),
                    "application/json",
                  )
                }
              >
                Download backup (.json)
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>
                Import backup
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className={s.fileInput}
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void importFile(f);
                  e.target.value = "";
                }}
              />
            </div>
            <p className="t-small" role="status" aria-live="polite">
              {msg}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
