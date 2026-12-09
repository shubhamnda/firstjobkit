"use client";

import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import { ChoiceChips, NumberField, SelectField, fieldStyles } from "@/components/tools/take-home-pay/fields";
import { useToday } from "@/components/tools/tracker/hooks";
import { plural, slugify } from "@/lib/text/count";
import { CURRENCIES, formatMoney } from "@/lib/text/money";
import { printPlainText } from "@/lib/text/printText";
import { LETTER_VARIANTS, buildLetter, letterToText, type LetterVariant } from "@/lib/tools/resignation-letter/letter";
import {
  BUYOUT_DIVISOR,
  EMPTY_NOTICE,
  MAX_NOTICE,
  computeNotice,
  noticeLabel,
  type DayCount,
  type NoticeInput,
  type NoticeUnit,
  type PayBasis,
} from "@/lib/tools/resignation-letter/notice";
import { formatDate } from "@/lib/tools/tracker/dates";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import s from "./resignation-letter.module.css";

interface State extends NoticeInput {
  currency: string;
  variant: LetterVariant;
  yourName: string;
  toName: string;
  company: string;
  role: string;
  employeeId: string;
  personalEmail: string;
  /** a last day to use in the letter instead of the calculated one */
  lastDayOverride: string;
  /** early release: the day you would like to leave */
  requestedDay: string;
}

const DEFAULTS: State = {
  ...EMPTY_NOTICE,
  currency: "INR",
  variant: "standard",
  yourName: "",
  toName: "",
  company: "",
  role: "",
  employeeId: "",
  personalEmail: "",
  lastDayOverride: "",
  requestedDay: "",
};

const UNITS: { value: NoticeUnit; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
];

const fmt = (iso: string) => formatDate(iso, "full");

