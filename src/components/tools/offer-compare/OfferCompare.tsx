"use client";

import { useMemo } from "react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { CURRENCIES, formatMoney, formatPct } from "@/lib/text/money";
import { bestIndex, newOffer, valueOffer, type Offer, type OfferValue, type Settings } from "@/lib/tools/offer-compare/compare";
import { NumberField, SelectField, TextField, fieldStyles, useCopy } from "@/components/tools/take-home-pay/fields";
import st from "./offer-compare.module.css";

interface State {
  settings: Settings;
  offers: Offer[];
}

const DEFAULTS: State = {
  settings: { currency: "USD", equityWeightPct: 50 },
  offers: [newOffer("o1", "Offer A", "USD"), newOffer("o2", "Offer B", "USD")],
};

const EXAMPLE: State = {
  settings: { currency: "USD", equityWeightPct: 50 },
  offers: [
    {
      ...newOffer("o1", "Example: analyst, mid-size bank", "USD"),
      base: 72_000,
      signOn: 5_000,
      clawbackMonths: 12,
      bonusTargetPct: 10,
      bonusPayoutPct: 90,
      health: 6_000,
      transport: 1_200,
      learning: 1_000,
      relocation: 3_000,
      officeDays: 3,
      commuteMinutes: 50,
      notice: "2 weeks",
      growth: "Rotational programme, two teams in the first year.",
    },
    {
      ...newOffer("o2", "Example: engineer, start-up", "USD"),
      base: 80_000,
      equityAnnual: 15_000,
      health: 4_000,
      wfh: 600,
      colIndex: 115,
      officeDays: 5,
      commuteMinutes: 90,
      notice: "30 days",
      growth: "Small team, broad ownership; equity value is uncertain.",
    },
  ],
};

type MetricKey = keyof Pick<
  OfferValue,
  "firstYear" | "steadyState" | "adjusted" | "monthlyBase" | "monthlyCash" | "perHour" | "perHourWithCommute" | "oneTime"
>;

const METRICS: { key: MetricKey; label: string; hint?: string; digits?: number }[] = [
  { key: "firstYear", label: "First-year value", hint: "Steady-state value plus sign-on and relocation" },
  { key: "steadyState", label: "Yearly value from year two", hint: "Base, expected bonus, counted equity and benefits" },
  { key: "adjusted", label: "Adjusted for cost of living", hint: "Yearly value × 100 ÷ location index" },
  { key: "monthlyBase", label: "Monthly base pay (before tax)" },
  { key: "monthlyCash", label: "Monthly cash with expected bonus" },
  { key: "perHour", label: "Value per hour worked", digits: 2 },
  { key: "perHourWithCommute", label: "Per hour, counting the commute", digits: 2 },
  { key: "oneTime", label: "One-time pay (sign-on, relocation)" },
];

function withDefaults(saved: Partial<State> | null | undefined): State {
  const s = saved ?? {};
  const offers = Array.isArray(s.offers) && s.offers.length >= 2 ? s.offers.slice(0, 3) : DEFAULTS.offers;
  return {
    settings: { ...DEFAULTS.settings, ...s.settings },
    offers: offers.map((o, i) => ({ ...newOffer(o.id ?? `o${i + 1}`, `Offer ${"ABC"[i]}`, DEFAULTS.settings.currency), ...o })),
  };
}

