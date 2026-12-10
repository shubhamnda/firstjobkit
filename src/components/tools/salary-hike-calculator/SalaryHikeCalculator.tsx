"use client";

import Link from "next/link";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { formatMoney } from "@/lib/text/money";
import { applyHike, hikePct, toRupees } from "@/lib/tools/salary-hike/hike";
import { calcIndia } from "@/lib/tools/take-home-pay/india";
import { DEFAULT_STATE } from "@/lib/tools/take-home-pay";
import { ChoiceChips, NumberField, useCopy } from "@/components/tools/take-home-pay/fields";
import st from "@/components/tools/salary-converter/salary-converter.module.css";

type Mode = "pct" | "new";
interface State {
  mode: Mode;
  current: number;
  pct: number;
  next: number;
}
const DEFAULTS: State = { mode: "pct", current: 0, pct: 10, next: 0 };
const inr = (n: number) => formatMoney(n, "INR");
const pctText = (n: number) => `${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`;
const inHand = (ctc: number) => calcIndia({ amount: ctc, ...DEFAULT_STATE.in }).net / 12;

export function SalaryHikeCalculator() {
  const [saved, setSaved] = useLocalStorage<State>("salary-hike-calculator:v1", DEFAULTS);
  const s: State = { ...DEFAULTS, ...saved };
  const set = (patch: Partial<State>) => setSaved((prev) => ({ ...DEFAULTS, ...prev, ...patch }));
  const [copied, copy] = useCopy();

  const from = toRupees(s.current);
  const to = s.mode === "pct" ? applyHike(from, s.pct) : toRupees(s.next);
  const pct = s.mode === "pct" ? s.pct : hikePct(from, to);
  const ready = from > 0 && to > 0;
  const hand = ready ? { before: inHand(from), after: inHand(to) } : null;
  const text = ready && hand
    ? [
        `Salary hike: ${pctText(pct)}`,
        `CTC: ${inr(from)} to ${inr(to)} a year (${inr(to - from)} more)`,
        `In hand a month: about ${inr(hand.before)} to ${inr(hand.after)} (new tax regime)`,
      ].join("\n")
    : "";

  return (
    <div className="grid" style={{ rowGap: "var(--s-5)" }}>
      <form className={`tool-panel span-5 ${st.form}`} onSubmit={(e) => e.preventDefault()} aria-labelledby="sh-h">
        <h2 id="sh-h" className="t-card">Your hike</h2>
        <ChoiceChips
          label="What do you know?"
          value={s.mode}
          options={[
            { value: "pct", label: "The hike %" },
            { value: "new", label: "The new salary" },
          ]}
          onChange={(mode) => set({ mode })}
        />
        <NumberField label="Current CTC a year" value={s.current} onChange={(current) => set({ current })} prefix="₹" placeholder="6 or 6,00,000" hint="Type 6 for 6 LPA, or the full amount." />
        {s.mode === "pct" ? (
          <NumberField label="Hike" value={s.pct} onChange={(pct) => set({ pct })} suffix="%" max={1000} />
        ) : (
          <NumberField label="New CTC a year" value={s.next} onChange={(next) => set({ next })} prefix="₹" placeholder="9 or 9,00,000" />
        )}
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={() => set({ mode: "pct", current: 600_000, pct: 30 })}>
            Try an example
          </button>
        </div>
      </form>

      <div className={`span-7 ${st.col}`}>
        <div className="tool-panel tool-panel--surface">
          <p className="sr-only" aria-live="polite">{ready && hand ? `New CTC ${inr(to)}, a ${pctText(pct)} hike. About ${inr(hand.after)} a month in hand.` : ""}</p>
          {!ready || !hand ? (
            <div className={st.empty}>
              <h2 className="t-card">Your new salary</h2>
              <p className="muted">Enter your current CTC to see the new CTC, the hike and the change in your in-hand pay.</p>
            </div>
          ) : (
            <>
              <table className={st.table}>
                <caption>
                  {pctText(pct)} hike
                  <span className={st.caption}>{inr(to - from)} more a year in CTC</span>
                </caption>
                <tbody>
                  <tr><th scope="row">Current CTC</th><td className="num">{inr(from)}</td></tr>
                  <tr className={st.from}><th scope="row">New CTC</th><td className="num">{inr(to)}</td></tr>
                  <tr><th scope="row">In hand now, a month</th><td className="num">{inr(hand.before)}</td></tr>
                  <tr className={st.from}><th scope="row">In hand after, a month</th><td className="num">{inr(hand.after)}</td></tr>
                  <tr><th scope="row">More in hand, a month</th><td className="num">{inr(hand.after - hand.before)}</td></tr>
                </tbody>
              </table>
              <div className="btn-row" style={{ marginTop: "var(--s-5)" }}>
                <button type="button" className="btn btn--primary" onClick={() => copy("h", text)}>
                  {copied === "h" ? "Copied" : copied === "failed:h" ? "Copy failed" : "Copy results"}
                </button>
              </div>
            </>
          )}
        </div>
        <div className={`tool-panel ${st.notes}`}>
          <p>In-hand pay is an estimate for FY 2026-27: new tax regime, basic pay at 40% of CTC, PF on full basic.</p>
          <p>
            <Link className="link" href="/tools/in-hand-salary-calculator/">Change these in the in-hand salary calculator</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
