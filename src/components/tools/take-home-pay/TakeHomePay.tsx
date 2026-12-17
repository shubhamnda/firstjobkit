"use client";

import { useMemo } from "react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { formatMoney, formatPct } from "@/lib/text/money";
import {
  COUNTRIES,
  DEFAULT_STATE,
  countryById,
  effectiveRate,
  marginalRate,
  runCountry,
  type CountryId,
  type CountryMeta,
  type LineKind,
  type PayState,
  type Result,
} from "@/lib/tools/take-home-pay";
import { CountryOptions } from "./CountryOptions";
import { ChoiceChips, NumberField, SelectField, useCopy } from "./fields";
import st from "./take-home-pay.module.css";

/** Saved state from an older visit may miss keys; fill them from the defaults. */
function fillDefaults(saved: Partial<PayState> | null | undefined): PayState {
  const s = saved ?? {};
  return {
    ...DEFAULT_STATE,
    ...s,
    amounts: { ...(s.amounts ?? {}) },
    us: { ...DEFAULT_STATE.us, ...s.us },
    uk: { ...DEFAULT_STATE.uk, ...s.uk },
    in: { ...DEFAULT_STATE.in, ...s.in },
    de: { ...DEFAULT_STATE.de, ...s.de },
    ca: { ...DEFAULT_STATE.ca, ...s.ca },
    au: { ...DEFAULT_STATE.au, ...s.au },
    sg: { ...DEFAULT_STATE.sg, ...s.sg },
    country: COUNTRIES.some((c) => c.id === s.country) ? (s.country as CountryId) : DEFAULT_STATE.country,
  };
}

const KIND_LABEL: Record<LineKind | "net", string> = {
  net: "Take-home pay",
  tax: "Income taxes",
  social: "Social contributions",
  saving: "Retirement savings (still yours)",
  loan: "Student loan repayments",
};
const KIND_ORDER: (LineKind | "net")[] = ["net", "tax", "social", "saving", "loan"];

/**
 * `lockCountry` pins the calculator to one country and hides the country picker, for a page about
 * one country's pay (the India in-hand salary page). Other countries' saved amounts are kept.
 */
