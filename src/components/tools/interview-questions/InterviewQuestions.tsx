"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  DIFFICULTY_NAME,
  QUESTIONS,
  TRACKS,
  TYPES,
  questionById,
  questionToText,
  searchText,
  trackName,
  typeName,
  type Difficulty,
  type Question,
  type QuestionType,
  type TrackId,
} from "@/lib/tools/interview-questions/data";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { Guidance } from "./Guidance";
import { useFlash } from "./useFlash";
import styles from "./interview-questions.module.css";

interface Saved {
  practised: string[];
}

const SEARCH_INDEX = new Map(QUESTIONS.map((q) => [q.id, searchText(q)]));

export function InterviewQuestions() {
  const [saved, setSaved, loaded] = useLocalStorage<Saved>("interview-questions:v1", { practised: [] });
  const practised = useMemo(() => new Set(saved.practised), [saved.practised]);

  const [query, setQuery] = useState("");
  const [track, setTrack] = useState<TrackId | "all">("all");
  const [type, setType] = useState<QuestionType | "all">("all");
  const [difficulty, setDifficulty] = useState<Difficulty | 0>(0);
  const [hidePractised, setHidePractised] = useState(false);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [randomId, setRandomId] = useState<string | null>(null);
  const [randomShown, setRandomShown] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [flashMsg, flash] = useFlash();
  const randomHeading = useRef<HTMLHeadingElement>(null);
  const ids = useId();

  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const words = deferredQuery.toLowerCase().split(/\s+/).filter(Boolean);
    return QUESTIONS.filter((q) => {
      if (track !== "all" && q.track !== track) return false;
      if (type !== "all" && q.type !== type) return false;
      if (difficulty && q.difficulty !== difficulty) return false;
      if (hidePractised && practised.has(q.id)) return false;
      if (words.length) {
        const hay = SEARCH_INDEX.get(q.id) ?? "";
        return words.every((w) => hay.includes(w));
      }
      return true;
    });
  }, [deferredQuery, track, type, difficulty, hidePractised, practised]);

  const random = randomId ? questionById(randomId) : undefined;

  useEffect(() => {
    if (randomId) randomHeading.current?.focus();
  }, [randomId]);

  function togglePractised(id: string) {
    setSaved((prev) => {
      const set = new Set(prev.practised);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...prev, practised: [...set] };
    });
  }

  function toggleOpen(id: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function pickRandom() {
    const pool = filtered.length ? filtered : QUESTIONS;
    const fresh = pool.filter((q) => !practised.has(q.id) && q.id !== randomId);
    const from = fresh.length ? fresh : pool.filter((q) => q.id !== randomId);
    const list = from.length ? from : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    setRandomId(pick.id);
    setRandomShown(false);
  }

  function clearFilters() {
    setQuery("");
    setTrack("all");
    setType("all");
    setDifficulty(0);
    setHidePractised(false);
  }

  function downloadList() {
    const header = [
      "Interview questions (FirstJobKit)",
      `${filtered.length} questions${track !== "all" ? ` · ${trackName(track)}` : ""}${type !== "all" ? ` · ${typeName(type)}` : ""}`,
      "",
    ];
    const body = filtered.map((q, i) => `${i + 1}. ${questionToText(q)}`).join("\n\n");
    downloadFile("interview-questions.txt", `${header.join("\n")}\n${body}\n`);
    flash("Downloaded");
  }

  const practisedCount = saved.practised.filter((id) => SEARCH_INDEX.has(id)).length;
  const pct = Math.round((practisedCount / QUESTIONS.length) * 100);

  return (
    <>
      <div className={`tool-panel tool-panel--surface ${styles.filters} ${styles.noPrint}`} role="search" aria-label="Filter questions">
        <div className={styles.filterRow}>
          <div className="field">
            <label htmlFor={`${ids}-q`}>Search questions</label>
            <input
              id={`${ids}-q`}
              className="input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="For example: conflict, deadline, SQL"
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor={`${ids}-track`}>Track</label>
            <select id={`${ids}-track`} className="select" value={track} onChange={(e) => setTrack(e.target.value as TrackId | "all")}>
              <option value="all">All tracks</option>
              <optgroup label="For every role">
                {TRACKS.filter((t) => t.kind === "common").map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </optgroup>
              <optgroup label="Role tracks">
                {TRACKS.filter((t) => t.kind === "role").map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-diff`}>Difficulty</label>
            <select id={`${ids}-diff`} className="select" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value) as Difficulty | 0)}>
              <option value={0}>Any</option>
              <option value={1}>Easy</option>
              <option value={2}>Medium</option>
              <option value={3}>Hard</option>
            </select>
          </div>
        </div>
        <div role="group" aria-labelledby={`${ids}-type`}>
          <p id={`${ids}-type`} className={styles.groupLabel}>Question type</p>
          <div className={styles.chips}>
            <button type="button" className="chip" aria-pressed={type === "all"} onClick={() => setType("all")}>All types</button>
            {TYPES.map((t) => (
              <button key={t.id} type="button" className="chip" aria-pressed={type === t.id} onClick={() => setType(t.id)}>
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <label className={styles.check}>
          <input type="checkbox" checked={hidePractised} onChange={(e) => setHidePractised(e.target.checked)} />
          Hide questions I have practised
        </label>
      </div>

      <div className={`${styles.statusRow} ${styles.noPrint}`}>
        <div className={styles.progress}>
          <p className="t-small" aria-live="polite">
            <span className="num">{filtered.length}</span> {filtered.length === 1 ? "question" : "questions"} shown
            {loaded ? (
              <>
                {" · "}
                <span className="num">{practisedCount}</span> of <span className="num">{QUESTIONS.length}</span> practised
              </>
            ) : null}
          </p>
          <div className={styles.bar} aria-hidden="true">
            <div className={styles.barFill} style={{ width: `${loaded ? pct : 0}%` }} />
          </div>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn--primary" onClick={pickRandom}>Show a random question</button>
          <button type="button" className="btn btn--secondary" onClick={downloadList} disabled={!filtered.length}>Download list</button>
          {practisedCount > 0 ? (
            confirmReset ? (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setSaved({ practised: [] });
                  setConfirmReset(false);
                  flash("Practised marks cleared");
                }}
                onBlur={() => setConfirmReset(false)}
              >
                Confirm: clear practised marks
              </button>
            ) : (
              <button type="button" className="btn btn--secondary" onClick={() => setConfirmReset(true)}>Clear practised marks</button>
            )
          ) : null}
        </div>
      </div>
      <p className="t-small muted" aria-live="polite">{flashMsg ?? ""}</p>

      {random ? (
        <div className={`tool-panel ${styles.random}`} aria-labelledby={`${ids}-rand`}>
          <p className="t-label muted">Random question</p>
          <h2 id={`${ids}-rand`} ref={randomHeading} tabIndex={-1} className={styles.randomQ}>{random.text}</h2>
          <QuestionMeta q={random} showTrack />
          <p className="muted">Answer it out loud first, then check what a good answer covers.</p>
          {randomShown ? <Guidance q={random} /> : null}
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={() => setRandomShown((v) => !v)} aria-expanded={randomShown}>
              {randomShown ? "Hide the guidance" : "Show what a good answer covers"}
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => togglePractised(random.id)}>
              {practised.has(random.id) ? "Unmark practised" : "Mark as practised"}
            </button>
            <button type="button" className="btn btn--secondary" onClick={pickRandom}>Show another question</button>
            <button type="button" className="btn btn--secondary" onClick={() => setRandomId(null)}>Hide random question</button>
          </div>
        </div>
      ) : null}

      {filtered.length ? (
        <ul className={styles.list} aria-label="Questions">
          {filtered.map((q) => (
            <QuestionItem
              key={q.id}
              q={q}
              open={open.has(q.id)}
              practised={practised.has(q.id)}
              showTrack={track === "all"}
              onToggle={() => toggleOpen(q.id)}
              onPractised={() => togglePractised(q.id)}
            />
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <p>No questions match these filters.</p>
          <button type="button" className="btn btn--secondary" onClick={clearFilters}>Clear filters</button>
        </div>
      )}
    </>
  );
}

function QuestionMeta({ q, showTrack }: { q: Question; showTrack: boolean }) {
  return (
    <span className={styles.meta}>
      {showTrack ? <span className="tag">{trackName(q.track)}</span> : null}
      <span className="tag">{typeName(q.type)}</span>
      <span className="tag">{DIFFICULTY_NAME[q.difficulty]}</span>
    </span>
  );
}

function QuestionItem({
  q,
  open,
  practised,
  showTrack,
  onToggle,
  onPractised,
}: {
  q: Question;
  open: boolean;
  practised: boolean;
  showTrack: boolean;
  onToggle: () => void;
  onPractised: () => void;
}) {
  const bodyId = `iq-${q.id}-body`;
  const textId = `iq-${q.id}-text`;
  return (
    <li className={styles.item}>
      <div className={styles.head}>
        <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
          <span id={textId} className={styles.qText}>{q.text}</span>
          <svg className={styles.chev} viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <QuestionMeta q={q} showTrack={showTrack} />
        </button>
        <label className={`${styles.check} ${styles.done}`}>
          <input type="checkbox" checked={practised} onChange={onPractised} aria-describedby={textId} />
          Practised
        </label>
      </div>
      <div id={bodyId} className={styles.body} hidden={!open}>
        {open ? <Guidance q={q} /> : null}
      </div>
    </li>
  );
}