export function OfferCompare() {
  const [saved, setSaved] = useLocalStorage<State>("offer-compare:v1", DEFAULTS);
  const s = useMemo(() => withDefaults(saved), [saved]);
  const [copied, copy] = useCopy();

  const setSettings = (patch: Partial<Settings>) => setSaved((p) => {
    const w = withDefaults(p);
    return { ...w, settings: { ...w.settings, ...patch } };
  });
  const setOffer = (id: string, patch: Partial<Offer>) => setSaved((p) => {
    const w = withDefaults(p);
    return { ...w, offers: w.offers.map((o) => (o.id === id ? { ...o, ...patch } : o)) };
  });
  const addOffer = () => setSaved((p) => {
    const w = withDefaults(p);
    if (w.offers.length >= 3) return w;
    return { ...w, offers: [...w.offers, newOffer(`o${Date.now()}`, "Offer C", w.settings.currency)] };
  });
  const removeOffer = (id: string) => setSaved((p) => {
    const w = withDefaults(p);
    if (w.offers.length <= 2) return w;
    return { ...w, offers: w.offers.filter((o) => o.id !== id) };
  });
  const clearAll = () => setSaved({ ...DEFAULTS, settings: s.settings });

  const values = useMemo(() => s.offers.map((o) => valueOffer(o, s.settings)), [s]);
  const cur = s.settings.currency;
  const money = (x: number, digits = 0) => formatMoney(x, cur, { digits });
  const hasData = values.some((v) => v.steadyState > 0);
  const label = (v: OfferValue, i: number) => v.name.trim() || `Offer ${"ABC"[i]}`;

  const summary = (() => {
    const lines: string[] = [`Offer comparison (values in ${cur}, equity counted at ${s.settings.equityWeightPct}%)`, ""];
    values.forEach((v, i) => {
      const o = s.offers[i];
      lines.push(label(v, i));
      lines.push(`  First-year value: ${money(v.firstYear)}`);
      lines.push(`  Yearly value from year two: ${money(v.steadyState)}`);
      if (o.colIndex !== 100) lines.push(`  Adjusted for cost of living (index ${o.colIndex}): ${money(v.adjusted)}`);
      lines.push(`  Monthly base: ${money(v.monthlyBase)}; with expected bonus: ${money(v.monthlyCash)}`);
      lines.push(`  Per hour worked: ${money(v.perHour, 2)}; counting commute: ${money(v.perHourWithCommute, 2)}`);
      lines.push(`  Non-cash share: ${formatPct(v.nonCashShare)}`);
      if (o.signOn > 0 && o.clawbackMonths > 0) lines.push(`  Sign-on bonus repayable if you leave within ${o.clawbackMonths} months`);
      if (o.notice.trim()) lines.push(`  Notice period: ${o.notice.trim()}`);
      if (o.bond.trim()) lines.push(`  Bond or lock-in: ${o.bond.trim()}`);
      if (o.growth.trim()) lines.push(`  Growth notes: ${o.growth.trim()}`);
      lines.push("");
    });
    lines.push("Values are before tax. Made with FirstJobKit's offer comparison.");
    return lines.join("\n");
  })();

  return (
    <div className={st.root}>
      <div className={`tool-panel ${st.settings}`}>
        <SelectField
          label="Compare in"
          value={cur}
          options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code}: ${c.name}` }))}
          onChange={(currency) => setSettings({ currency })}
          hint="Offers in another currency ask for an exchange rate."
        />
        <div className="field">
          <label htmlFor="oc-equity">Count equity at {s.settings.equityWeightPct}% of its value</label>
          <input
            id="oc-equity"
            className={fieldStyles.range}
            type="range"
            min={0}
            max={100}
            step={5}
            value={s.settings.equityWeightPct}
            onChange={(e) => setSettings({ equityWeightPct: Number(e.target.value) })}
            aria-describedby="oc-equity-hint"
          />
          <p id="oc-equity-hint" className={fieldStyles.hint}>
            Start-up equity is often worth far less than its paper value; public-company RSUs are closer to cash.
          </p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={() => setSaved(EXAMPLE)}>
            Try an example
          </button>
          {s.offers.length < 3 && (
            <button type="button" className="btn btn--secondary" onClick={addOffer}>
              Add a third offer
            </button>
          )}
          <button type="button" className="btn btn--secondary" onClick={clearAll}>
            Clear offers
          </button>
        </div>
      </div>

      <div className={`${st.offers} ${s.offers.length === 3 ? st.three : ""}`}>
        {s.offers.map((o, i) => (
          <OfferCard
            key={o.id}
            offer={o}
            index={i}
            compareCurrency={cur}
            onChange={(patch) => setOffer(o.id, patch)}
            onRemove={s.offers.length > 2 ? () => removeOffer(o.id) : undefined}
          />
        ))}
      </div>

      <div className="tool-panel tool-panel--surface">
        <h2 className="t-card" id="oc-result-h">
          Side by side
        </h2>
        {!hasData ? (
          <p className="muted" style={{ marginTop: "var(--s-3)" }}>
            Enter at least a base salary for each offer to compare them.
          </p>
        ) : (
          <>
            <p className="sr-only" aria-live="polite">
              {values.map((v, i) => `${label(v, i)}: ${money(v.steadyState)} a year.`).join(" ")}
            </p>
            <div className={st.tableWrap}>
              <table className={st.table} aria-labelledby="oc-result-h">
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">Measure</span>
                    </th>
                    {values.map((v, i) => (
                      <th scope="col" key={v.id}>
                        {label(v, i)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {METRICS.map((m) => {
                    const nums = values.map((v) => v[m.key]);
                    const best = bestIndex(nums);
                    const show = m.key !== "adjusted" || s.offers.some((o) => o.colIndex !== 100);
                    if (!show) return null;
                    return (
                      <tr key={m.key}>
                        <th scope="row">
                          {m.label}
                          {m.hint && <span className={st.rowHint}>{m.hint}</span>}
                        </th>
                        {nums.map((x, i) => (
                          <td key={values[i].id} className={i === best && values.length > 1 ? st.best : undefined}>
                            <span className="num">{money(x, m.digits ?? 0)}</span>
                            {i === best && values.length > 1 ? (
                              <span className={st.delta}>Highest</span>
                            ) : best >= 0 && Number.isFinite(x) ? (
                              <span className={st.delta}>{money(x - nums[best], m.digits ?? 0)} vs highest</span>
                            ) : null}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  <tr>
                    <th scope="row">
                      Non-cash share
                      <span className={st.rowHint}>Counted equity and benefits</span>
                    </th>
                    {values.map((v) => (
                      <td key={v.id}>
                        <span className="num">{formatPct(v.nonCashShare)}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Commute</th>
                    {values.map((v) => (
                      <td key={v.id}>
                        <span className="num">{v.commuteHoursPerWeek.toFixed(1).replace(/\.0$/, "")} h a week</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Terms to check</th>
                    {s.offers.map((o) => (
                      <td key={o.id} className={st.text}>
                        <TermsList o={o} />
                      </td>
                    ))}
                  </tr>
                  {s.offers.some((o) => o.growth.trim()) && (
                    <tr>
                      <th scope="row">Growth notes</th>
                      {s.offers.map((o) => (
                        <td key={o.id} className={st.text}>
                          {o.growth.trim() || <span className="muted">None</span>}
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="t-small muted" style={{ marginTop: "var(--s-4)" }}>
              All values are before tax and in {cur}. The highest number is not always the best offer: weigh the team, what
              you will learn, the terms and how sure the bonus and equity are.
            </p>
            <div className="btn-row" style={{ marginTop: "var(--s-5)" }}>
              <button type="button" className="btn btn--primary" onClick={() => copy("summary", summary)}>
                {copied === "summary" ? "Copied" : copied === "failed:summary" ? "Copy failed" : "Copy comparison"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TermsList({ o }: { o: Offer }) {
  const items: string[] = [];
  if (o.signOn > 0 && o.clawbackMonths > 0) items.push(`Sign-on repayable if you leave within ${o.clawbackMonths} months`);
  if (o.notice.trim()) items.push(`Notice: ${o.notice.trim()}`);
  if (o.bond.trim()) items.push(`Bond: ${o.bond.trim()}`);
  if (o.bonusTargetPct > 0 && o.bonusPayoutPct < 100) items.push(`Bonus counted at ${o.bonusPayoutPct}% of target`);
  if (!items.length) return <span className="muted">None entered</span>;
  return (
    <ul className={st.terms}>
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

function OfferCard({
  offer: o,
  index,
  compareCurrency,
  onChange,
  onRemove,
}: {
  offer: Offer;
  index: number;
  compareCurrency: string;
  onChange: (p: Partial<Offer>) => void;
  onRemove?: () => void;
}) {
  const sym = o.currency;
  const year = `${sym} / year`;
  const title = o.name.trim() || `Offer ${"ABC"[index]}`;
  return (
    <div className={`tool-panel ${st.card}`} role="group" aria-label={title}>
      <div className={st.cardHead}>
        <h2 className="t-card">{title}</h2>
        {onRemove && (
          <button type="button" className={`btn btn--secondary btn--sm ${st.remove}`} onClick={onRemove}>
            Remove offer
          </button>
        )}
      </div>
      <TextField label="Company and role" value={o.name} onChange={(name) => onChange({ name })} placeholder={`Offer ${"ABC"[index]}`} />
      <div className={st.pair}>
        <SelectField
          label="Currency"
          value={o.currency}
          options={CURRENCIES.map((c) => ({ value: c.code, label: c.code }))}
          onChange={(currency) => onChange({ currency })}
        />
        {o.currency !== compareCurrency ? (
          <NumberField
            label={`1 ${o.currency} in ${compareCurrency}`}
            value={o.fxRate}
            onChange={(fxRate) => onChange({ fxRate })}
            hint="Type today's rate; nothing is fetched."
          />
        ) : (
          <div />
        )}
      </div>
      <NumberField label="Base salary" value={o.base} onChange={(base) => onChange({ base })} suffix={year} />

      <fieldset className={st.group}>
        <legend>Bonus and equity</legend>
        <div className={st.pair}>
          <NumberField label="Sign-on bonus" value={o.signOn} onChange={(signOn) => onChange({ signOn })} suffix={sym} />
          <NumberField
            label="Repay if you leave within"
            value={o.clawbackMonths}
            onChange={(clawbackMonths) => onChange({ clawbackMonths })}
            suffix="months"
            max={60}
          />
        </div>
        <div className={st.pair}>
          <NumberField
            label="Annual bonus target"
            value={o.bonusTargetPct}
            onChange={(bonusTargetPct) => onChange({ bonusTargetPct })}
            suffix="% of base"
            max={200}
          />
          <NumberField
            label="Expected payout"
            value={o.bonusPayoutPct}
            onChange={(bonusPayoutPct) => onChange({ bonusPayoutPct })}
            suffix="% of target"
            max={300}
          />
        </div>
        <NumberField
          label="Equity or RSUs vesting each year"
          value={o.equityAnnual}
          onChange={(equityAnnual) => onChange({ equityAnnual })}
          suffix={year}
          hint="Total grant value ÷ vesting years, at today's price."
        />
      </fieldset>

      <details className={st.more}>
        <summary>Benefits and allowances</summary>
        <div className={st.moreBody}>
          <p className={fieldStyles.hint}>Yearly value to you; leave at 0 if it would not save you money.</p>
          <div className={st.pair}>
            <NumberField label="Health cover" value={o.health} onChange={(health) => onChange({ health })} suffix={year} />
            <NumberField label="Meals" value={o.meals} onChange={(meals) => onChange({ meals })} suffix={year} />
            <NumberField label="Transport" value={o.transport} onChange={(transport) => onChange({ transport })} suffix={year} />
            <NumberField label="Work-from-home allowance" value={o.wfh} onChange={(wfh) => onChange({ wfh })} suffix={year} />
            <NumberField label="Learning budget" value={o.learning} onChange={(learning) => onChange({ learning })} suffix={year} />
            <NumberField label="Relocation (one-time)" value={o.relocation} onChange={(relocation) => onChange({ relocation })} suffix={sym} />
          </div>
        </div>
      </details>

      <details className={st.more}>
        <summary>Location and time</summary>
        <div className={st.moreBody}>
          <NumberField
            label="Cost of living index"
            value={o.colIndex}
            onChange={(colIndex) => onChange({ colIndex })}
            max={1000}
            hint="100 = same city or your reference city. Use 120 for a city about 20% more expensive."
          />
          <div className={st.pair}>
            <NumberField label="Working hours" value={o.hoursPerWeek} onChange={(hoursPerWeek) => onChange({ hoursPerWeek })} suffix="h / week" max={100} />
            <NumberField label="Office days" value={o.officeDays} onChange={(officeDays) => onChange({ officeDays })} suffix="/ week" max={7} />
          </div>
          <NumberField
            label="Commute, there and back"
            value={o.commuteMinutes}
            onChange={(commuteMinutes) => onChange({ commuteMinutes })}
            suffix="min / day"
            max={600}
          />
        </div>
      </details>

      <details className={st.more}>
        <summary>Terms and growth notes</summary>
        <div className={st.moreBody}>
          <TextField label="Notice period" value={o.notice} onChange={(notice) => onChange({ notice })} placeholder="30 days" />
          <TextField
            label="Bond or lock-in"
            value={o.bond}
            onChange={(bond) => onChange({ bond })}
            placeholder="None, or for example: 1 year, repay training costs if you leave"
          />
          <TextField
            label="Growth notes"
            value={o.growth}
            onChange={(growth) => onChange({ growth })}
            multiline
            rows={3}
            placeholder="Team, mentor, what you would learn, promotion timeline"
          />
        </div>
      </details>
    </div>
  );
}
