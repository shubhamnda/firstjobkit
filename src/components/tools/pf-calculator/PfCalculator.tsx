"use client";

import { useLocalStorage } from "@/lib/useLocalStorage";
import { formatMoney } from "@/lib/text/money";
import { EPF_INTEREST_PCT, monthlySplit, projectPf } from "@/lib/tools/pf/pf";
import { CheckField, ChoiceChips, NumberField, useCopy } from "@/components/tools/take-home-pay/fields";
import st from "@/components/tools/salary-converter/salary-converter.module.css";

interface State {
  basic: number;
  age: number;
  retireAge: number;
  balance: number;
  raisePct: number;
  ratePct: number;
  capped: "full" | "capped";
  eps: boolean;
}
const DEFAULTS: State = { basic: 0, age: 22, retireAge: 58, balance: 0, raisePct: 5, ratePct: EPF_INTEREST_PCT, capped: "full", eps: true };
const inr = (n: number) => formatMoney(n, "INR");

export function PfCalculator() {
  const [saved, setSaved] = useLocalStorage<State>("pf-calculator:v1", DEFAULTS);
  const s: State = { ...DEFAULTS, ...saved };
  const set = (patch: Partial<State>) => setSaved((prev) => ({ ...DEFAULTS, ...prev, ...patch }));
  const [copied, copy] = useCopy();

  const opts = { capped: s.capped === "capped", eps: s.eps };
  const m = monthlySplit(s.basic, opts);
  const p = projectPf({ basic: s.basic, age: s.age, retireAge: s.retireAge, balance: s.balance, raisePct: s.raisePct, ratePct: s.ratePct, ...opts });
  const ready = s.basic > 0;
  const text = [
    `PF estimate`,
    `Basic + DA: ${inr(s.basic)} a month`,
    `You pay: ${inr(m.employee)} a month`,
    `Employer pays into PF: ${inr(m.employerPf)} a month, and into the pension scheme: ${inr(m.eps)}`,
    `PF balance at ${s.retireAge}: ${inr(p.balance)} (at ${s.ratePct}% a year, pay rising ${s.raisePct}% a year)`,
  ].join("\n");

  return (
    <div className="grid" style={{ rowGap: "var(--s-5)" }}>
      <form className={`tool-panel span-5 ${st.form}`} onSubmit={(e) => e.preventDefault()} aria-labelledby="pf-h">
        <h2 id="pf-h" className="t-card">Your pay and PF</h2>
        <NumberField label="Basic pay + DA, a month" value={s.basic} onChange={(basic) => set({ basic })} prefix="₹" placeholder="20,000" hint="On your payslip. Often 40 to 50% of your CTC." />
        <ChoiceChips
          label="PF is worked out on"
          value={s.capped}
          options={[
            { value: "full", label: "Full basic pay" },
            { value: "capped", label: "₹25,000 only" },
          ]}
          onChange={(capped) => set({ capped })}
        />
        <CheckField
          label="I am in the pension scheme (EPS)"
          checked={s.eps}
          onChange={(eps) => set({ eps })}
          hint="Most people with basic pay of ₹25,000 or less are; your passbook shows it. If you joined PF on higher pay, you may not be, and all of your employer's 12% then goes to your PF."
        />
        <div className={st.pair}>
          <NumberField label="Your age" value={s.age} onChange={(age) => set({ age: Math.floor(age) })} max={75} />
          <NumberField label="Retire at" value={s.retireAge} onChange={(retireAge) => set({ retireAge: Math.floor(retireAge) })} max={75} />
        </div>
        <div className={st.pair} style={{ alignItems: "start" }}>
          <NumberField label="Yearly raise" value={s.raisePct} onChange={(raisePct) => set({ raisePct })} suffix="%" max={50} />
          <NumberField label="Interest rate" value={s.ratePct} onChange={(ratePct) => set({ ratePct })} suffix="%" max={20} hint={`${EPF_INTEREST_PCT}% is the rate for 2025-26.`} />
        </div>
        <NumberField label="PF balance now" value={s.balance} onChange={(balance) => set({ balance })} prefix="₹" placeholder="0" />
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={() => set({ ...DEFAULTS, basic: 20_000, eps: true })}>
            Try an example
          </button>
        </div>
      </form>

      <div className={`span-7 ${st.col}`}>
        <div className="tool-panel tool-panel--surface">
          <p className="sr-only" aria-live="polite">{ready ? `${inr(m.toAccount)} goes into your PF each month. At ${s.retireAge}, about ${inr(p.balance)}.` : ""}</p>
          {!ready ? (
            <div className={st.empty}>
              <h2 className="t-card">Your PF</h2>
              <p className="muted">Enter your monthly basic pay to see your monthly PF and the balance at retirement.</p>
            </div>
          ) : (
            <>
              <table className={st.table}>
                <caption>
                  Each month
                  <span className={st.caption}>On PF pay of {inr(m.pfWage)}</span>
                </caption>
                <tbody>
                  <tr><th scope="row">You pay (12%)</th><td className="num">{inr(m.employee)}</td></tr>
                  <tr><th scope="row">Employer pays into your PF</th><td className="num">{inr(m.employerPf)}</td></tr>
                  <tr><th scope="row">Employer pays into the pension scheme</th><td className="num">{inr(m.eps)}</td></tr>
                  <tr className={st.from}><th scope="row">Into your PF account</th><td className="num">{inr(m.toAccount)}</td></tr>
                </tbody>
              </table>
              <table className={st.table} style={{ marginTop: "var(--s-6)" }}>
                <caption>
                  At age {s.retireAge}
                  <span className={st.caption}>{p.years.length} years, pay rising {s.raisePct}% and interest of {s.ratePct}% a year</span>
                </caption>
                <tbody>
                  <tr className={st.from}><th scope="row">PF balance</th><td className="num">{inr(p.balance)}</td></tr>
                  <tr><th scope="row">Paid in by you and your employer</th><td className="num">{inr(p.contributed)}</td></tr>
                  <tr><th scope="row">Interest</th><td className="num">{inr(p.interest)}</td></tr>
                </tbody>
              </table>
              <div className="btn-row" style={{ marginTop: "var(--s-5)" }}>
                <button type="button" className="btn btn--primary" onClick={() => copy("pf", text)}>
                  {copied === "pf" ? "Copied" : copied === "failed:pf" ? "Copy failed" : "Copy results"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
