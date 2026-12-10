"use client";

import { useLocalStorage } from "@/lib/useLocalStorage";
import { formatMoney } from "@/lib/text/money";
import { calcGratuity, GRATUITY_LIMIT } from "@/lib/tools/gratuity/gratuity";
import { CheckField, ChoiceChips, NumberField, useCopy } from "@/components/tools/take-home-pay/fields";
import st from "@/components/tools/salary-converter/salary-converter.module.css";

interface State {
  wages: number;
  years: number;
  months: number;
  covered: "yes" | "no";
  fixedTerm: boolean;
}
const DEFAULTS: State = { wages: 0, years: 0, months: 0, covered: "yes", fixedTerm: false };
const inr = (n: number) => formatMoney(n, "INR");

export function GratuityCalculator() {
  const [saved, setSaved] = useLocalStorage<State>("gratuity-calculator:v1", DEFAULTS);
  const s: State = { ...DEFAULTS, ...saved };
  const set = (patch: Partial<State>) => setSaved((prev) => ({ ...DEFAULTS, ...prev, ...patch }));
  const [copied, copy] = useCopy();

  const r = calcGratuity({ monthlyWages: s.wages, years: s.years, months: s.months, covered: s.covered === "yes", fixedTerm: s.fixedTerm });
  const ready = s.wages > 0 && (s.years > 0 || s.months > 0);
  const text = [
    `Gratuity estimate`,
    `Last drawn basic + DA: ${inr(s.wages)} a month`,
    `Service: ${s.years} years ${s.months} months (${r.countedYears} years counted)`,
    `Formula: ${inr(s.wages)} × 15 ÷ ${r.divisor} × ${r.countedYears} = ${inr(r.formula)}`,
    r.eligible ? `Payable: ${inr(r.payable)}` : `Not yet payable: ${s.fixedTerm ? "one year" : "five years"} of service needed`,
  ].join("\n");

  return (
    <div className="grid" style={{ rowGap: "var(--s-5)" }}>
      <form className={`tool-panel span-5 ${st.form}`} onSubmit={(e) => e.preventDefault()} aria-labelledby="gc-h">
        <h2 id="gc-h" className="t-card">Your service</h2>
        <NumberField label="Last drawn basic pay + DA, a month" value={s.wages} onChange={(wages) => set({ wages })} prefix="₹" placeholder="30,000" hint="Basic and dearness allowance only, not HRA or bonus." />
        <div className={st.pair}>
          <NumberField label="Years of service" value={s.years} onChange={(years) => set({ years: Math.floor(years) })} max={60} />
          <NumberField label="Extra months" value={s.months} onChange={(months) => set({ months: Math.floor(months) })} max={11} />
        </div>
        <ChoiceChips
          label="Is your employer covered by the Gratuity Act?"
          value={s.covered}
          options={[
            { value: "yes", label: "Yes (10 or more staff)" },
            { value: "no", label: "No" },
          ]}
          onChange={(covered) => set({ covered })}
        />
        <CheckField label="I am on a fixed-term contract" checked={s.fixedTerm} onChange={(fixedTerm) => set({ fixedTerm })} hint="Under the labour codes, fixed-term staff can qualify after one year." />
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={() => set({ wages: 30_000, years: 6, months: 8, covered: "yes", fixedTerm: false })}>
            Try an example
          </button>
        </div>
      </form>

      <div className={`span-7 ${st.col}`}>
        <div className="tool-panel tool-panel--surface">
          <p className="sr-only" aria-live="polite">{ready ? (r.eligible ? `Gratuity payable: ${inr(r.payable)}.` : "Gratuity is not payable yet.") : ""}</p>
          {!ready ? (
            <div className={st.empty}>
              <h2 className="t-card">Your gratuity</h2>
              <p className="muted">Enter your basic pay and years of service to see the amount.</p>
            </div>
          ) : (
            <>
              <table className={st.table}>
                <caption>
                  {r.eligible ? "Gratuity payable" : "Not payable yet"}
                  <span className={st.caption}>
                    {r.eligible
                      ? `${inr(s.wages)} × 15 ÷ ${r.divisor} × ${r.countedYears} years`
                      : `Gratuity is due after ${s.fixedTerm ? "one year" : "five years"} of continuous service`}
                  </span>
                </caption>
                <tbody>
                  <tr className={st.from}>
                    <th scope="row">{r.eligible ? "Amount" : "Formula amount so far"}</th>
                    <td className="num">{inr(r.eligible ? r.payable : r.formula)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Years counted</th>
                    <td className="num">{r.countedYears}</td>
                  </tr>
                  {r.eligible && r.formula > GRATUITY_LIMIT && (
                    <tr>
                      <th scope="row">Formula before the ₹20 lakh limit</th>
                      <td className="num">{inr(r.formula)}</td>
                    </tr>
                  )}
                  {r.eligible && (
                    <tr>
                      <th scope="row">Tax-free part</th>
                      <td className="num">{inr(r.taxFree)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="btn-row" style={{ marginTop: "var(--s-5)" }}>
                <button type="button" className="btn btn--primary" onClick={() => copy("g", text)}>
                  {copied === "g" ? "Copied" : copied === "failed:g" ? "Copy failed" : "Copy results"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
