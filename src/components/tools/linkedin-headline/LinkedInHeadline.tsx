"use client";

import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import { countChars } from "@/lib/text/count";
import {
  ABOUT_LIMIT,
  type AboutTone,
  EMPTY_PROFILE,
  EXAMPLE_PROFILE,
  HEADLINE_LIMIT,
  PROFILE_CHECKLIST,
  type ProfileInput,
  STATUSES,
  type Status,
  WORK_TYPES,
  type WorkType,
  about,
  headlines,
} from "@/lib/tools/linkedin-headline/generate";
import { useLocalStorage } from "@/lib/useLocalStorage";
import s from "./linkedin.module.css";

interface State {
  input: ProfileInput;
  tone: AboutTone;
  done: string[];
}

const INITIAL: State = { input: EMPTY_PROFILE, tone: "professional", done: [] };

export function LinkedInHeadline() {
  const [state, setState, loaded] = useLocalStorage<State>("linkedin-headline:v1", INITIAL);
  const input = { ...EMPTY_PROFILE, ...state.input };
  const done = state.done ?? [];
  const set = <K extends keyof ProfileInput>(k: K, v: ProfileInput[K]) =>
    setState((p) => ({ ...p, input: { ...EMPTY_PROFILE, ...p.input, [k]: v } }));
  const list = headlines(input);
  const aboutText = about(input, state.tone);
  const aboutChars = countChars(aboutText);
  const isEmpty = !input.role && !input.field && !input.skills && !input.project;

  const text = (k: "firstName" | "role" | "field" | "school" | "gradYear" | "skills" | "project" | "location" | "email", label: string, o: { hint?: string; placeholder?: string; optional?: boolean; auto?: string } = {}) => (
    <div className="field">
      <label htmlFor={`li-${k}`}>
        {label}
        {o.optional && <span className="muted"> (optional)</span>}
      </label>
      <input
        id={`li-${k}`}
        className="input"
        value={input[k]}
        placeholder={o.placeholder}
        autoComplete={o.auto ?? "off"}
        aria-describedby={o.hint ? `li-${k}-hint` : undefined}
        onChange={(e) => set(k, e.target.value)}
      />
      {o.hint && (
        <p id={`li-${k}-hint`} className={w.hint}>
          {o.hint}
        </p>
      )}
    </div>
  );

  return (
    <div className={w.stackLg}>
      <div className={`${w.layout} ${w.layoutNarrowLeft}`}>
        <form className="tool-panel" onSubmit={(e) => e.preventDefault()} aria-labelledby="li-form-h">
          <div className={w.stack}>
            <div className={w.head}>
              <h2 id="li-form-h" className="t-card">
                About you
              </h2>
              {isEmpty ? (
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setState((p) => ({ ...p, input: EXAMPLE_PROFILE }))}>
                  Try an example
                </button>
              ) : (
                <button type="button" className={w.textBtn} onClick={() => setState((p) => ({ ...p, input: EMPTY_PROFILE }))}>
                  Clear the form
                </button>
              )}
            </div>
            {text("role", "Target role", { placeholder: "e.g. Data Analyst", hint: "Use the job title from the posts you want. People search by it." })}
            <div className="field">
              <label htmlFor="li-status">Where you are now</label>
              <select id="li-status" className="select" value={input.status} onChange={(e) => set("status", e.target.value as Status)}>
                {STATUSES.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </div>
            <div className={w.row2}>
              {text("field", "Field or degree", { placeholder: "e.g. Economics" })}
              {text("school", "School or university", { optional: true, placeholder: "e.g. University of Leeds" })}
            </div>
            <div className={w.row2}>
              {text("gradYear", "Graduation year", { optional: true, placeholder: "e.g. 2027" })}
              {text("firstName", "First name", { optional: true, auto: "given-name", hint: "Used in the friendly About draft." })}
            </div>
            {text("skills", "Top skills", { placeholder: "e.g. SQL, Power BI, Python, Excel", hint: "Three to five, separated by commas. The first ones matter most." })}
            {text("project", "A project or achievement", { placeholder: "e.g. Built a dashboard used by 400 society members", hint: "Start with a verb. A number helps." })}
            <div className={w.row2}>
              {text("location", "Location", { optional: true, placeholder: "e.g. London" })}
              <div className="field">
                <label htmlFor="li-work">Open to</label>
                <select id="li-work" className="select" value={input.workType} onChange={(e) => set("workType", e.target.value as WorkType)}>
                  {WORK_TYPES.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label className={w.check}>
              <input type="checkbox" checked={input.remote} onChange={(e) => set("remote", e.target.checked)} />
              Open to remote work
            </label>
            {text("email", "Email for the About section", { optional: true, auto: "email", placeholder: "name@email.com" })}
          </div>
        </form>

        <div className={w.stackLg}>
          <section className={w.stack} aria-labelledby="li-h-h">
            <div className={w.stackSm}>
              <h2 id="li-h-h" className="t-h3">
                Headline options
              </h2>
              <p className="muted">Six common patterns. Pick one and adjust the words; LinkedIn allows {HEADLINE_LIMIT} characters.</p>
            </div>
            <ol className={s.options}>
              {list.map((h, i) => {
                const over = h.chars > HEADLINE_LIMIT;
                return (
                  <li key={h.pattern} className={`tool-panel ${s.option}`}>
                    <div className={w.head}>
                      <h3 className="t-label">
                        {i + 1}. {h.pattern}
                      </h3>
                      <span className={`num ${over ? "tag tag--bad" : "tag"}`}>
                        {h.chars} / {HEADLINE_LIMIT}
                      </span>
                    </div>
                    <p className={s.headline}>{loaded ? h.text : ""}</p>
                    <div className={s.optionFoot}>
                      <p className={w.hint}>{h.why}</p>
                      <CopyButton text={h.text} label="Copy headline" className="btn btn--secondary btn--sm" />
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={w.stack} aria-labelledby="li-about-h">
            <div className={w.head}>
              <h2 id="li-about-h" className="t-h3">
                About section
              </h2>
              <div className={w.chips} role="group" aria-label="Tone">
                {(["professional", "friendly"] as AboutTone[]).map((t) => (
                  <button key={t} type="button" className="chip" aria-pressed={state.tone === t} onClick={() => setState((p) => ({ ...p, tone: t }))}>
                    {t === "professional" ? "Professional" : "Friendly"}
                  </button>
                ))}
              </div>
            </div>
            <pre className={w.output} tabIndex={0} aria-label="About section draft">
              {loaded ? aboutText : ""}
            </pre>
            <div className={w.counter} aria-live="polite">
              <span className="num">
                {aboutChars} / {ABOUT_LIMIT.toLocaleString("en")} characters
              </span>
              {/\[[^\]]+\]/.test(aboutText) && <span className="tag tag--warn">Replace the [brackets] with your own words</span>}
            </div>
            <div className="btn-row">
              <CopyButton text={aboutText} label="Copy About section" className="btn btn--primary" />
            </div>
            <p className={w.hint}>The first two lines show before “see more”, so they carry the most weight.</p>
          </section>
        </div>
      </div>

      <section className="tool-panel tool-panel--surface" aria-labelledby="li-check-h">
        <div className={w.stack}>
          <div className={w.head}>
            <h2 id="li-check-h" className="t-card">
              Profile basics
            </h2>
            <span className="t-small num" aria-live="polite">
              {loaded ? done.length : 0} of {PROFILE_CHECKLIST.length} done
            </span>
          </div>
          <ul className={s.checklist}>
            {PROFILE_CHECKLIST.map((c) => (
              <li key={c.id}>
                <label className={w.check}>
                  <input
                    type="checkbox"
                    checked={loaded && done.includes(c.id)}
                    onChange={(e) =>
                      setState((p) => {
                        const cur = p.done ?? [];
                        return { ...p, done: e.target.checked ? [...cur, c.id] : cur.filter((x) => x !== c.id) };
                      })
                    }
                  />
                  <span>
                    <span className={s.checkTitle}>{c.title}</span>
                    <span className="muted"> {c.how}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
