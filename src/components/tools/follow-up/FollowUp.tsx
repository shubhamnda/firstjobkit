"use client";

import Link from "next/link";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import { useToday } from "@/components/tools/tracker/hooks";
import { slugify } from "@/lib/text/count";
import { buildICS } from "@/lib/tools/follow-up/ics";
import { type PlanInput, SITUATIONS, type Situation, type Step, buildPlan } from "@/lib/tools/follow-up/plan";
import { formatDate, isISODate, relativeDay } from "@/lib/tools/tracker/dates";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import s from "./follow-up.module.css";

const INITIAL: PlanInput = {
  situation: "applied",
  date: "",
  date2: "",
  company: "",
  role: "",
  theirName: "",
  yourName: "",
  topic: "",
  waiting: false,
};

const describe = (st: Step) =>
  [st.why, ...st.emails.map((e) => `${e.label}\nSubject: ${e.subject}\n\n${e.body}`)].join("\n\n---\n\n");

export function FollowUp() {
  const [raw, setState] = useLocalStorage<PlanInput>("follow-up:v1", INITIAL);
  const p = { ...INITIAL, ...raw };
  const today = useToday();
  const sit = SITUATIONS.find((x) => x.id === p.situation)!;
  const ready = isISODate(p.date);
  const plan = ready ? buildPlan(p) : null;
  const set = <K extends keyof PlanInput>(k: K, v: PlanInput[K]) => setState((prev) => ({ ...INITIAL, ...prev, [k]: v }));
  const who = [p.company.trim(), p.role.trim()].filter(Boolean).join(", ");

  const calTitle = (st: Step) => `${st.title}${who ? `: ${who}` : ""}`;
  const download = (steps: Step[], name: string) =>
    downloadFile(
      name,
      buildICS(
        steps.map((st) => ({ date: st.date, title: calTitle(st), description: describe(st) })),
        slugify(`${p.situation}-${p.company}-${p.date}`, "follow-up"),
      ),
      "text/calendar;charset=utf-8",
    );

  const example = () =>
    setState({
      situation: p.situation,
      date: today || "2026-12-01",
      date2: "",
      company: "Kestrel Labs",
      role: "Junior Frontend Developer",
      theirName: "Priya",
      yourName: "Aisha Rahman",
      topic: "how the team is rebuilding its design system",
      waiting: true,
    });

  return (
    <div className={`${w.layout} ${w.layoutNarrowLeft}`}>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Situation and dates">
        <div className={w.stackLg}>
          <fieldset className={`tool-panel tool-panel--surface ${w.fieldset}`}>
            <legend className="t-card">Situation</legend>
            <div className={s.situations}>
              {SITUATIONS.map((x) => (
                <label key={x.id} className={s.option}>
                  <input type="radio" name="situation" value={x.id} checked={p.situation === x.id} onChange={() => set("situation", x.id as Situation)} />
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
                <button type="button" className="btn btn--secondary btn--sm" onClick={example}>
                  Try an example
                </button>
              </div>
              <div className={w.row2}>
                <div className="field">
                  <label htmlFor="fu-date">{sit.dateLabel}</label>
                  <input id="fu-date" className="input" type="date" value={p.date} onChange={(e) => set("date", e.target.value)} />
                </div>
                {p.situation === "interview" && (
                  <div className="field">
                    <label htmlFor="fu-date2">
                      They said they’d reply by <span className="muted">(optional)</span>
                    </label>
                    <input id="fu-date2" className="input" type="date" value={p.date2} min={p.date || undefined} onChange={(e) => set("date2", e.target.value)} />
                  </div>
                )}
                {p.situation === "offer" && (
                  <div className="field">
                    <label htmlFor="fu-date2">Deadline to reply</label>
                    <input id="fu-date2" className="input" type="date" value={p.date2} min={p.date || undefined} onChange={(e) => set("date2", e.target.value)} />
                  </div>
                )}
              </div>
              <div className={w.row2}>
                <div className="field">
                  <label htmlFor="fu-company">Company</label>
                  <input id="fu-company" className="input" value={p.company} onChange={(e) => set("company", e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="fu-role">Role</label>
                  <input id="fu-role" className="input" value={p.role} onChange={(e) => set("role", e.target.value)} />
                </div>
              </div>
              <div className={w.row2}>
                <div className="field">
                  <label htmlFor="fu-their">{p.situation === "referral" ? "Who you asked" : p.situation === "interview" ? "Interviewer’s first name" : "Recruiter or contact"}</label>
                  <input id="fu-their" className="input" value={p.theirName} placeholder="First name" onChange={(e) => set("theirName", e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="fu-you">Your name</label>
                  <input id="fu-you" className="input" value={p.yourName} autoComplete="name" onChange={(e) => set("yourName", e.target.value)} />
                </div>
              </div>
              {p.situation === "interview" && (
                <div className="field">
                  <label htmlFor="fu-topic">One thing you talked about</label>
                  <input id="fu-topic" className="input" value={p.topic} placeholder="e.g. how the team is rebuilding its design system" onChange={(e) => set("topic", e.target.value)} />
                </div>
              )}
              {p.situation === "offer" && (
                <label className={w.check}>
                  <input type="checkbox" checked={p.waiting} onChange={(e) => set("waiting", e.target.checked)} />
                  I’m still waiting to hear from other companies
                </label>
              )}
              <p className={w.hint}>Dates skip weekends but not public holidays. Move a date if it lands on one where you or they are.</p>
            </div>
          </div>
        </div>
      </form>

      <section className={w.stackLg} aria-labelledby="fu-plan-h" aria-live="polite">
        <div className={w.head}>
          <h2 id="fu-plan-h" className="t-h3">
            Your plan
          </h2>
          {plan && (
            <button type="button" className="btn btn--primary" onClick={() => download(plan.steps, `follow-up-${slugify(p.company, "plan")}.ics`)}>
              Download calendar file
            </button>
          )}
        </div>

        {!plan ? (
          <div className="tool-panel tool-panel--surface">
            <p>Pick the {sit.dateLabel.toLowerCase()} to see when to follow up, with the emails ready to send.</p>
          </div>
        ) : (
          <>
            {plan.notes.length > 0 && (
              <ul className={w.notes}>
                {plan.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
            <ol className={s.timeline}>
              {plan.steps.map((st, i) => {
                const past = today && st.date < today;
                return (
                  <li key={st.id} className={`tool-panel ${s.step}`}>
                    <div className={s.stepHead}>
                      <span className="step-num" aria-hidden="true">
                        {i + 1}
                      </span>
                      <div className={w.stackSm}>
                        <p className={s.when}>
                          <span className="num">{formatDate(st.date, "full")}</span>
                          {today && (
                            <span className={past ? "tag tag--warn" : st.date === today ? "tag tag--ok" : "tag"}>
                              {past ? `${relativeDay(st.date, today)}: send now if not done` : relativeDay(st.date, today)}
                            </span>
                          )}
                        </p>
                        <h3 className="t-card">{st.title}</h3>
                        <p className="muted">{st.why}</p>
                      </div>
                    </div>
                    {st.emails.map((em) => (
                      <div key={em.label} className={w.stackSm}>
                        <span className="t-label">{em.label}</span>
                        <p className={w.subject}>
                          <span className="muted">Subject: </span>
                          {em.subject}
                        </p>
                        <pre className={w.output} tabIndex={0} aria-label={`${em.label}, ${st.title}`}>
                          {em.body}
                        </pre>
                        <div className="btn-row">
                          <CopyButton text={em.body} label="Copy email" />
                          <CopyButton text={em.subject} label="Copy subject" />
                        </div>
                      </div>
                    ))}
                    <div>
                      <button type="button" className={w.textBtn} onClick={() => download([st], `${slugify(st.title)}-${st.date}.ics`)}>
                        Add this date to my calendar (.ics)
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            {p.situation === "offer" && (
              <p className="muted">
                Want to ask for more? The <Link className="link" href="/tools/negotiation-script/">negotiation script</Link> helps you word it.
              </p>
            )}
            <p className={w.hint}>
              The calendar file is made in your browser. It adds all-day events with a 9:00 reminder to Google Calendar, Apple Calendar or Outlook.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
