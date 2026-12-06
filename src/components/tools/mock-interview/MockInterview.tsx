"use client";

import { useEffect, useId, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { TRACKS, questionById, trackName, typeName, type Question } from "@/lib/tools/interview-questions/data";
import {
  CRITERIA,
  DEFAULT_SETTINGS,
  IDLE,
  RATING_NAME,
  formatClock,
  isRated,
  needsRedo,
  pickQuestions,
  reducer,
  type AnswerResult,
  type Rating,
  type Settings,
  type TrackChoice,
} from "@/lib/tools/mock-interview/session";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { Guidance } from "@/components/tools/interview-questions/Guidance";
import { useFlash } from "@/components/tools/interview-questions/useFlash";
import styles from "./mock-interview.module.css";

const noopSubscribe = () => () => {};
const canRecordNow = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof window !== "undefined" && "MediaRecorder" in window;

const THINK_OPTIONS = [0, 15, 30, 60];
const ANSWER_OPTIONS = [60, 90, 120, 180];
const COUNT_OPTIONS = [3, 5, 8, 10];

const secondsLabel = (s: number) => (s === 0 ? "None" : s < 60 ? `${s} seconds` : s % 60 ? `${s / 60} minutes` : s === 60 ? "1 minute" : `${s / 60} minutes`);

export function MockInterview() {
  const [saved, setSaved, loaded] = useLocalStorage<Settings>("mock-interview:v1", DEFAULT_SETTINGS);
  const settings: Settings = { ...DEFAULT_SETTINGS, ...saved };
  const [run, dispatch] = useReducer(reducer, IDLE);
  const [recordOn, setRecordOn] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const canRecord = useSyncExternalStore(noopSubscribe, canRecordNow, () => false);

  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const urlsRef = useRef<string[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const ids = useId();

  const stage: "setup" | "run" | "summary" = !run.questions.length ? "setup" : run.done ? "summary" : "run";
  const paused = run.pausedRemaining !== null;
  const timed = stage === "run" && run.phase !== "review";
  const running = timed && !paused;

  function update(patch: Partial<Settings>) {
    setSaved((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...patch }));
  }

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function revokeAll() {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
  }

  // the clock
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => dispatch({ type: "tick", now: Date.now() }), 200);
    return () => window.clearInterval(t);
  }, [running]);

  // record each answer while it is being given; the recording stays in memory in this tab
  useEffect(() => {
    if (stage !== "run" || run.phase !== "answer" || !streamRef.current) return;
    const index = run.index;
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(streamRef.current);
    } catch {
      return;
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      setRecording(false);
      if (!chunks.length) return;
      const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
      urlsRef.current.push(url);
      dispatch({ type: "audio", index, url });
    };
    rec.start();
    recRef.current = rec;
    const started = window.setTimeout(() => setRecording(true), 0);
    return () => {
      window.clearTimeout(started);
      recRef.current = null;
      if (rec.state !== "inactive") rec.stop();
    };
  }, [stage, run.phase, run.index]);

  // pause the recorder with the clock
  useEffect(() => {
    const rec = recRef.current;
    if (!rec) return;
    if (paused && rec.state === "recording") rec.pause();
    else if (!paused && rec.state === "paused") rec.resume();
  }, [paused]);

  // the microphone is only on during a session
  useEffect(() => {
    if (stage !== "run") stopStream();
  }, [stage]);

  // clean up on leaving the page
  useEffect(
    () => () => {
      stopStream();
      revokeAll();
    },
    [],
  );

  // move focus to each new question so screen readers read it
  useEffect(() => {
    if (stage === "run") headingRef.current?.focus();
  }, [stage, run.index]);

  // keyboard: Space = next step, P = pause or resume
  useEffect(() => {
    if (stage !== "run") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, button, a, audio, [contenteditable='true']")) return;
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        if (paused) dispatch({ type: "resume", now: Date.now() });
        else dispatch({ type: "next", now: Date.now() });
      } else if ((e.key === "p" || e.key === "P") && run.phase !== "review") {
        e.preventDefault();
        dispatch({ type: paused ? "resume" : "pause", now: Date.now() });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, paused, run.phase]);

  async function toggleRecord(on: boolean) {
    setRecordError(null);
    if (!on) {
      setRecordOn(false);
      return;
    }
    try {
      // ask now, while the person is choosing it; the stream is closed until the session starts
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      setRecordOn(true);
    } catch {
      setRecordError("Microphone access was not allowed. You can still practise without recording, or allow it in your browser's site settings.");
      setRecordOn(false);
    }
  }

  async function start(fixed?: { questions: Question[]; spare: Question[] }) {
    revokeAll();
    stopStream();
    setShowGuide(false);
    if (recordOn && canRecord) {
      try {
        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        setRecordError("The microphone could not be opened, so this round will not be recorded.");
      }
    }
    const pick = fixed ?? pickQuestions(settings);
    dispatch({ type: "start", questions: pick.questions, spare: pick.spare, thinkSec: settings.thinkSec, answerSec: settings.answerSec, now: Date.now() });
  }

  if (stage === "setup") {
    const isCommon = settings.track === "mixed" || settings.track === "early-career";
    return (
      <div className={`tool-panel tool-panel--surface ${styles.setup}`}>
        <div className={styles.fields}>
          <div className="field">
            <label htmlFor={`${ids}-track`}>Questions from</label>
            <select id={`${ids}-track`} className="select" value={settings.track} onChange={(e) => update({ track: e.target.value as TrackChoice })}>
              <option value="mixed">General and behavioural (any role)</option>
              {TRACKS.filter((t) => t.id !== "general" && t.id !== "behavioural").map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
              <option value="general">General and HR only</option>
              <option value="behavioural">Behavioural only</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-count`}>Number of questions</label>
            <select id={`${ids}-count`} className="select" value={settings.count} onChange={(e) => update({ count: Number(e.target.value) })}>
              {COUNT_OPTIONS.map((n) => <option key={n} value={n}>{n} questions</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-think`}>Thinking time before each answer</label>
            <select id={`${ids}-think`} className="select" value={settings.thinkSec} onChange={(e) => update({ thinkSec: Number(e.target.value) })}>
              {THINK_OPTIONS.map((n) => <option key={n} value={n}>{secondsLabel(n)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-answer`}>Time to answer</label>
            <select id={`${ids}-answer`} className="select" value={settings.answerSec} onChange={(e) => update({ answerSec: Number(e.target.value) })}>
              {ANSWER_OPTIONS.map((n) => <option key={n} value={n}>{secondsLabel(n)}</option>)}
            </select>
          </div>
        </div>

        <div className={styles.checks}>
          {!isCommon ? (
            <label className={styles.check}>
              <input type="checkbox" checked={settings.includeCommon} onChange={(e) => update({ includeCommon: e.target.checked })} />
              <span>Mix in general and behavioural questions, as most real interviews do</span>
            </label>
          ) : null}
          <label className={styles.check}>
            <input type="checkbox" checked={settings.openWithIntro} onChange={(e) => update({ openWithIntro: e.target.checked })} />
            <span>Open with &ldquo;Tell me about yourself&rdquo;</span>
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={recordOn} disabled={!canRecord} onChange={(e) => void toggleRecord(e.target.checked)} />
            <span>
              Record my answers so I can listen back
              <span className={styles.checkNote}>
                {canRecord
                  ? "Audio stays in this browser tab and is never uploaded. It is gone when you leave or reload the page. Your browser will ask for the microphone."
                  : "This browser cannot record audio here. You can still practise with the timer."}
              </span>
            </span>
          </label>
          {recordError ? <p className={styles.error} role="alert">{recordError}</p> : null}
        </div>

        <div className="btn-row">
          <button type="button" className="btn btn--primary" disabled={!loaded} onClick={() => void start()}>Start mock interview</button>
        </div>
        <p className={styles.keys}>
          Shortcuts during the interview: <kbd className={styles.kbd}>Space</kbd> next step, <kbd className={styles.kbd}>P</kbd> pause or resume.
          Answer out loud, as if the interviewer were in the room.
        </p>
      </div>
    );
  }

  if (stage === "summary") {
    return (
      <Summary
        results={run.results}
        onRedo={(qs) => void start({ questions: qs, spare: [] })}
        onNew={() => void start()}
        onSettings={() => {
          revokeAll();
          dispatch({ type: "reset" });
        }}
      />
    );
  }

  // the interview itself
  const q = run.questions[run.index];
  const total = run.questions.length;
  const result = run.results[run.index];
  const phaseTotal = (run.phase === "think" ? run.thinkSec : run.answerSec) * 1000;
  const remaining = paused ? (run.pausedRemaining ?? 0) : run.remainingMs;
  const fraction = phaseTotal ? Math.max(0, Math.min(1, remaining / phaseTotal)) : 0;
  const remainingSec = Math.ceil(remaining / 1000);
  const isLast = run.index + 1 >= total;

  const phaseName = run.phase === "think" ? "Thinking time" : run.phase === "answer" ? "Answer now" : "Review";
  const announce = [
    run.phase === "think" ? `Question ${run.index + 1} of ${total}. Thinking time.` : "",
    run.phase === "answer" ? `Answer now. You have ${secondsLabel(run.answerSec)}.` : "",
    run.phase === "review" ? "Time to rate your answer." : "",
    paused ? "Paused." : "",
    run.phase === "answer" && run.answerSec >= 60 && remainingSec <= 30 && remainingSec > 0 && !paused ? "30 seconds left." : "",
  ].join(" ");

  const primaryLabel = run.phase === "think" ? "Start answering" : run.phase === "answer" ? "Finish answer" : isLast ? "See summary" : "Next question";

  function goNext() {
    if (run.phase === "review") setShowGuide(false);
    dispatch({ type: "next", now: Date.now() });
  }

  return (
    <div className={`tool-panel ${styles.run}`}>
      <p className="sr-only" aria-live="polite">{announce}</p>
      <div className={styles.runHead}>
        <div className={styles.runMeta}>
          <span className="t-small num">Question {run.index + 1} of {total}</span>
          <span className={run.phase === "answer" ? "tag tag--ok" : "tag"}>{phaseName}</span>
          {recording && run.phase === "answer" ? (
            <span className="tag tag--bad"><span className={styles.dot} aria-hidden="true" /> {paused ? "Recording paused" : "Recording"}</span>
          ) : null}
        </div>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => dispatch({ type: "end", now: Date.now() })}>End interview</button>
      </div>

      <div>
        <h2 ref={headingRef} tabIndex={-1} className={styles.question}>{q.text}</h2>
        <div className={styles.tags} style={{ marginTop: "var(--s-3)" }}>
          <span className="tag">{trackName(q.track)}</span>
          <span className="tag">{typeName(q.type)}</span>
        </div>
      </div>

      {run.phase !== "review" ? (
        <div className={styles.timer}>
          <span className={styles.clockLabel}>{run.phase === "think" ? "Thinking time left" : "Answer time left"}{paused ? " (paused)" : ""}</span>
          <span className={styles.clock} role="timer" aria-live="off">{formatClock(remaining)}</span>
          <div className={styles.bar} aria-hidden="true">
            <div className={styles.barFill} style={{ width: `${fraction * 100}%` }} />
          </div>
          <p className="t-small muted">
            {run.phase === "think"
              ? "Plan your answer: one example, what you did, what happened."
              : "Speak out loud. The answer ends when you press the button or time runs out."}
          </p>
        </div>
      ) : (
        <Review
          index={run.index}
          result={result}
          answerSec={run.answerSec}
          q={q}
          showGuide={showGuide}
          onToggleGuide={() => setShowGuide((v) => !v)}
          onRate={(key, value) => dispatch({ type: "rate", index: run.index, key, value })}
        />
      )}

      <div className="btn-row">
        <button type="button" className="btn btn--primary" onClick={goNext}>{primaryLabel}</button>
        {timed ? (
          <button type="button" className="btn btn--secondary" onClick={() => dispatch({ type: paused ? "resume" : "pause", now: Date.now() })}>
            {paused ? "Resume timer" : "Pause timer"}
          </button>
        ) : null}
        {run.phase === "think" && run.spare.length ? (
          <button type="button" className="btn btn--secondary" onClick={() => dispatch({ type: "swap", now: Date.now() })}>Swap question</button>
        ) : null}
      </div>
      <p className={styles.keys}>
        <kbd className={styles.kbd}>Space</kbd> {run.phase === "think" ? "start answering" : run.phase === "answer" ? "finish answer" : isLast ? "see summary" : "next question"}
        {timed ? <> · <kbd className={styles.kbd}>P</kbd> {paused ? "resume" : "pause"}</> : null}
      </p>
    </div>
  );
}

function Review({
  index,
  result,
  answerSec,
  q,
  showGuide,
  onToggleGuide,
  onRate,
}: {
  index: number;
  result: AnswerResult;
  answerSec: number;
  q: Question;
  showGuide: boolean;
  onToggleGuide: () => void;
  onRate: (key: (typeof CRITERIA)[number]["key"], value: Rating) => void;
}) {
  const spoken = Math.round(result.spokenMs / 1000);
  return (
    <div className={styles.rating}>
      <p className="t-small muted num">
        You spoke for {formatClock(result.spokenMs)} of {formatClock(answerSec * 1000)}
        {spoken < 30 ? ". That is short for most questions: aim for at least a minute." : "."}
      </p>
      {result.audioUrl ? (
        <div className="field">
          <span className="field__label">Your recording</span>
          <audio className={styles.audio} controls src={result.audioUrl} aria-label={`Recording of your answer to question ${index + 1}`} />
        </div>
      ) : null}
      <div className={styles.criteria}>
        {CRITERIA.map((c) => (
          <fieldset key={c.key} className={styles.fieldset}>
            <legend className={styles.legend}>{c.name} <span className={styles.legendLine}>· {c.line}</span></legend>
            <div className={styles.opts}>
              {([1, 2, 3] as const).map((v) => (
                <label key={v} className={styles.opt}>
                  <input
                    type="radio"
                    name={`rate-${index}-${c.key}`}
                    checked={result.ratings[c.key] === v}
                    onChange={() => onRate(c.key, v)}
                  />
                  <span>{RATING_NAME[v]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <button type="button" className={styles.toggleLink} aria-expanded={showGuide} onClick={onToggleGuide}>
        {showGuide ? "Hide what a good answer covers" : "Show what a good answer covers"}
      </button>
      {showGuide ? <Guidance q={q} /> : null}
    </div>
  );
}

function Summary({
  results,
  onRedo,
  onNew,
  onSettings,
}: {
  results: AnswerResult[];
  onRedo: (qs: Question[]) => void;
  onNew: () => void;
  onSettings: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [flashMsg, flash] = useFlash();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rows = results
    .map((r) => ({ r, q: questionById(r.questionId) }))
    .filter((x): x is { r: AnswerResult; q: Question } => !!x.q);
  const answered = rows.filter((x) => x.r.answered);
  const redo = rows.filter((x) => needsRedo(x.r));
  const rated = answered.filter((x) => isRated(x.r));
  const avg = (key: (typeof CRITERIA)[number]["key"]) =>
    rated.length ? rated.reduce((n, x) => n + x.r.ratings[key], 0) / rated.length : 0;
  const weakest = rated.length ? CRITERIA.reduce((a, b) => (avg(b.key) < avg(a.key) ? b : a)) : null;
  const totalSpoken = answered.reduce((n, x) => n + x.r.spokenMs, 0);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  function download() {
    const lines = [
      "Mock interview summary (FirstJobKit)",
      `${answered.length} of ${rows.length} answered · ${formatClock(totalSpoken)} spoken in total`,
      "",
      ...rows.flatMap((x, i) => [
        `${i + 1}. ${x.q.text}`,
        x.r.answered
          ? `   Spoke for ${formatClock(x.r.spokenMs)}. ${CRITERIA.map((c) => `${c.name}: ${x.r.ratings[c.key] ? RATING_NAME[x.r.ratings[c.key] as 1 | 2 | 3] : "not rated"}`).join(", ")}`
          : "   Not answered",
        needsRedo(x.r) ? "   Redo this one" : "",
        "",
      ]),
    ].filter((l, i, arr) => !(l === "" && arr[i - 1] === ""));
    downloadFile("mock-interview-summary.txt", lines.join("\n"));
    flash("Downloaded");
  }

  return (
    <div className={`tool-panel ${styles.summary}`}>
      <h2 ref={headingRef} tabIndex={-1} className="t-card">Your summary</h2>
      <div className={styles.stats}>
        <div className={styles.stat}><span className="t-label muted">Answered</span><span className={styles.statValue}>{answered.length} of {rows.length}</span></div>
        <div className={styles.stat}><span className="t-label muted">Time speaking</span><span className={styles.statValue}>{formatClock(totalSpoken)}</span></div>
        <div className={styles.stat}><span className="t-label muted">To redo</span><span className={styles.statValue}>{redo.length}</span></div>
      </div>
      {weakest && avg(weakest.key) < 2.5 ? (
        <p>
          Your lowest-rated area was <strong>{weakest.name.toLowerCase()}</strong> ({weakest.line.toLowerCase()}). Focus on it next round.
        </p>
      ) : rated.length ? (
        <p>You rated your answers well across the board. Try a harder track or a shorter answer time next.</p>
      ) : null}

      <ul className={styles.results}>
        {rows.map((x, i) => (
          <li key={`${x.q.id}-${i}`} className={styles.result}>
            <div className={styles.resultHead}>
              <p className={styles.resultQ}>{i + 1}. {x.q.text}</p>
              {needsRedo(x.r) ? <span className="tag tag--warn">Redo</span> : <span className="tag tag--ok">Good</span>}
            </div>
            {x.r.answered ? (
              <div className={styles.tags}>
                <span className="tag num">{formatClock(x.r.spokenMs)} spoken</span>
                {CRITERIA.map((c) => {
                  const v = x.r.ratings[c.key];
                  return (
                    <span key={c.key} className={v === 1 ? "tag tag--warn" : "tag"}>
                      {c.name}: {v ? RATING_NAME[v as 1 | 2 | 3] : "not rated"}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="t-small muted">Not answered.</p>
            )}
            {x.r.audioUrl ? (
              <audio className={styles.audio} controls src={x.r.audioUrl} aria-label={`Recording of your answer to question ${i + 1}`} />
            ) : null}
            <button type="button" className={styles.toggleLink} aria-expanded={open === `${i}`} onClick={() => setOpen(open === `${i}` ? null : `${i}`)}>
              {open === `${i}` ? "Hide what a good answer covers" : "Show what a good answer covers"}
            </button>
            {open === `${i}` ? <Guidance q={x.q} headingLevel={4} /> : null}
          </li>
        ))}
      </ul>

      <div className="btn-row">
        {redo.length ? (
          <>
            <button type="button" className="btn btn--primary" onClick={() => onRedo(redo.map((x) => x.q))}>
              Redo {redo.length} {redo.length === 1 ? "question" : "questions"}
            </button>
            <button type="button" className="btn btn--secondary" onClick={onNew}>Start a new round</button>
          </>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onNew}>Start a new round</button>
        )}
        <button type="button" className="btn btn--secondary" onClick={onSettings}>Change settings</button>
        <button type="button" className="btn btn--secondary" onClick={download}>Download summary</button>
      </div>
      <p className="t-small muted" aria-live="polite">{flashMsg ?? ""}</p>
      {rows.some((x) => x.r.audioUrl) ? (
        <p className="t-small muted">Recordings exist only in this tab. They are deleted when you start a new round, leave or reload the page.</p>
      ) : null}
    </div>
  );
}
