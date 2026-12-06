"use client";

import { useId, useMemo, useState } from "react";
import {
  ASK_QUESTIONS,
  HOLD_UNTIL_LATER,
  REVEALS,
  ROUNDS,
  askById,
  type Reveal,
  type Round,
} from "@/lib/tools/questions-to-ask/data";
import { escapeHtml, printDocument } from "@/lib/tools/questions-to-ask/print";
import { copyText, downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { useFlash } from "@/components/tools/interview-questions/useFlash";
import styles from "./questions-to-ask.module.css";

interface Saved {
  /** ordered ids: built-in question ids or ids of the person's own questions */
  picked: string[];
  custom: { id: string; text: string }[];
}

const roundName = (r: Round) => ROUNDS.find((x) => x.id === r)?.name ?? r;

export function QuestionsToAsk() {
  const [saved, setSaved, loaded] = useLocalStorage<Saved>("questions-to-ask:v1", { picked: [], custom: [] });
  const [round, setRound] = useState<Round | "all">("all");
  const [reveal, setReveal] = useState<Reveal | "all">("all");
  const [own, setOwn] = useState("");
  const [flashMsg, flash] = useFlash();
  const ids = useId();

  const picked = useMemo(() => new Set(saved.picked), [saved.picked]);

  const mine = saved.picked
    .map((id) => {
      const b = askById(id);
      if (b) return { id, text: b.text };
      const c = saved.custom.find((x) => x.id === id);
      return c ? { id, text: c.text } : null;
    })
    .filter((x): x is { id: string; text: string } => !!x);

  const groups = REVEALS.filter((r) => reveal === "all" || r.id === reveal)
    .map((r) => ({
      ...r,
      items: ASK_QUESTIONS.filter((q) => q.reveals === r.id && (round === "all" || q.rounds.includes(round))),
    }))
    .filter((g) => g.items.length);
  const shown = groups.reduce((n, g) => n + g.items.length, 0);

  function toggle(id: string) {
    setSaved((prev) => ({
      ...prev,
      picked: prev.picked.includes(id) ? prev.picked.filter((x) => x !== id) : [...prev.picked, id],
    }));
  }

  function move(id: string, dir: -1 | 1) {
    setSaved((prev) => {
      const list = prev.picked.slice();
      const i = list.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return prev;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...prev, picked: list };
    });
  }

  function remove(id: string) {
    setSaved((prev) => ({
      picked: prev.picked.filter((x) => x !== id),
      custom: prev.custom.filter((x) => x.id !== id),
    }));
  }

  function addOwn(e: React.FormEvent) {
    e.preventDefault();
    const text = own.trim();
    if (!text) return;
    const id = `own-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    setSaved((prev) => ({ picked: [...prev.picked, id], custom: [...prev.custom, { id, text }] }));
    setOwn("");
    flash("Added to your list");
  }

  const listText = () => mine.map((m, i) => `${i + 1}. ${m.text}`).join("\n");

  async function copyList() {
    flash((await copyText(`Questions to ask\n\n${listText()}`)) ? "List copied" : "Copy failed. Select the text and copy it instead.");
  }

  function printList() {
    printDocument(
      "Questions to ask",
      `<h1>Questions to ask</h1><p class="meta">Cross off any the interviewer answers before you ask.</p><ol>${mine
        .map((m) => `<li>${escapeHtml(m.text)}</li>`)
        .join("")}</ol>`,
    );
  }

  return (
    <>
      <div className="grid">
        <div className={`span-8 ${styles.col}`}>
          <div className={`tool-panel tool-panel--surface ${styles.filters}`}>
            <div role="group" aria-labelledby={`${ids}-round`}>
              <p id={`${ids}-round`} className={styles.groupLabel}>Interview round</p>
              <div className={styles.chips}>
                <button type="button" className="chip" aria-pressed={round === "all"} onClick={() => setRound("all")}>All rounds</button>
                {ROUNDS.map((r) => (
                  <button key={r.id} type="button" className="chip" aria-pressed={round === r.id} onClick={() => setRound(r.id)}>{r.name}</button>
                ))}
              </div>
              {round !== "all" ? <p className={styles.roundLine}>{ROUNDS.find((r) => r.id === round)?.line}</p> : null}
            </div>
            <div role="group" aria-labelledby={`${ids}-reveal`}>
              <p id={`${ids}-reveal`} className={styles.groupLabel}>What you want to find out</p>
              <div className={styles.chips}>
                <button type="button" className="chip" aria-pressed={reveal === "all"} onClick={() => setReveal("all")}>Everything</button>
                {REVEALS.map((r) => (
                  <button key={r.id} type="button" className="chip" aria-pressed={reveal === r.id} onClick={() => setReveal(r.id)}>{r.name}</button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.statusRow}>
            <p className="t-small" aria-live="polite">
              <span className="num">{shown}</span> {shown === 1 ? "question" : "questions"} shown
              {loaded ? <> · <span className="num">{mine.length}</span> in your list</> : null}
            </p>
            {mine.length ? <a className={styles.jump} href="#my-list">Go to your list</a> : null}
          </div>

          {groups.length ? (
            groups.map((g) => (
              <div key={g.id} className={styles.group}>
                <h2 className="t-card">{g.name}</h2>
                <ul className={styles.list}>
                  {g.items.map((q) => {
                    const on = picked.has(q.id);
                    return (
                      <li key={q.id} className={styles.item}>
                        <p className={styles.qText} id={`${ids}-${q.id}`}>{q.text}</p>
                        <p className={`${styles.why} muted`}>{q.why}</p>
                        <span className={styles.tags}>
                          {q.rounds.map((r) => <span key={r} className="tag">{roundName(r)}</span>)}
                        </span>
                        <span className={styles.addCell}>
                          <button
                            type="button"
                            className={`chip ${styles.add}`}
                            aria-pressed={on}
                            aria-describedby={`${ids}-${q.id}`}
                            onClick={() => toggle(q.id)}
                          >
                            {on ? "Added" : "Add"}
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          ) : (
            <p className="muted">No questions for this combination. Choose another round or topic.</p>
          )}
        </div>

        <div className="span-4">
          <div id="my-list" className={`tool-panel ${styles.mine} ${styles.sticky}`} tabIndex={-1}>
            <h2 className="t-card">Your list</h2>
            {!loaded ? (
              <p className="muted">Loading…</p>
            ) : mine.length ? (
              <ol className={styles.mineList} aria-live="polite">
                {mine.map((m, i) => (
                  <li key={m.id} className={styles.mineItem}>
                    <span className={styles.mineText}>{m.text}</span>
                    <span className={styles.mineTools}>
                      <button type="button" className={styles.mini} disabled={i === 0} onClick={() => move(m.id, -1)} aria-label={`Move up: ${m.text}`}>Up</button>
                      <button type="button" className={styles.mini} disabled={i === mine.length - 1} onClick={() => move(m.id, 1)} aria-label={`Move down: ${m.text}`}>Down</button>
                      <button type="button" className={styles.mini} onClick={() => remove(m.id)} aria-label={`Remove: ${m.text}`}>Remove</button>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">Add three to five questions per round. Interviewers often answer one or two along the way, so keep a spare.</p>
            )}
            <form className={styles.addOwn} onSubmit={addOwn}>
              <div className="field">
                <label htmlFor={`${ids}-own`}>Add your own question</label>
                <input id={`${ids}-own`} className="input" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Something specific to this company" />
              </div>
              <div className="btn-row">
                <button type="submit" className="btn btn--secondary" disabled={!own.trim()}>Add question</button>
              </div>
            </form>
            {mine.length ? (
              <div className="btn-row">
                <button type="button" className="btn btn--primary" onClick={copyList}>Copy list</button>
                <button type="button" className="btn btn--secondary" onClick={printList}>Print list</button>
                <button type="button" className="btn btn--secondary" onClick={() => { downloadFile("questions-to-ask.txt", `Questions to ask\n\n${listText()}\n`); flash("Downloaded"); }}>Download TXT</button>
              </div>
            ) : null}
            <p className="t-small muted" aria-live="polite">{flashMsg ?? ""}</p>
          </div>
        </div>
      </div>

      <div className={`tool-panel tool-panel--surface ${styles.hold}`}>
        <div>
          <h2 className="t-card">Questions to hold until later</h2>
          <p className="muted">Guidance, not rules. Customs differ between countries, companies and roles, and a recruiter who raises a topic first has opened the door.</p>
        </div>
        <ul className={styles.holdList}>
          {HOLD_UNTIL_LATER.map((h) => (
            <li key={h.topic} className={styles.holdItem}>
              <p className={styles.holdTopic}>{h.topic}</p>
              <p className={`${styles.holdLine} muted`}>For example: {h.example}</p>
              <p className={styles.holdLine}>{h.why}</p>
              <p className={styles.holdLine}><span className={styles.holdLabel}>Instead: </span>{h.instead}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
