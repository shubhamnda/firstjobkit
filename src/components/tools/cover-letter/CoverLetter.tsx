"use client";

import { useToday } from "@/components/tools/tracker/hooks";
import { countWords, slugify } from "@/lib/text/count";
import { printPlainText } from "@/lib/text/printText";
import { adviseInputs, findCliches } from "@/lib/tools/cover-letter/checks";
import {
  EMPTY_INPUT,
  EXAMPLE_INPUT,
  type LetterInput,
  REGIONS,
  type Region,
  TONES,
  type Tone,
  buildLetter,
} from "@/lib/tools/cover-letter/letter";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { CopyButton } from "./CopyButton";
import w from "./writer.module.css";

interface State {
  input: LetterInput;
  tone: Tone;
  region: Region;
  includeDate: boolean;
}

const INITIAL: State = { input: EMPTY_INPUT, tone: "plain", region: "us", includeDate: true };

type Key = keyof LetterInput;

export function CoverLetter() {
  const [state, setState, loaded] = useLocalStorage<State>("cover-letter:v1", INITIAL);
  const today = useToday();
  const input = { ...EMPTY_INPUT, ...state.input };
  const set = (k: Key, v: string) => setState((p) => ({ ...p, input: { ...EMPTY_INPUT, ...p.input, [k]: v } }));

  const letter = buildLetter(input, { tone: state.tone, region: state.region, date: state.includeDate && today ? today : "" });
  const words = countWords(letter);
  const cliches = findCliches(letter);
  const advice = adviseInputs(input);
  const missing = (["role", "company", "you", "reason", "exp1", "result1", "yourName"] as Key[]).filter((k) => !input[k].trim());
  const region = REGIONS.find((r) => r.id === state.region)!;
  const isEmpty = Object.values(input).every((v) => !v.trim());

  const field = (k: Key, label: string, opts: { hint?: string; placeholder?: string; area?: boolean; optional?: boolean; auto?: string } = {}) => {
    const id = `cl-${k}`;
    const hintId = opts.hint ? `${id}-hint` : undefined;
    return (
      <div className="field">
        <label htmlFor={id}>
          {label}
          {opts.optional && <span className="muted"> (optional)</span>}
        </label>
        {opts.area ? (
          <textarea id={id} className={`textarea ${w.textareaSm}`} rows={3} value={input[k]} placeholder={opts.placeholder} aria-describedby={hintId} onChange={(e) => set(k, e.target.value)} />
        ) : (
          <input id={id} className="input" value={input[k]} placeholder={opts.placeholder} aria-describedby={hintId} autoComplete={opts.auto ?? "off"} onChange={(e) => set(k, e.target.value)} />
        )}
        {opts.hint && (
          <p id={hintId} className={w.hint}>
            {opts.hint}
          </p>
        )}
      </div>
    );
  };

  const company = input.company.trim() || "the company";

  return (
    <div className={w.layout}>
      <form className={w.stackLg} onSubmit={(e) => e.preventDefault()} aria-label="Letter details">
        <div className={w.head}>
          <p className="muted">Fill in the boxes; the letter on the right updates as you type.</p>
          <div className="btn-row">
            {isEmpty ? (
              <button type="button" className="btn btn--secondary" onClick={() => setState((p) => ({ ...p, input: EXAMPLE_INPUT }))}>
                Try an example
              </button>
            ) : (
              <button type="button" className="btn btn--secondary" onClick={() => setState((p) => ({ ...p, input: EMPTY_INPUT }))}>
                Clear the form
              </button>
            )}
          </div>
        </div>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">1. The job</legend>
          <div className={w.stack}>
            <div className={w.row2}>
              {field("role", "Role", { placeholder: "e.g. Junior Data Analyst" })}
              {field("company", "Company", { placeholder: "e.g. Kestrel Labs", auto: "organization" })}
            </div>
            <div className={w.row2}>
              {field("source", "Where you found it", { optional: true, placeholder: "e.g. your careers page", hint: "Mention a referral here: “a referral from Priya Nair”." })}
              {field("managerName", "Hiring manager", { optional: true, placeholder: "e.g. Ms Patel", hint: "Find a name on the post or LinkedIn. Leave blank for “Dear Hiring Manager”." })}
            </div>
          </div>
        </fieldset>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">2. Who you are</legend>
          <div className={w.stack}>
            {field("you", "You, in one line", { placeholder: "e.g. a final-year economics student at the University of Leeds", hint: "Finish the sentence: “I am …”. Degree, year, school, or your current job." })}
            <div className={w.row2}>
              {field("yourName", "Your name", { auto: "name" })}
              {field("contact", "Email and phone", { optional: true, placeholder: "name@email.com · phone", auto: "email" })}
            </div>
          </div>
        </fieldset>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">3. Why this company</legend>
          {field("reason", "One specific reason", {
            area: true,
            placeholder: "e.g. your public dashboards on bus reliability, which I used for my dissertation",
            hint: `Finish the sentence: “What draws me to ${company} is …”. Name something only they have: a product you use, a project, a report, a value you have seen in action.`,
          })}
        </fieldset>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">4. Your evidence</legend>
          <div className={w.stack}>
            <p className={w.hint}>Two things you did that match the job, each with what happened because of it. Projects, coursework, societies, part-time jobs and volunteering all count.</p>
            {field("exp1", "First example: what you did", { area: true, placeholder: "e.g. built a Power BI dashboard for our 400-member investment society", hint: "Finish: “I …”, in the past tense." })}
            {field("result1", "The result", { placeholder: "e.g. the committee now plans events from live numbers", hint: "Finish: “As a result, …”. A number helps." })}
            {field("exp2", "Second example: what you did", { area: true, optional: true, placeholder: "e.g. analysed 18 months of sales data in SQL during an internship" })}
            {field("result2", "The result", { optional: true, placeholder: "e.g. the owner cut slow-selling stock by 30%" })}
            {field("skills", "Skills the job asks for that these show", { optional: true, placeholder: "e.g. SQL, dashboards and clear reporting", hint: "Copy two or three words from the job post." })}
          </div>
        </fieldset>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">5. Closing</legend>
          {field("availability", "When you can start", { optional: true, placeholder: "e.g. I can start full-time in July 2027", hint: "A full sentence. Add a notice period or graduation date if the post asks." })}
        </fieldset>
      </form>

      <div className={w.sticky}>
        <div className={w.stackLg}>
          <div className="tool-panel tool-panel--surface">
            <div className={w.stack}>
              <fieldset className={w.fieldset}>
                <legend>Tone</legend>
                <div className={w.chips}>
                  {TONES.map((t) => (
                    <button key={t.id} type="button" className="chip" aria-pressed={state.tone === t.id} onClick={() => setState((p) => ({ ...p, tone: t.id }))}>
                      {t.name}
                    </button>
                  ))}
                </div>
                <p className={w.hint}>{TONES.find((t) => t.id === state.tone)!.line}</p>
              </fieldset>
              <div className={w.row2}>
                <div className="field">
                  <label htmlFor="cl-region">Letter conventions</label>
                  <select id="cl-region" className="select" value={state.region} onChange={(e) => setState((p) => ({ ...p, region: e.target.value as Region }))}>
                    {REGIONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <label className={`${w.check} ${w.checkInline}`}>
                  <input type="checkbox" checked={state.includeDate} onChange={(e) => setState((p) => ({ ...p, includeDate: e.target.checked }))} />
                  Put today’s date at the top
                </label>
              </div>
            </div>
          </div>

          <section aria-labelledby="cl-out-h" className={w.stack}>
            <div className={w.head}>
              <h2 id="cl-out-h" className="t-card">
                Your letter
              </h2>
              <div className={w.counter} aria-live="polite">
                <span className="num">{words} words</span>
                <span className={words <= 250 ? "tag tag--ok" : words <= 300 ? "tag tag--warn" : "tag tag--bad"}>
                  {words <= 250 ? "Under 250" : words <= 300 ? "A little long" : "Too long: cut to 250"}
                </span>
              </div>
            </div>
            <pre className={w.output} aria-label="Letter preview" tabIndex={0}>
              {loaded ? letter : ""}
            </pre>
            {missing.length > 0 && !isEmpty && (
              <p className={w.hint}>Text in [square brackets] is still to fill in.</p>
            )}
            <div className="btn-row">
              <CopyButton text={letter} label="Copy letter" className="btn btn--primary" />
              <button type="button" className="btn btn--secondary" onClick={() => downloadFile(`cover-letter-${slugify(input.company, "draft")}.txt`, letter + "\n")}>
                Download .txt
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => printPlainText(`Cover letter, ${input.company || "draft"}`, letter)}>
                Print letter
              </button>
            </div>
          </section>

          <section className="tool-panel" aria-labelledby="cl-checks-h">
            <div className={w.stack}>
              <h2 id="cl-checks-h" className="t-card">
                Checks
              </h2>
              <ul className={w.issues} aria-live="polite">
                {cliches.length === 0 && advice.length === 0 && <li className={w.issueOk}>No stock phrases found. Fill in the form to check the rest.</li>}
                {cliches.length === 0 && advice.length > 0 && <li className={w.issueOk}>No stock phrases found.</li>}
                {cliches.map((h) => (
                  <li key={h.cliche.id} className={w.issueWarn}>
                    <strong>
                      {h.cliche.label}
                      {h.count > 1 ? ` (${h.count} times)` : ""}
                    </strong>
                    <span>{h.cliche.fix}</span>
                  </li>
                ))}
                {advice.map((a) => (
                  <li key={a.id} className={a.ok ? w.issueOk : w.issueWarn}>
                    {a.text}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="tool-panel" aria-labelledby="cl-region-h">
            <div className={w.stackSm}>
              <h2 id="cl-region-h" className="t-card">
                {region.name}: conventions
              </h2>
              <ul className={w.notes}>
                {region.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
