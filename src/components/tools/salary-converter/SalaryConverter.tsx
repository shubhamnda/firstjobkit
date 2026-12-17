"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { CURRENCIES, formatMoney } from "@/lib/text/money";
import {
  PAY_UNITS,
  convertPay,
  convertStipend,
  lpaToMonthly,
  monthlyToLpa,
  type PayUnit,
} from "@/lib/tools/salary-converter/convert";
import { ChoiceChips, NumberField, SelectField, useCopy } from "@/components/tools/take-home-pay/fields";
import st from "./salary-converter.module.css";

type Mode = "salary" | "stipend" | "lpa";

interface State {
  mode: Mode;
  currency: string;
  amount: number;
  unit: PayUnit;
  hoursPerWeek: number;
  daysPerWeek: number;
  weeksPerYear: number;
  stipend: number;
  months: number;
  lpa: number;
  inrMonthly: number;
}

const DEFAULTS: State = {
  mode: "salary",
  currency: "USD",
  amount: 0,
  unit: "year",
  hoursPerWeek: 40,
  daysPerWeek: 5,
  weeksPerYear: 52,
  stipend: 0,
  months: 3,
  lpa: 0,
  inrMonthly: 0,
};

const fmtNum = (n: number, digits = 2) =>
  Number.isFinite(n) ? n.toLocaleString("en-IN", { maximumFractionDigits: digits }) : "–";

