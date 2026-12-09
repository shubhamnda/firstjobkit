"use client";

import Link from "next/link";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import { ChoiceChips } from "@/components/tools/take-home-pay/fields";
import { slugify } from "@/lib/text/count";
import {
  DECLINE_REASONS,
  EMPTY_REPLY,
  REPLY_TYPES,
  SAMPLE_REPLY,
  TONES,
  buildReply,
  replyToText,
  type DeclineReason,
  type ReplyInput,
  type ReplyType,
  type Tone,
} from "@/lib/tools/offer-reply/reply";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import s from "./offer-reply.module.css";

const POINTS: Record<ReplyType, { label: string; placeholder: string }> = {
  accept: { label: "Details to confirm", placeholder: "Joining location\nWhether the laptop is ready on day one" },
  decline: { label: "Anything to add", placeholder: "I enjoyed meeting the analytics team" },
  "more-time": { label: "Questions that would help you decide", placeholder: "How the bonus is calculated\nWhich team I would join" },
  clarify: { label: "Details to clarify", placeholder: "How the pay is split between fixed and variable\nThe notice period during probation" },
  negotiated: { label: "What you agreed", placeholder: "Base salary of 9,00,000 a year\nStart date of 18 January" },
};

export function OfferReply() {
  const [raw, setState] = useLocalStorage<ReplyInput>("offer-reply:v1", EMPTY_REPLY);
  const p: ReplyInput = { ...EMPTY_REPLY, ...raw };
  const set = <K extends keyof ReplyInput>(k: K, v: ReplyInput[K]) => setState((prev) => ({ ...EMPTY_REPLY, ...prev, [k]: v }));
  const reply = buildReply(p);
  const text = replyToText(reply);
  const pts = POINTS[p.type] ?? POINTS.accept;
  const showStart = p.type === "accept" || p.type === "negotiated";
  const showDeadline = p.type === "more-time" || p.type === "clarify";
  const hasInput = !!(p.yourName || p.theirName || p.company || p.role || p.points || p.startDate || p.deadline || p.newDeadline);

  const example = () => setState({ ...SAMPLE_REPLY, type: p.type, tone: p.tone, reason: p.reason });
  const clear = () => setState({ ...EMPTY_REPLY, type: p.type, tone: p.tone, reason: p.reason });

  return (
    <div className={`${w.layout} ${w.layoutNarrowLeft}`}>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Reply details">
        <div className={w.stackLg}>
          <fieldset className={`tool-panel tool-panel--surface ${w.fieldset}`}>
            <legend className="t-card">Your reply</legend>
            <div className={s.options}>
              {REPLY_TYPES.map((x) => (
                <label key={x.id} className={s.option}>
                  <input type="radio" name="reply-type" value={x.id} checked={p.type === x.id} onChange={() => set("type", x.id)} />
                  <span>
                    <span className={s.optionName}>{x.name}</span>
                    <span className={w.hint}>{x.line}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="tool-panel">
            <div className={w.stack}>
              <div className={w.head}>
                <h2 className="t-card">Details</h2>
                <div className="btn-row">
                  <button type="button" className="btn btn--secondary btn--sm" onClick={example}>
                    Try an example
                  </button>
                  {hasInput && (
                    <button type="button" className="btn btn--secondary btn--sm" onClick={clear}>
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {p.type === "decline" && (
                <ChoiceChips<DeclineReason>
                  label="Main reason"
                  value={p.reason}
                  options={DECLINE_REASONS.map((r) => ({ value: r.id, label: r.name }))}
                  onChange={(v) => set("reason", v)}
                />
              )}

              <ChoiceChips<Tone> label="Tone" value={p.tone} options={TONES.map((t) => ({ value: t.id, label: t.name }))} onChange={(v) => set("tone", v)} />

              <div className={w.row2}>
                <div className="field">
                  <label htmlFor="or-you">Your name</label>
                  <input id="or-you" className="input" autoComplete="name" value={p.yourName} onChange={(e) => set("yourName", e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="or-their">Recruiter or hiring manager</label>
                  <input id="or-their" className="input" placeholder="First name, or Ms Rao" value={p.theirName} onChange={(e) => set("theirName", e.target.value)} />
                </div>
              </div>
              <div className={w.row2}>
                <div className="field">
                  <label htmlFor="or-company">Company</label>
                  <input id="or-company" className="input" value={p.company} onChange={(e) => set("company", e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="or-role">Role</label>
                  <input id="or-role" className="input" value={p.role} onChange={(e) => set("role", e.target.value)} />
                </div>
              </div>

              {showStart && (
                <div className="field">
                  <label htmlFor="or-start">
                    Start date <span className="muted">(optional)</span>
                  </label>
                  <input id="or-start" className="input" type="date" value={p.startDate} onChange={(e) => set("startDate", e.target.value)} />
                </div>
              )}
              {showDeadline && (
                <div className={w.row2}>
                  <div className="field">
                    <label htmlFor="or-deadline">
                      Deadline to reply <span className="muted">(optional)</span>
                    </label>
                    <input id="or-deadline" className="input" type="date" value={p.deadline} onChange={(e) => set("deadline", e.target.value)} />
                  </div>
                  {p.type === "more-time" && (
                    <div className="field">
                      <label htmlFor="or-new">
                        Ask for until <span className="muted">(optional)</span>
                      </label>
                      <input id="or-new" className="input" type="date" min={p.deadline || undefined} value={p.newDeadline} onChange={(e) => set("newDeadline", e.target.value)} />
                    </div>
                  )}
                </div>
              )}

              {p.type === "clarify" && (
                <label className={w.check}>
                  <input type="checkbox" checked={p.haveWritten} onChange={(e) => set("haveWritten", e.target.checked)} />
                  I already have the offer in writing. I only need to clarify details.
                </label>
              )}

              <div className="field">
                <label htmlFor="or-points">
                  {pts.label} <span className="muted">(optional, one per line)</span>
                </label>
                <textarea
                  id="or-points"
                  className={`textarea ${w.textareaSm}`}
                  value={p.points}
                  placeholder={pts.placeholder}
                  onChange={(e) => set("points", e.target.value)}
                  aria-describedby="or-points-hint"
                />
                <p id="or-points-hint" className={w.hint}>
                  {p.type === "decline" ? "Written as short sentences after your reason." : "Shown as a short list in the email."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>

      <section className={w.stackLg} aria-labelledby="or-out-h">
        <div className={w.head}>
          <h2 id="or-out-h" className="t-h3">
            Your email
          </h2>
        </div>
        <div className="tool-panel">
          <div className={w.stack} aria-live="polite">
            {reply.warnings.map((m) => (
              <p key={m} className={s.warn}>
                {m}
              </p>
            ))}
            <div className={w.stackSm}>
              <span className="t-label">Subject</span>
              <p className={w.subject}>{reply.subject}</p>
            </div>
            <div className={w.stackSm}>
              <span className="t-label">Email</span>
              <pre className={w.output} tabIndex={0} aria-label="Email text">
                {reply.body}
              </pre>
            </div>
            <div className="btn-row">
              <CopyButton text={reply.body} label="Copy email" className="btn btn--primary" />
              <CopyButton text={reply.subject} label="Copy subject" />
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => downloadFile(`offer-reply-${slugify(`${p.type} ${p.company}`, "email")}.txt`, text, "text/plain;charset=utf-8")}
              >
                Download TXT
              </button>
            </div>
            {!hasInput && <p className={w.hint}>Add your details on the left, or try the example. Empty fields are left out of the email.</p>}
          </div>
        </div>

        <div className="tool-panel tool-panel--surface">
          <div className={w.stackSm}>
            <h3 className="t-card">Before you send</h3>
            <ul className={w.notes}>
              {reply.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>

        {(p.type === "negotiated" || p.type === "accept" || (p.type === "decline" && p.reason === "compensation")) && (
          <p className="muted">
            {p.type === "decline"
              ? "If pay is the only problem, you can ask for more before you say no. "
              : p.type === "accept"
                ? "Want to ask for more before you accept? "
                : "Still negotiating? "}
            The <Link className="link" href="/tools/negotiation-script/">negotiation script</Link> helps you word it.
          </p>
        )}
      </section>
    </div>
  );
}