export function ResignationLetter() {
  const [saved, setSaved] = useLocalStorage<State>("resignation-letter:v1", DEFAULTS);
  const st: State = { ...DEFAULTS, ...saved };
  const set = (patch: Partial<State>) => setSaved((prev) => ({ ...DEFAULTS, ...prev, ...patch }));
  const today = useToday();

  const calc = st.resignDate ? computeNotice(st) : null;
  const ok = calc && calc.ok ? calc : null;
  const notice = st.amount > 0 ? noticeLabel(st.amount, st.unit, st.unit === "days" ? st.dayCount : "calendar") : "";
  const reduced = ok ? ok.lastWorkingDay < ok.end : false;

  const lastDay = st.lastDayOverride || (ok ? (st.variant === "relieving" ? ok.lastWorkingDay : ok.end) : "");
  const requested = st.requestedDay || (ok && reduced ? ok.lastWorkingDay : "");
  const letter = buildLetter(
    {
      variant: st.variant,
      yourName: st.yourName,
      toName: st.toName,
      company: st.company,
      role: st.role,
      letterDate: st.variant === "relieving" ? "" : st.resignDate,
      notice,
      lastDay,
      requestedDay: requested,
      employeeId: st.employeeId,
      personalEmail: st.personalEmail,
    },
    today,
  );
  const letterText = letterToText(letter);
  const isEmail = st.variant === "relieving";

  const example = () =>
    set({
      resignDate: today || "2027-01-29",
      amount: 2,
      unit: "months",
      dayCount: "calendar",
      includeResignDay: false,
      leaveDays: 5,
      buyoutDays: 0,
      monthlyPay: 65000,
      payBasis: "gross",
      currency: "INR",
      yourName: "Rohan Mehta",
      toName: "Ms Kapoor",
      company: "Bluefin Systems",
      role: "Software Engineer",
      employeeId: "BF-2041",
      personalEmail: "rohan.mehta@example.com",
      lastDayOverride: "",
      requestedDay: "",
    });

  return (
    <div className={s.root}>
      {/* ------------------------------------------------------------ notice calculator */}
      <div className={s.part}>
        <div className={w.head}>
          <h2 className="t-h3">Notice period</h2>
          <button type="button" className="btn btn--secondary btn--sm" onClick={example}>
            Try an example
          </button>
        </div>
        <div className={w.layout}>
          <form className="tool-panel tool-panel--surface" onSubmit={(e) => e.preventDefault()} aria-label="Notice period">
            <div className={w.stack}>
              <div className="field">
                <label htmlFor="rl-date">Date you resign</label>
                <input id="rl-date" className="input" type="date" value={st.resignDate} onChange={(e) => set({ resignDate: e.target.value })} />
              </div>
              <div className={w.row2}>
                <NumberField
                  label="Notice period"
                  value={st.amount}
                  max={MAX_NOTICE[st.unit]}
                  onChange={(n) => set({ amount: Math.floor(n) })}
                  hint="As your contract or offer letter states it."
                />
                <SelectField<NoticeUnit>
                  label="In"
                  value={st.unit}
                  options={UNITS}
                  onChange={(v) => set({ unit: v, amount: Math.min(st.amount, MAX_NOTICE[v]) })}
                />
              </div>
              <ChoiceChips<DayCount>
                label="Count days as"
                value={st.dayCount}
                options={[
                  { value: "calendar", label: "Calendar days" },
                  { value: "working", label: "Working days (Mon to Fri)" },
                ]}
                onChange={(v) => set({ dayCount: v })}
              />
              <p className={w.hint}>
                {st.unit === "days"
                  ? "Applies to the notice period, leave and buyout days. Most contracts use calendar days."
                  : "Weeks and months are calendar periods. This setting applies to leave and buyout days."}
              </p>
              <label className={w.check}>
                <input type="checkbox" checked={st.includeResignDay} onChange={(e) => set({ includeResignDay: e.target.checked })} />
                Count the day I resign as the first day of notice
              </label>
              <div className={w.row2}>
                <NumberField
                  label="Leave set off against notice"
                  value={st.leaveDays}
                  max={730}
                  suffix="days"
                  onChange={(n) => set({ leaveDays: Math.floor(n) })}
                  hint="Only if your employer allows it."
                />
                <NumberField
                  label="Notice bought out"
                  value={st.buyoutDays}
                  max={730}
                  suffix="days"
                  onChange={(n) => set({ buyoutDays: Math.floor(n) })}
                  hint="Days you pay for instead of working."
                />
              </div>
              {st.buyoutDays > 0 && (
                <>
                  <div className={w.row2}>
                    <NumberField label="Monthly pay" value={st.monthlyPay} onChange={(n) => set({ monthlyPay: n })} placeholder="65,000" />
                    <SelectField
                      label="Currency"
                      value={st.currency}
                      options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code}, ${c.name}` }))}
                      onChange={(v) => set({ currency: v })}
                    />
                  </div>
                  <ChoiceChips<PayBasis>
                    label="Pay used for buyout"
                    value={st.payBasis}
                    options={[
                      { value: "gross", label: "Gross monthly pay" },
                      { value: "basic", label: "Basic monthly pay" },
                    ]}
                    onChange={(v) => set({ payBasis: v })}
                  />
                </>
              )}
            </div>
          </form>

          <div className="tool-panel" aria-live="polite">
            {!calc ? (
              <p>Pick the date you resign, or plan to, to see your last working day.</p>
            ) : !calc.ok ? (
              <p className={s.error}>{calc.error}</p>
            ) : (
              <div className={w.stack}>
                <div className={s.headline}>
                  <span className="t-label">Last working day</span>
                  <p className={`${s.big} num`}>{fmt(calc.lastWorkingDay)}</p>
                  {reduced && <p className="muted">After {[calc.leaveApplied > 0 && `${plural(calc.leaveApplied, "day")} of leave`, calc.buyoutApplied > 0 && `${plural(calc.buyoutApplied, "day")} bought out`].filter(Boolean).join(" and ")}.</p>}
                </div>
                <dl className={s.facts}>
                  <div>
                    <dt>Notice starts</dt>
                    <dd className="num">{fmt(calc.start)}</dd>
                  </div>
                  <div>
                    <dt>Full notice ends</dt>
                    <dd className="num">{fmt(calc.end)}</dd>
                  </div>
                  <div>
                    <dt>Notice length</dt>
                    <dd className="num">
                      {calc.calendarDays} calendar days, {calc.workingDays} working days
                    </dd>
                  </div>
                  {calc.buyoutCost != null && (
                    <div>
                      <dt>Buyout estimate</dt>
                      <dd className="num">{formatMoney(calc.buyoutCost, st.currency)}</dd>
                    </div>
                  )}
                </dl>
                {calc.buyoutCost != null && (
                  <p className={fieldStyles.hint}>
                    Estimate: monthly {st.payBasis} pay ÷ {BUYOUT_DIVISOR} × {calc.buyoutApplied} days. Some employers divide by 26 working days or by the days in
                    the month, use a different pay figure, or deduct tax. Ask HR for the exact amount.
                  </p>
                )}
                {calc.notes.length > 0 && (
                  <ul className={w.notes}>
                    {calc.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
        <details className="tool-panel">
          <summary className="t-card">How the dates are counted</summary>
          <div className={w.stackSm} style={{ marginTop: "var(--s-3)" }}>
            <p>Notice starts the day after you resign, unless you tick the box to count the day you resign. Days and weeks are added to the resignation date: 30 days from 1 March ends on 31 March.</p>
            <p>
              Months run date to date: 15 March to 15 April. If that date does not exist in the end month, or you resign on the last day of a month, notice ends on the
              last day of the month. So one month from 31 January ends on 28 February (29 February in a leap year), and one month from 30 April ends on 31 May.
            </p>
            <p>Working days skip Saturdays and Sundays, not public holidays. Leave and buyout days are taken off the end of your notice.</p>
            <p className="muted">
              These are common conventions, not rules. Your contract, company policy and local law decide. Confirm your last working day with HR in writing.
            </p>
          </div>
        </details>
      </div>

      {/* ------------------------------------------------------------ letter */}
      <div className={s.part}>
        <h2 className="t-h3">Letter</h2>
        <div className={`${w.layout} ${w.layoutNarrowLeft}`}>
          <form onSubmit={(e) => e.preventDefault()} aria-label="Letter details">
            <div className={w.stackLg}>
              <fieldset className={`tool-panel tool-panel--surface ${w.fieldset}`}>
                <legend className="t-card">Type</legend>
                <div className={s.options}>
                  {LETTER_VARIANTS.map((v) => (
                    <label key={v.id} className={s.option}>
                      <input type="radio" name="letter-variant" value={v.id} checked={st.variant === v.id} onChange={() => set({ variant: v.id })} />
                      <span>
                        <span className={s.optionName}>{v.name}</span>
                        <span className={w.hint}>{v.line}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="tool-panel">
                <div className={w.stack}>
                  <div className={w.row2}>
                    <div className="field">
                      <label htmlFor="rl-you">Your name</label>
                      <input id="rl-you" className="input" autoComplete="name" value={st.yourName} onChange={(e) => set({ yourName: e.target.value })} />
                    </div>
                    <div className="field">
                      <label htmlFor="rl-to">{isEmail ? "HR contact" : "Your manager"}</label>
                      <input id="rl-to" className="input" placeholder={isEmail ? "Name, or leave empty" : "Name, as you address them"} value={st.toName} onChange={(e) => set({ toName: e.target.value })} />
                    </div>
                  </div>
                  <div className={w.row2}>
                    <div className="field">
                      <label htmlFor="rl-company">Company</label>
                      <input id="rl-company" className="input" value={st.company} onChange={(e) => set({ company: e.target.value })} />
                    </div>
                    <div className="field">
                      <label htmlFor="rl-role">Your role</label>
                      <input id="rl-role" className="input" value={st.role} onChange={(e) => set({ role: e.target.value })} />
                    </div>
                  </div>
                  <div className={w.row2}>
                    <div className="field">
                      <label htmlFor="rl-last">
                        {isEmail ? "Last working day" : "Last day in the letter"} <span className="muted">(optional)</span>
                      </label>
                      <input id="rl-last" className="input" type="date" value={st.lastDayOverride} onChange={(e) => set({ lastDayOverride: e.target.value })} aria-describedby="rl-last-hint" />
                      <p id="rl-last-hint" className={w.hint}>
                        {ok ? `Leave empty to use ${formatDate(isEmail ? ok.lastWorkingDay : ok.end, "medium")} from the calculator.` : "Leave empty to use the date from the calculator."}
                      </p>
                    </div>
                    {st.variant === "early-release" && (
                      <div className="field">
                        <label htmlFor="rl-req">
                          Day you would like to leave <span className="muted">(optional)</span>
                        </label>
                        <input id="rl-req" className="input" type="date" value={st.requestedDay} onChange={(e) => set({ requestedDay: e.target.value })} />
                      </div>
                    )}
                  </div>
                  {isEmail && (
                    <div className={w.row2}>
                      <div className="field">
                        <label htmlFor="rl-id">
                          Employee ID <span className="muted">(optional)</span>
                        </label>
                        <input id="rl-id" className="input" value={st.employeeId} onChange={(e) => set({ employeeId: e.target.value })} />
                      </div>
                      <div className="field">
                        <label htmlFor="rl-email">
                          Personal email <span className="muted">(optional)</span>
                        </label>
                        <input id="rl-email" className="input" type="email" autoComplete="email" value={st.personalEmail} onChange={(e) => set({ personalEmail: e.target.value })} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>

          <section className={w.stackLg} aria-labelledby="rl-out-h">
            <h3 id="rl-out-h" className="sr-only">
              Your {isEmail ? "email" : "letter"}
            </h3>
            <div className="tool-panel">
              <div className={w.stack} aria-live="polite">
                {letter.warnings.map((m) => (
                  <p key={m} className={s.warn}>
                    {m}
                  </p>
                ))}
                <div className={w.stackSm}>
                  <span className="t-label">{isEmail ? "Subject" : "Email subject, if you send it by email"}</span>
                  <p className={w.subject}>{letter.subject}</p>
                </div>
                <div className={w.stackSm}>
                  <span className="t-label">{isEmail ? "Email" : "Letter"}</span>
                  <pre className={w.output} tabIndex={0} aria-label={isEmail ? "Email text" : "Letter text"}>
                    {letter.body}
                  </pre>
                </div>
                <div className="btn-row">
                  <CopyButton text={letter.body} label={isEmail ? "Copy email" : "Copy letter"} className="btn btn--primary" />
                  <CopyButton text={letter.subject} label="Copy subject" />
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => downloadFile(`${slugify(`${isEmail ? "relieving-request" : "resignation"} ${st.yourName}`, "resignation")}.txt`, letterText, "text/plain;charset=utf-8")}
                  >
                    Download TXT
                  </button>
                  {!isEmail && (
                    <button type="button" className="btn btn--secondary" onClick={() => printPlainText("Resignation letter", letter.body)}>
                      Print letter
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="tool-panel tool-panel--surface">
              <ul className={w.notes}>
                {isEmail ? (
                  <>
                    <li>Send it to HR near your last working day, and keep a copy of everything you receive.</li>
                    <li>Your new employer may ask for the relieving and experience letters. If they are not ready by your joining date, the resignation acceptance email often helps meanwhile.</li>
                  </>
                ) : (
                  <>
                    <li>Tell your manager in person or on a call first, then send the letter the same day.</li>
                    <li>Keep it short and positive. You do not need to give a reason.</li>
                    <li>Ask for a written acceptance that confirms your last working day.</li>
                  </>
                )}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
