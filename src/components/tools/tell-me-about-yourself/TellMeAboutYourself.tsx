"use client";

import { useId, useState } from "react";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import {
  EMPTY,
  EXAMPLE,
  PROFILES,
  TARGETS,
  WPM,
  answerToText,
  buildAnswer,
  estimate,
  findWeakPhrases,
  lengthStatus,
  structureCheck,
  targetWords,
  usesField,
  type FieldKey,
  type Highlight,
  type PitchInput,
  type Profile,
  type Target,
} from "@/lib/tools/tell-me-about-yourself/pitch";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { Practice } from "./Practice";
import s from "./tell-me-about-yourself.module.css";

interface Saved {
  input: PitchInput;
  /** the user's own edit of the answer; null = use the generated text */
  edited: string | null;
}

const INITIAL: Saved = { input: EMPTY, edited: null };

/** Field labels and placeholders that change with the profile. */
const COPY: Record<Profile, { who: string; whoPh: string; focus: string; focusPh: string; h1Ph: string; r1Ph: string; h2Ph: string; r2Ph: string; whyRolePh: string }> = {
  student: {
    who: "Who you are now",
    whoPh: "a final-year B.Com student at a college in Chennai",
    focus: "What you spend your time on",
    focusPh: "analysing data in Excel and SQL for class projects",
    h1Ph: "led a survey of 200 local shops for my final-year project",
    r1Ph: "two shops changed their opening hours based on it",
    h2Ph: "did a summer internship in the finance team of a textile firm",
    r2Ph: "cutting the monthly reconciliation from three days to one",
    whyRolePh: "I want to use data to help a business make better decisions",
  },
  switcher: {
    who: "Who you are now, and the move you are making",
    whoPh: "a customer support lead moving into UX design, after four years at a telecom company",
    focus: "How you are preparing for the move",
    focusPh: "learning Figma and redesigning our help pages as practice",
    h1Ph: "redesigned the returns form in our help centre",
    r1Ph: "support tickets about returns fell by a third",
    h2Ph: "ran five interviews with customers who had cancelled",
    r2Ph: "which showed the billing page confused most of them",
    whyRolePh: "I want to fix problems before they reach a support queue",
  },
  experienced: {
    who: "Who you are now",
    whoPh: "a backend engineer with four years in payments",
    focus: "What most of your work is",
    focusPh: "building and running payment APIs in Go",
    h1Ph: "led the move to a new card processor",
    r1Ph: "which cut failed payments by 30%",
    h2Ph: "set up on-call runbooks for the team",
    r2Ph: "night-time pages dropped from weekly to monthly",
    whyRolePh: "I want to own a larger part of the system, from design to production",
  },
};