export function SalaryConverter() {
  const [saved, setSaved] = useLocalStorage<State>("salary-converter:v1", DEFAULTS);
  const s: State = { ...DEFAULTS, ...saved };
  const set = (patch: Partial<State>) => setSaved((prev) => ({ ...DEFAULTS, ...prev, ...patch }));
  const [copied, copy] = useCopy();

  const pattern = { hoursPerWeek: s.hoursPerWeek, daysPerWeek: s.daysPerWeek, weeksPerYear: s.weeksPerYear };
  const rows = useMemo(
    () => convertPay(s.amount, s.unit, { hoursPerWeek: s.hoursPerWeek, daysPerWeek: s.daysPerWeek, weeksPerYear: s.weeksPerYear }),
    [s.amount, s.unit, s.hoursPerWeek, s.daysPerWeek, s.weeksPerYear],
  );
  const stipend = useMemo(() => convertStipend(s.stipend, s.months, s.hoursPerWeek), [s.stipend, s.months, s.hoursPerWeek]);
  const money = (n: number, digits = 0) => formatMoney(n, s.currency, { digits });
  const inr = (n: number) => formatMoney(n, "INR");

  const loadExample = () => {
    if (s.mode === "salary") set({ amount: 22, unit: "hour" });
    else if (s.mode === "stipend") set({ stipend: s.currency === "INR" ? 30_000 : 2_500, months: 6 });
    else set({ lpa: 12, inrMonthly: lpaToMonthly(12) });
  };

  let copyTextValue = "";
  if (s.mode === "salary") {
    copyTextValue = [
      `Pay conversion (${s.hoursPerWeek} hours a week, ${s.daysPerWeek} days a week, ${s.weeksPerYear} paid weeks a year)`,
      ...PAY_UNITS.map((u) => `${u.label}: ${money(rows[u.id], u.id === "hour" ? 2 : 0)}`),
    ].join("\n");
  } else if (s.mode === "stipend") {
    copyTextValue = [
      `Internship stipend: ${money(s.stipend)} a month for ${s.months} months`,
      `Total: ${money(stipend.total)}`,
      `Per week: ${money(stipend.perWeek)}`,
      `Per hour (${s.hoursPerWeek} hours a week): ${money(stipend.perHour, 2)}`,
      `Full-year equivalent: ${money(stipend.annualised)}`,
    ].join("\n");
  } else {
    copyTextValue = [`${fmtNum(s.lpa)} LPA = ${inr(lpaToMonthly(s.lpa))} a month (before tax and deductions)`].join("\n");
  }

  const hasValue = s.mode === "salary" ? s.amount > 0 : s.mode === "stipend" ? s.stipend > 0 && s.months > 0 : s.lpa > 0;

  return (
    <div className="grid" style={{ rowGap: "var(--s-5)" }}>
      <form className={`tool-panel span-5 ${st.form}`} onSubmit={(e) => e.preventDefault()} aria-labelledby="sc-form-h">
        <h2 id="sc-form-h" className="t-card">
          Convert
        </h2>
        <ChoiceChips
          label="What are you converting"
          value={s.mode}
          options={[
            { value: "salary", label: "Salary or wage" },
            { value: "stipend", label: "Internship stipend" },
            { value: "lpa", label: "India LPA" },
          ]}
          onChange={(mode) => set(mode === "lpa" ? { mode, currency: "INR" } : { mode })}
        />
        {s.mode !== "lpa" && (
          <SelectField
            label="Currency"
            value={s.currency}
            options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code}: ${c.name}` }))}
            onChange={(currency) => set({ currency })}
          />
        )}

        {s.mode === "salary" && (
          <>
            <div className={st.pair}>
              <NumberField label="Amount" value={s.amount} onChange={(amount) => set({ amount })} placeholder="22" />
              <SelectField
                label="Paid"
                value={s.unit}
                options={PAY_UNITS.map((u) => ({ value: u.id, label: u.label }))}
                onChange={(unit) => set({ unit })}
              />
            </div>
            <WorkFields s={s} set={set} />
          </>
        )}

        {s.mode === "stipend" && (
          <>
            <div className={st.pair}>
              <NumberField label="Stipend per month" value={s.stipend} onChange={(stipend) => set({ stipend })} />
              <NumberField label="Months" value={s.months} onChange={(months) => set({ months })} max={24} />
            </div>
            <NumberField
              label="Hours per week"
              value={s.hoursPerWeek}
              onChange={(hoursPerWeek) => set({ hoursPerWeek })}
              max={80}
              hint="Used for the per-hour figure."
            />
          </>
        )}

        {s.mode === "lpa" && (
          <div className={st.pair}>
            <NumberField
              label="Lakh per annum (LPA)"
              value={s.lpa}
              onChange={(lpa) => set({ lpa, inrMonthly: lpaToMonthly(lpa) })}
              suffix="LPA"
              placeholder="12"
            />
            <NumberField
              label="Per month"
              value={Math.round(s.inrMonthly)}
              onChange={(inrMonthly) => set({ inrMonthly, lpa: Math.round(monthlyToLpa(inrMonthly) * 1000) / 1000 })}
              prefix="₹"
              placeholder="1,00,000"
            />
          </div>
        )}

        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={loadExample}>
            Try an example
          </button>
        </div>
      </form>

      <div className={`span-7 ${st.col}`}>
        <div className="tool-panel tool-panel--surface">
          <p className="sr-only" aria-live="polite">
            {hasValue && s.mode === "salary" ? `${money(rows.year)} a year, ${money(rows.month)} a month, ${money(rows.hour, 2)} an hour.` : ""}
            {hasValue && s.mode === "stipend" ? `${money(stipend.total)} in total, ${money(stipend.perHour, 2)} an hour.` : ""}
            {hasValue && s.mode === "lpa" ? `${fmtNum(s.lpa)} LPA is ${inr(lpaToMonthly(s.lpa))} a month.` : ""}
          </p>
          {!hasValue && (
            <div className={st.empty}>
              <h2 className="t-card">Results</h2>
              <p className="muted">Enter an amount to see it per hour, day, week, month and year.</p>
            </div>
          )}

          {hasValue && s.mode === "salary" && (
            <table className={st.table}>
              <caption>
                Your pay in every period
                <span className={st.caption}>
                  {s.hoursPerWeek} hours a week, {s.daysPerWeek} days a week, {s.weeksPerYear} paid weeks a year
                </span>
              </caption>
              <tbody>
                {PAY_UNITS.map((u) => (
                  <tr key={u.id} className={u.id === s.unit ? st.from : undefined}>
                    <th scope="row">
                      {u.label}
                      {u.id === s.unit && <span className="tag" style={{ marginLeft: 8 }}>you entered</span>}
                    </th>
                    <td className="num">{money(rows[u.id], u.id === "hour" || u.id === "day" ? 2 : 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {hasValue && s.mode === "stipend" && (
            <table className={st.table}>
              <caption>
                Your stipend
                <span className={st.caption}>
                  {money(s.stipend)} a month for {fmtNum(s.months)} months, about {fmtNum(stipend.weeks, 1)} weeks
                </span>
              </caption>
              <tbody>
                <tr className={st.from}>
                  <th scope="row">Total for the internship</th>
                  <td className="num">{money(stipend.total)}</td>
                </tr>
                <tr>
                  <th scope="row">Per month</th>
                  <td className="num">{money(stipend.perMonth)}</td>
                </tr>
                <tr>
                  <th scope="row">Per week</th>
                  <td className="num">{money(stipend.perWeek)}</td>
                </tr>
                <tr>
                  <th scope="row">Per hour ({fmtNum(s.hoursPerWeek)} hours a week)</th>
                  <td className="num">{money(stipend.perHour, 2)}</td>
                </tr>
                <tr>
                  <th scope="row">Full-year equivalent</th>
                  <td className="num">{money(stipend.annualised)}</td>
                </tr>
              </tbody>
            </table>
          )}

          {hasValue && s.mode === "lpa" && (
            <table className={st.table}>
              <caption>
                {fmtNum(s.lpa)} LPA
                <span className={st.caption}>Cost to company or gross pay, before tax and deductions</span>
              </caption>
              <tbody>
                <tr className={st.from}>
                  <th scope="row">Per year</th>
                  <td className="num">{inr(s.lpa * 100_000)}</td>
                </tr>
                <tr>
                  <th scope="row">Per month</th>
                  <td className="num">{inr(lpaToMonthly(s.lpa))}</td>
                </tr>
                <tr>
                  <th scope="row">Per week</th>
                  <td className="num">{inr((s.lpa * 100_000) / 52)}</td>
                </tr>
                <tr>
                  <th scope="row">Per hour ({s.hoursPerWeek} hours, 52 weeks)</th>
                  <td className="num">{formatMoney((s.lpa * 100_000) / (52 * Math.max(1, s.hoursPerWeek)), "INR", { digits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          )}

          {hasValue && (
            <div className="btn-row" style={{ marginTop: "var(--s-5)" }}>
              <button type="button" className="btn btn--primary" onClick={() => copy("table", copyTextValue)}>
                {copied === "table" ? "Copied" : copied === "failed:table" ? "Copy failed" : "Copy results"}
              </button>
            </div>
          )}
        </div>

        <div className={`tool-panel ${st.notes}`}>
          {s.mode === "salary" && (
            <p>
              These are gross (before tax) figures. Hourly and daily pay depend on your hours: {fmtNum(s.hoursPerWeek)} hours over{" "}
              {fmtNum(s.daysPerWeek)} days is {fmtNum(pattern.daysPerWeek > 0 ? pattern.hoursPerWeek / pattern.daysPerWeek : 0, 1)} hours a
              day. Keep 52 paid weeks if your holidays are paid; lower it if you are only paid for weeks you work.
            </p>
          )}
          {s.mode === "stipend" && (
            <p>
              A stipend is usually a fixed monthly amount, so the per-hour figure is only a guide for comparing offers. A month is
              counted as 52 ÷ 12 weeks.
            </p>
          )}
          {s.mode === "lpa" && (
            <p>
              Offers in India quote LPA as CTC, which includes employer PF, gratuity and variable pay. Your in-hand pay is lower.
            </p>
          )}
          <p>
            <Link className="link" href={s.mode === "lpa" ? "/tools/in-hand-salary-calculator/" : "/tools/take-home-pay/"}>
              {s.mode === "lpa" ? "See your monthly in-hand pay" : "Estimate pay after tax"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function WorkFields({ s, set }: { s: State; set: (p: Partial<State>) => void }) {
  return (
    <fieldset className={st.fieldset}>
      <legend>Your work pattern</legend>
      <div className={st.triple}>
        <NumberField label="Hours a week" value={s.hoursPerWeek} onChange={(hoursPerWeek) => set({ hoursPerWeek })} max={100} />
        <NumberField label="Days a week" value={s.daysPerWeek} onChange={(daysPerWeek) => set({ daysPerWeek })} max={7} />
        <NumberField label="Paid weeks a year" value={s.weeksPerYear} onChange={(weeksPerYear) => set({ weeksPerYear })} max={52} />
      </div>
    </fieldset>
  );
}