export function TakeHomePay({ lockCountry }: { lockCountry?: CountryId } = {}) {
  const [saved, setSaved, loaded] = useLocalStorage<PayState>("take-home-pay:v1", DEFAULT_STATE);
  const withDefaults = (x: Partial<PayState> | null | undefined): PayState => {
    const d = fillDefaults(x);
    return lockCountry ? { ...d, country: lockCountry } : d;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const s = useMemo(() => withDefaults(saved), [saved, lockCountry]);
  const meta = countryById(s.country);
  const amount = s.amounts[s.country] ?? 0;
  const annual = s.period === "month" ? amount * 12 : amount;

  const set = (patch: Partial<PayState>) => setSaved((prev) => ({ ...withDefaults(prev), ...patch }));
  const update = <K extends keyof PayState>(key: K, patch: Partial<PayState[K]>) =>
    setSaved((prev) => {
      const p = withDefaults(prev);
      return { ...p, [key]: { ...(p[key] as object), ...(patch as object) } };
    });
  const setAmount = (n: number) => setSaved((prev) => {
    const p = withDefaults(prev);
    return { ...p, amounts: { ...p.amounts, [p.country]: n } };
  });

  const result = useMemo(() => (annual > 0 ? runCountry(s, annual) : null), [s, annual]);
  const marginal = useMemo(() => (annual > 0 ? marginalRate(s, annual) : 0), [s, annual]);

  const loadExample = () => setSaved((prev) => {
    const p = withDefaults(prev);
    return { ...p, period: "year", amounts: { ...p.amounts, [p.country]: countryById(p.country).example } };
  });

  const amountLabel =
    s.country === "in" && s.in.mode === "ctc" ? "CTC (cost to company)" : "Gross salary (before tax)";

  return (
    <div className="grid" style={{ rowGap: "var(--s-5)" }}>
      <div className={`span-5 ${st.col}`}>
        <form className={`tool-panel ${st.form}`} onSubmit={(e) => e.preventDefault()} aria-labelledby="thp-form-h">
          <div className={st.formHead}>
            <h2 id="thp-form-h" className="t-card">Your pay</h2>
          </div>
          {!lockCountry && (
            <SelectField
              label="Country"
              value={s.country}
              options={COUNTRIES.map((c) => ({ value: c.id, label: c.name }))}
              onChange={(country) => set({ country })}
            />
          )}
          <ChoiceChips
            label="I'm entering pay"
            value={s.period}
            options={[
              { value: "year", label: "Per year" },
              { value: "month", label: "Per month" },
            ]}
            onChange={(period) => set({ period })}
          />
          <NumberField
            key={`${s.country}-${loaded ? "ready" : "init"}`}
            label={amountLabel}
            value={amount}
            onChange={setAmount}
            suffix={`${meta.currency} / ${s.period === "month" ? "month" : "year"}`}
            placeholder={s.period === "month" ? String(Math.round(meta.example / 12)) : String(meta.example)}
            hint={
              s.country === "in"
                ? "You can type 12 LPA, 12 lakh or 12,00,000."
                : s.country === "us"
                  ? "Salary only; 401(k) and health premiums are not deducted."
                  : undefined
            }
          />
          <fieldset className={st.options}>
            <legend>{meta.name} options</legend>
            <CountryOptions s={s} update={update} />
          </fieldset>
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={loadExample}>
              Try an example
            </button>
          </div>
        </form>
      </div>

      <div className={`span-7 ${st.col}`}>
        {result ? (
          <Results result={result} meta={meta} marginal={marginal} s={s} />
        ) : (
          <div className={`tool-panel tool-panel--surface ${st.empty}`}>
            <h2 className="t-card">Take-home pay</h2>
            <p className="muted">
              Enter a salary to see what reaches your bank account each month, where the rest goes, and your tax rates.
            </p>
            <button type="button" className="btn btn--primary" onClick={loadExample}>
              Show an example for {meta.name}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Results({ result, meta, marginal, s }: { result: Result; meta: CountryMeta; marginal: number; s: PayState }) {
  const [copied, copy] = useCopy();
  const money = (n: number) => formatMoney(n, meta.currency, { locale: meta.locale });
  const gross = result.gross;
  const net = result.net;
  const lines = result.lines.filter((l) => l.amount > 0.005);
  const eff = effectiveRate(result);

  const byKind = KIND_ORDER.map((k) => ({
    kind: k,
    amount: k === "net" ? Math.max(0, net) : lines.filter((l) => l.kind === k).reduce((a, l) => a + l.amount, 0),
  })).filter((x) => x.amount > 0);
  const share = (n: number) => (gross > 0 ? n / gross : 0);
  const barLabel = `Where your gross pay goes: ${byKind.map((b) => `${KIND_LABEL[b.kind]} ${formatPct(share(b.amount))}`).join(", ")}.`;

  const summaryText = [
    `Take-home pay estimate: ${meta.name} (${meta.taxYear})`,
    `Gross pay: ${money(gross)} a year (${money(gross / 12)} a month)`,
    ...lines.map((l) => `${l.label}: ${money(l.amount)} a year (${money(l.amount / 12)} a month)`),
    `Take-home pay: ${money(net)} a year (${money(net / 12)} a month)`,
    `Effective rate ${formatPct(eff)}, marginal rate ${formatPct(marginal)} (tax and social contributions)`,
    `Estimate only. Sources: ${meta.sources}. Made with FirstJobKit's take-home pay calculator.`,
  ].join("\n");

  const b = result.breakdown;
  const showCtc = s.country === "in" && s.in.mode === "ctc" && b;
  // monthly in-hand without the variable pay, for India CTC offers with a variable component
  const fixedOnly = useMemo(() => {
    if (!(s.country === "in" && s.in.mode === "ctc" && s.in.variable > 0 && b)) return null;
    const r = runCountry({ ...s, in: { ...s.in, variablePayoutPct: 0 } }, b.ctc);
    return r.net / 12;
  }, [s, b]);

  return (
    <>
      <div className={`tool-panel tool-panel--surface ${st.summary}`}>
        <p className="sr-only" aria-live="polite">
          Estimated take-home pay {money(net / 12)} a month, {money(net)} a year.
        </p>
        <div>
          <h2 className="t-label muted">Estimated take-home pay</h2>
          <div className={st.headline}>
            <span className="t-stat num">{money(net / 12)}</span>
            <span className={st.per}>a month</span>
          </div>
          <p className="num" style={{ marginTop: "var(--s-1)" }}>
            {money(net)} a year
          </p>
        </div>
        <dl className={st.stats}>
          <div>
            <dt>Effective rate</dt>
            <dd>{formatPct(eff)}</dd>
          </div>
          <div>
            <dt>Marginal rate</dt>
            <dd>{formatPct(marginal)}</dd>
          </div>
          <div>
            <dt>Gross per month</dt>
            <dd>{money(gross / 12)}</dd>
          </div>
        </dl>
        <div className="stack-4">
          <div className={st.bar} role="img" aria-label={barLabel}>
            {byKind.map((x) => (
              <span key={x.kind} className={`${st.seg} ${st[x.kind]}`} style={{ width: `${share(x.amount) * 100}%` }} />
            ))}
          </div>
          <ul className={st.legend}>
            {byKind.map((x) => (
              <li key={x.kind}>
                <span className={`${st.swatch} ${st[x.kind]}`} aria-hidden="true" />
                <span>{KIND_LABEL[x.kind]}</span>
                <span className="num">{formatPct(share(x.amount))}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="t-small muted">
          Effective rate: income taxes and social contributions as a share of gross pay. Marginal rate: how much of your next
          raise would go to them.
        </p>
      </div>

      <div className="tool-panel">
        <div className={st.tableWrap}>
          <table className={st.table}>
            <caption>Breakdown</caption>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Per year</th>
                <th scope="col">Per month</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Gross pay</th>
                <td>{money(gross)}</td>
                <td>{money(gross / 12)}</td>
              </tr>
              {lines.map((l) => (
                <tr key={l.label}>
                  <th scope="row">{l.label}</th>
                  <td>−{money(l.amount)}</td>
                  <td>−{money(l.amount / 12)}</td>
                </tr>
              ))}
              <tr className={st.total}>
                <th scope="row">Take-home pay</th>
                <td>{money(net)}</td>
                <td>{money(net / 12)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {showCtc && b && (
        <div className="tool-panel">
          <div className={st.tableWrap}>
            <table className={st.table}>
              <caption>From CTC to gross salary</caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Per year</th>
                  <th scope="col">Per month</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">CTC</th>
                  <td>{money(b.ctc)}</td>
                  <td>{money(b.ctc / 12)}</td>
                </tr>
                <tr className={st.sub}>
                  <th scope="row">Basic pay (part of gross)</th>
                  <td>{money(b.basic)}</td>
                  <td>{money(b.basic / 12)}</td>
                </tr>
                {b.employerPf > 0 && (
                  <tr>
                    <th scope="row">Employer PF (goes to your PF account)</th>
                    <td>−{money(b.employerPf)}</td>
                    <td>−{money(b.employerPf / 12)}</td>
                  </tr>
                )}
                {b.gratuity > 0 && (
                  <tr>
                    <th scope="row">Gratuity (usually paid after five years)</th>
                    <td>−{money(b.gratuity)}</td>
                    <td>−{money(b.gratuity / 12)}</td>
                  </tr>
                )}
                {b.otherBenefits > 0 && (
                  <tr>
                    <th scope="row">Other employer costs</th>
                    <td>−{money(b.otherBenefits)}</td>
                    <td>−{money(b.otherBenefits / 12)}</td>
                  </tr>
                )}
                {b.variableTarget > 0 && (
                  <>
                    <tr>
                      <th scope="row">Variable pay at target</th>
                      <td>−{money(b.variableTarget)}</td>
                      <td>−{money(b.variableTarget / 12)}</td>
                    </tr>
                    <tr className={st.total}>
                      <th scope="row">Fixed gross salary</th>
                      <td>{money(b.fixedGross)}</td>
                      <td>{money(b.fixedGross / 12)}</td>
                    </tr>
                    <tr>
                      <th scope="row">Variable pay you expect</th>
                      <td>+{money(b.variableExpected)}</td>
                      <td>+{money(b.variableExpected / 12)}</td>
                    </tr>
                  </>
                )}
                <tr className={st.total}>
                  <th scope="row">Gross salary</th>
                  <td>{money(b.gross)}</td>
                  <td>{money(b.gross / 12)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {fixedOnly != null && (
            <p className="t-small" style={{ marginTop: "var(--s-4)" }}>
              Variable pay is usually paid once or twice a year. In a month without it, expect about{" "}
              <strong className="num">{money(fixedOnly)}</strong> in hand.
            </p>
          )}
        </div>
      )}

      <div className={`tool-panel ${st.notes}`}>
        <p>
          <strong>This is an estimate.</strong> It assumes a single person with no dependants, standard deductions and a salary as
          the only income. Your payslip can differ with benefits, bonuses, how your employer spreads withholding, and rules not
          covered here.
        </p>
        <p>
          <strong>Tax year:</strong> {meta.taxYear}. <strong>Sources:</strong> {meta.sources}.
        </p>
        {result.notes.map((n) => (
          <p key={n}>{n}</p>
        ))}
        <div className={`btn-row ${st.noPrint}`} style={{ marginTop: "var(--s-3)" }}>
          <button type="button" className="btn btn--primary" onClick={() => copy("summary", summaryText)}>
            {copied === "summary" ? "Copied" : copied === "failed:summary" ? "Copy failed: select the table instead" : "Copy breakdown"}
          </button>
        </div>
      </div>
    </>
  );
}