export function TellMeAboutYourself() {
  const [raw, setSaved, loaded] = useLocalStorage<Saved>("tell-me-about-yourself:v1", INITIAL);
  const saved: Saved = { ...INITIAL, ...raw };
  const input: PitchInput = { ...EMPTY, ...saved.input, highlights: saved.input?.highlights ?? EMPTY.highlights };
  const [practising, setPractising] = useState(false);
  const ids = useId();

  const generated = buildAnswer(input);
  const answer = saved.edited ?? generated;
  const est = estimate(answer);
  const status = lengthStatus(est, input.target);
  const weak = findWeakPhrases(answer);
  const checks = structureCheck(input);
  const copy = COPY[input.profile];
  const goal = targetWords(input.target);

  const setInput = (patch: Partial<PitchInput>) =>
    setSaved((prev) => {
      const base = { ...INITIAL, ...prev };
      return { ...base, input: { ...EMPTY, ...base.input, ...patch } };
    });
  const setHighlight = (i: 0 | 1, patch: Partial<Highlight>) => {
    const hs: [Highlight, Highlight] = [{ ...input.highlights[0] }, { ...input.highlights[1] }];
    hs[i] = { ...hs[i], ...patch };
    setInput({ highlights: hs });
  };
  const setEdited = (edited: string | null) => setSaved((prev) => ({ ...INITIAL, ...prev, edited }));

  const used = (f: FieldKey) => usesField(input, f);
  const notUsed = (f: FieldKey) =>
    used(f) ? null : (
      <span className={s.unused}> · not used in the {input.target}-second version</span>
    );

  const field = (key: keyof PitchInput, label: React.ReactNode, ph: string, opts: { area?: boolean; hint?: string; use?: FieldKey } = {}) => {
    const id = `${ids}-${key}`;
    const value = String(input[key] ?? "");
    const dim = opts.use && !used(opts.use);
    return (
      <div className={`field ${dim ? s.dim : ""}`}>
        <label htmlFor={id}>
          {label}
          {opts.use ? notUsed(opts.use) : null}
        </label>
        {opts.area ? (
          <textarea id={id} className={`textarea ${w.textareaSm}`} value={value} placeholder={ph} onChange={(e) => setInput({ [key]: e.target.value } as Partial<PitchInput>)} aria-describedby={opts.hint ? `${id}-hint` : undefined} />
        ) : (
          <input id={id} className="input" value={value} placeholder={ph} onChange={(e) => setInput({ [key]: e.target.value } as Partial<PitchInput>)} aria-describedby={opts.hint ? `${id}-hint` : undefined} />
        )}
        {opts.hint ? (
          <p id={`${id}-hint`} className={w.hint}>
            {opts.hint}
          </p>
        ) : null}
      </div>
    );
  };

  const highlightFields = (i: 0 | 1) => {
    const h = input.highlights[i];
    const use: FieldKey = i === 0 ? "h1" : "h2";
    const dim = !used(use);
    return (
      <fieldset className={`${w.fieldset} ${s.highlight} ${dim ? s.dim : ""}`}>
        <legend>
          {i === 0 ? "Highlight 1" : "Highlight 2 (optional)"}
          {notUsed(use)}
        </legend>
        <div className="field">
          <label htmlFor={`${ids}-h${i}-a`}>What you did</label>
          <input id={`${ids}-h${i}-a`} className="input" value={h.action} placeholder={i === 0 ? copy.h1Ph : copy.h2Ph} onChange={(e) => setHighlight(i, { action: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor={`${ids}-h${i}-r`}>What happened as a result</label>
          <input id={`${ids}-h${i}-r`} className="input" value={h.result} placeholder={i === 0 ? copy.r1Ph : copy.r2Ph} onChange={(e) => setHighlight(i, { result: e.target.value })} />
        </div>
      </fieldset>
    );
  };

  const filled = JSON.stringify(input) !== JSON.stringify({ ...EMPTY, profile: input.profile, target: input.target });
  const statusTag = status.level === "ok" ? "tag tag--ok" : status.level === "long" ? "tag tag--warn" : "tag";
  const statusName = status.level === "ok" ? "On target" : status.level === "long" ? "Too long" : status.level === "short" ? "Short" : "Empty";

  if (practising && answer.trim()) {
    return <Practice text={answer} target={input.target} onBack={() => setPractising(false)} />;
  }

  return (
    <div className={`${w.layout} ${w.layoutNarrowLeft}`}>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Your notes" className={w.stackLg}>
        <fieldset className={`tool-panel tool-panel--surface ${w.fieldset}`}>
          <legend className="t-card">Your situation</legend>
          <div className={s.options}>
            {PROFILES.map((p) => (
              <label key={p.id} className={s.option}>
                <input type="radio" name={`${ids}-profile`} value={p.id} checked={input.profile === p.id} onChange={() => setInput({ profile: p.id })} />
                <span>
                  <span className={s.optionName}>{p.name}</span>
                  <span className={w.hint}>{p.line}</span>
                </span>
              </label>
            ))}
          </div>
          <div className={w.stackSm} style={{ marginTop: "var(--s-3)" }}>
            <span className="t-label" id={`${ids}-len`}>
              Target length
            </span>
            <div className={w.chips} role="group" aria-labelledby={`${ids}-len`}>
              {TARGETS.map((t: Target) => (
                <button key={t} type="button" className="chip" aria-pressed={input.target === t} onClick={() => setInput({ target: t })}>
                  {t} seconds
                </button>
              ))}
            </div>
            <p className={w.hint}>
              About {goal} words at {WPM} words per minute, a calm interview pace. Most interviewers expect 60 to 90 seconds.
            </p>
          </div>
        </fieldset>

        <div className="tool-panel">
          <div className={w.stack}>
            <div className={w.head}>
              <h2 className="t-card">Now</h2>
              <div className="btn-row">
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setSaved({ input: { ...EXAMPLE, target: input.target }, edited: null })}>
                  Try an example
                </button>
                {filled ? (
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => setSaved({ input: { ...EMPTY, profile: input.profile, target: input.target }, edited: null })}>
                    Clear
                  </button>
                ) : null}
              </div>
            </div>
            {field("who", copy.who, copy.whoPh, { hint: "A short phrase, or a full sentence starting with I." })}
            {input.profile === "switcher" ? field("bridge", "What carries over from that work", "to find the real problem behind a complaint and explain fixes simply", { use: "bridge" }) : null}
            {field("focus", copy.focus, copy.focusPh, { use: "focus" })}
          </div>
        </div>

        <div className="tool-panel">
          <div className={w.stack}>
            <h2 className="t-card">Before</h2>
            {input.profile === "experienced" ? field("previous", "An earlier role worth one line (optional)", "spent two years at a logistics start-up building its first data pipeline", { use: "previous" }) : null}
            {highlightFields(0)}
            {highlightFields(1)}
            <p className={w.hint}>Pick results you can explain in a follow-up question: a number, a user count, a grade, a deadline met.</p>
          </div>
        </div>

        <div className="tool-panel">
          <div className={w.stack}>
            <h2 className="t-card">Next</h2>
            <div className={w.row2}>
              {field("role", "Role you are applying for", "Junior Data Analyst")}
              {field("company", "Company", "Company name")}
            </div>
            {field("whyRole", "Why this role", copy.whyRolePh, { area: true })}
            {field("whyCompany", "Why this company", "you build tools for small shops, and I have seen how much they need simple software", { area: true, use: "whyCompany" })}
            {field("next", "What you would like to work on first", "learn your codebase by fixing small bugs, then take on a feature end to end", { use: "next" })}
          </div>
        </div>
      </form>

      <section className={`${w.stackLg} ${w.sticky}`} aria-labelledby={`${ids}-out`}>
        <div className={w.head}>
          <h2 id={`${ids}-out`} className="t-h3">
            Your answer
          </h2>
          <button type="button" className="btn btn--primary" disabled={!answer.trim()} onClick={() => setPractising(true)}>
            Practise out loud
          </button>
        </div>

        <div className="tool-panel">
          <div className={w.stack}>
            <div className={w.counter} aria-live="polite">
              <span className={statusTag}>{statusName}</span>
              <span className="num">
                {est.words} words · about {est.seconds} s at {WPM} wpm · target {input.target} s ({goal} words)
              </span>
            </div>
            {status.level !== "empty" ? <p className={status.level === "long" ? s.warn : "muted"}>{status.message}</p> : null}

            <div className="field">
              <label htmlFor={`${ids}-answer`}>
                Answer <span className="muted">(edit it freely)</span>
              </label>
              <textarea
                id={`${ids}-answer`}
                className={`textarea ${s.answer}`}
                value={loaded ? answer : ""}
                placeholder="Fill in the notes on the left, or try the example. Your answer appears here."
                onChange={(e) => setEdited(e.target.value)}
              />
            </div>
            {saved.edited !== null ? (
              <div className={s.editedNote}>
                <p className={w.hint}>You edited the answer, so changes to your notes do not show here.</p>
                <button type="button" className={w.textBtn} onClick={() => setEdited(null)}>
                  Rebuild from my notes
                </button>
              </div>
            ) : null}
            <div className="btn-row">
              <CopyButton text={answer} label="Copy answer" disabled={!answer.trim()} />
              <button type="button" className="btn btn--secondary" disabled={!answer.trim()} onClick={() => downloadFile("tell-me-about-yourself.txt", answerToText(answer, input.target), "text/plain;charset=utf-8")}>
                Download TXT
              </button>
            </div>
          </div>
        </div>

        <div className="tool-panel" aria-live="polite">
          <div className={w.stack}>
            <h3 className="t-card">Phrases to replace</h3>
            {weak.length === 0 ? (
              <p className="muted">{answer.trim() ? "None found. Each claim is backed by something you did." : "Weak phrases like “hardworking” or “team player” show up here."}</p>
            ) : (
              <ul className={w.issues}>
                {weak.map((f) => (
                  <li key={f.id} className={w.issueWarn}>
                    <strong>&ldquo;{f.phrase}&rdquo;</strong>
                    <span className="muted">{f.why}</span>
                    <span>Try: {f.better}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="tool-panel tool-panel--surface">
          <div className={w.stack}>
            <h3 className="t-card">Structure</h3>
            <ul className={s.checks}>
              {checks.map((c) => (
                <li key={c.id} className={c.ok ? s.checkOk : s.checkTodo}>
                  <span className="sr-only">{c.ok ? "Done: " : "To do: "}</span>
                  {c.label}
                </li>
              ))}
            </ul>
            <p className={w.hint}>Now, before, next: who you are today, one or two things you did and what came of them, and why this job. Say it in your own words rather than reciting it.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
