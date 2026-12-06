"use client";

import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import { countChars, countWords } from "@/lib/text/count";
import { findCliches } from "@/lib/tools/cover-letter/checks";
import {
  CHANNEL_NAME,
  EXAMPLE_VALUES,
  FIELDS,
  type FieldKey,
  TEMPLATES,
  type Values,
  missingFields,
} from "@/lib/tools/outreach-messages/templates";
import { useLocalStorage } from "@/lib/useLocalStorage";

interface State {
  template: string;
  values: Values;
}

export function OutreachMessages() {
  const [state, setState, loaded] = useLocalStorage<State>("outreach-messages:v1", { template: "referral", values: {} });
  const t = TEMPLATES.find((x) => x.id === state.template) ?? TEMPLATES[0];
  const values = state.values ?? {};
  const { subject, body } = t.render(values);
  const chars = countChars(body);
  const words = countWords(body);
  const missing = missingFields(t, values);
  const cliches = findCliches(body);
  const over = t.charLimit ? chars > t.charLimit : false;
  const anyFilled = t.fields.some((f) => (values[f.key] ?? "").trim());

  const set = (k: FieldKey, v: string) => setState((p) => ({ ...p, values: { ...p.values, [k]: v } }));

  return (
    <div className={w.stackLg}>
      <div className="tool-panel tool-panel--surface">
        <fieldset className={w.fieldset}>
          <legend>Message type</legend>
          <div className={w.chips}>
            {TEMPLATES.map((x) => (
              <button key={x.id} type="button" className="chip" aria-pressed={x.id === t.id} onClick={() => setState((p) => ({ ...p, template: x.id }))}>
                {x.name}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={w.layout}>
        <div className={w.stackLg}>
          <section className="tool-panel" aria-labelledby="om-structure-h">
            <div className={w.stack}>
              <h2 id="om-structure-h" className="t-card">
                How this message works
              </h2>
              <ol className={w.steps}>
                {t.structure.map((p) => (
                  <li key={p.part}>
                    <strong>{p.part}.</strong> {p.how}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <form className="tool-panel" onSubmit={(e) => e.preventDefault()} aria-labelledby="om-fields-h">
            <div className={w.stack}>
              <div className={w.head}>
                <h2 id="om-fields-h" className="t-card">
                  Fill in
                </h2>
                {anyFilled ? (
                  <button type="button" className={w.textBtn} onClick={() => setState((p) => ({ ...p, values: {} }))}>
                    Clear all fields
                  </button>
                ) : (
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => setState((p) => ({ ...p, values: { ...EXAMPLE_VALUES } }))}>
                    Try an example
                  </button>
                )}
              </div>
              <p className={w.hint}>Your name and one-liner carry over when you switch message type.</p>
              {t.fields.map(({ key, optional }) => {
                const f = FIELDS[key];
                const id = `om-${key}`;
                return (
                  <div key={key} className="field">
                    <label htmlFor={id}>
                      {f.label}
                      {optional && <span className="muted"> (optional)</span>}
                    </label>
                    <input
                      id={id}
                      className="input"
                      value={values[key] ?? ""}
                      placeholder={f.placeholder}
                      aria-describedby={f.hint ? `${id}-hint` : undefined}
                      autoComplete={key === "yourName" ? "name" : "off"}
                      onChange={(e) => set(key, e.target.value)}
                    />
                    {f.hint && (
                      <p id={`${id}-hint`} className={w.hint}>
                        {f.hint}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </form>
        </div>

        <div className={w.sticky}>
          <div className={w.stackLg}>
            <section className={w.stack} aria-labelledby="om-out-h">
              <div className={w.head}>
                <h2 id="om-out-h" className="t-card">
                  {t.name}
                </h2>
                <span className="tag">{CHANNEL_NAME[t.channel]}</span>
              </div>

              {subject && t.channel !== "linkedin-note" && (
                <div className={w.stackSm}>
                  <span className="t-label">Subject line (for email)</span>
                  <p className={w.subject}>{subject}</p>
                </div>
              )}

              <pre className={w.output} aria-label="Message preview" tabIndex={0}>
                {loaded ? body : ""}
              </pre>

              <div className={w.counter} aria-live="polite">
                {t.charLimit ? (
                  <>
                    <span className="num">
                      {chars} / {t.charLimit} characters
                    </span>
                    <span className={over ? "tag tag--bad" : chars > t.charLimit * 0.9 ? "tag tag--warn" : "tag tag--ok"}>
                      {over ? `${chars - t.charLimit} over the limit` : `${t.charLimit - chars} left`}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="num">
                      {words} words, {chars} characters
                    </span>
                    <span className={words <= t.wordTarget ? "tag tag--ok" : "tag tag--warn"}>
                      {words <= t.wordTarget ? "Short enough to read on a phone" : `Aim for under ${t.wordTarget} words`}
                    </span>
                  </>
                )}
              </div>

              {missing.length > 0 && (
                <p className={w.hint}>
                  Still to fill in: {missing.map((k) => FIELDS[k].label.toLowerCase()).join(", ")}. They show as [square brackets].
                </p>
              )}

              <div className="btn-row">
                <CopyButton text={body} label="Copy message" className="btn btn--primary" />
                {subject && t.channel !== "linkedin-note" && <CopyButton text={subject} label="Copy subject" />}
              </div>
            </section>

            {cliches.length > 0 && (
              <section className="tool-panel" aria-labelledby="om-cl-h">
                <div className={w.stack}>
                  <h2 id="om-cl-h" className="t-card">
                    Stock phrases
                  </h2>
                  <ul className={w.issues}>
                    {cliches.map((h) => (
                      <li key={h.cliche.id} className={w.issueWarn}>
                        <strong>{h.cliche.label}</strong>
                        <span>{h.cliche.fix}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            <section className="tool-panel" aria-labelledby="om-tips-h">
              <div className={w.stackSm}>
                <h2 id="om-tips-h" className="t-card">
                  Before you send
                </h2>
                <ul className={w.notes}>
                  {t.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                  <li>Read it once out loud. If a sentence sounds like a form letter, make it about them.</li>
                </ul>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
