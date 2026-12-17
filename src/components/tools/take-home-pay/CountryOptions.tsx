"use client";

import { PROVINCES, SG_CPF_2026, US_STATES, type PayState } from "@/lib/tools/take-home-pay";
import type { SgAgeBand } from "@/lib/tools/take-home-pay/singapore";
import { CheckField, ChoiceChips, NumberField, SelectField } from "./fields";

type Update = <K extends keyof PayState>(key: K, patch: Partial<PayState[K]>) => void;

/** The options that only apply to the selected country. */
export function CountryOptions({ s, update }: { s: PayState; update: Update }) {
  switch (s.country) {
    case "us":
      return (
        <>
          <SelectField
            label="State"
            value={s.us.state}
            options={US_STATES.map((x) => ({ value: x.id, label: x.name }))}
            onChange={(state) => update("us", { state })}
          />
          {s.us.state === "ny" && (
            <CheckField label="I live in New York City" checked={s.us.nyc} onChange={(nyc) => update("us", { nyc })} hint="Adds the NYC resident income tax." />
          )}
          {s.us.state === "flat" && (
            <NumberField
              label="State income tax rate"
              value={s.us.flatRate}
              onChange={(flatRate) => update("us", { flatRate })}
              suffix="% of pay"
              max={20}
              hint="Use your state's flat rate, or a rough average rate for a graduated state."
            />
          )}
        </>
      );
    case "uk":
      return (
        <>
          <ChoiceChips
            label="Where you live"
            value={s.uk.region}
            options={[
              { value: "ruk", label: "England, Wales or NI" },
              { value: "scotland", label: "Scotland" },
            ]}
            onChange={(region) => update("uk", { region })}
          />
          <SelectField
            label="Undergraduate student loan"
            value={s.uk.plan}
            options={[
              { value: "none", label: "No student loan" },
              { value: "plan1", label: "Plan 1 (started before Sept 2012, or Northern Ireland)" },
              { value: "plan2", label: "Plan 2 (England or Wales, Sept 2012 to July 2023)" },
              { value: "plan4", label: "Plan 4 (Scotland)" },
              { value: "plan5", label: "Plan 5 (England, from Aug 2023)" },
            ]}
            onChange={(plan) => update("uk", { plan })}
          />
          <CheckField label="I have a postgraduate loan" checked={s.uk.postgrad} onChange={(postgrad) => update("uk", { postgrad })} />
          <NumberField
            label="Workplace pension (your share)"
            value={s.uk.pensionPct}
            onChange={(pensionPct) => update("uk", { pensionPct })}
            suffix="% of salary"
            max={60}
            hint="Auto-enrolment is often 5%. Treated as taken before income tax; check your payslip."
          />
        </>
      );
    case "in":
      return (
        <>
          <ChoiceChips
            label="Your offer states"
            value={s.in.mode}
            options={[
              { value: "ctc", label: "CTC (cost to company)" },
              { value: "gross", label: "Gross salary" },
            ]}
            onChange={(mode) => update("in", { mode })}
          />
          <ChoiceChips
            label="Tax regime"
            value={s.in.regime}
            options={[
              { value: "new", label: "New regime (default)" },
              { value: "old", label: "Old regime" },
            ]}
            onChange={(regime) => update("in", { regime })}
          />
          <NumberField
            label={s.in.mode === "ctc" ? "Basic pay as % of CTC" : "Basic pay as % of gross"}
            value={s.in.basicPct}
            onChange={(basicPct) => update("in", { basicPct })}
            suffix="%"
            max={100}
            hint="Often 40 to 50%. Your offer letter's salary annexure shows it."
          />
          <SelectField
            label="Provident fund (EPF)"
            value={s.in.pf}
            options={[
              { value: "full", label: "12% of full basic pay" },
              { value: "capped", label: "12% of basic up to ₹25,000 a month" },
              { value: "none", label: "No PF" },
            ]}
            onChange={(pf) => update("in", { pf })}
          />
          {s.in.mode === "ctc" && (
            <>
              <CheckField label="CTC includes the employer's PF" checked={s.in.employerPfInCtc} onChange={(employerPfInCtc) => update("in", { employerPfInCtc })} />
              <CheckField
                label="CTC includes gratuity"
                checked={s.in.gratuityInCtc}
                onChange={(gratuityInCtc) => update("in", { gratuityInCtc })}
                hint="4.81% of basic, paid only if you stay, usually for five years."
              />
              <NumberField
                label="Variable or performance pay in the CTC"
                value={s.in.variable}
                onChange={(variable) => update("in", { variable })}
                prefix="₹"
                suffix="per year"
              />
              {s.in.variable > 0 && (
                <NumberField
                  label="Share of variable pay you expect"
                  value={s.in.variablePayoutPct}
                  onChange={(variablePayoutPct) => update("in", { variablePayoutPct })}
                  suffix="%"
                  max={200}
                />
              )}
              <NumberField
                label="Other employer costs in the CTC"
                value={s.in.otherBenefits}
                onChange={(otherBenefits) => update("in", { otherBenefits })}
                prefix="₹"
                suffix="per year"
                hint="Group insurance, meal cards and similar that are not paid to you."
              />
            </>
          )}
          <NumberField
            label="Professional tax"
            value={s.in.professionalTax}
            onChange={(professionalTax) => update("in", { professionalTax })}
            prefix="₹"
            suffix="per year"
            max={2500}
            hint="Up to ₹2,500 a year in most states; some, such as Delhi, charge none."
          />
          {s.in.regime === "old" && (
            <NumberField
              label="Other deductions (old regime)"
              value={s.in.otherDeductions}
              onChange={(otherDeductions) => update("in", { otherDeductions })}
              prefix="₹"
              suffix="per year"
              hint="HRA exemption, 80C beyond your PF (₹1.5 lakh cap in total), 80D health insurance."
            />
          )}
        </>
      );
    case "de":
      return (
        <>
          <SelectField
            label="Church tax"
            value={s.de.church}
            options={[
              { value: "none", label: "No church tax" },
              { value: "8", label: "8% (Bavaria, Baden-Württemberg)" },
              { value: "9", label: "9% (other states)" },
            ]}
            onChange={(church) => update("de", { church })}
          />
          <CheckField
            label="No children and aged 23 or over"
            checked={s.de.childless}
            onChange={(childless) => update("de", { childless })}
            hint="Adds the 0.6% care insurance surcharge."
          />
          <NumberField
            label="Health insurer's additional rate"
            value={s.de.healthAdditionalPct}
            onChange={(healthAdditionalPct) => update("de", { healthAdditionalPct })}
            suffix="%"
            max={6}
            hint="2.9% is the 2026 average; you pay half."
          />
        </>
      );
    case "ca":
      return (
        <SelectField
          label="Province"
          value={s.ca.province}
          options={PROVINCES.map((p) => ({ value: p.id, label: p.name }))}
          onChange={(province) => update("ca", { province })}
        />
      );
    case "au":
      return <CheckField label="I have a HELP (HECS) study loan" checked={s.au.help} onChange={(help) => update("au", { help })} />;
    case "sg":
      return (
        <>
          <SelectField
            label="Status"
            value={s.sg.status}
            options={[
              { value: "citizen", label: "Singapore citizen" },
              { value: "pr", label: "Permanent resident (third year onward)" },
              { value: "foreigner", label: "Foreigner on a work pass (no CPF)" },
            ]}
            onChange={(status) => update("sg", { status })}
          />
          <SelectField
            label="Age"
            value={s.sg.age}
            options={(Object.keys(SG_CPF_2026) as SgAgeBand[]).map((k) => ({ value: k, label: SG_CPF_2026[k].label }))}
            onChange={(age) => update("sg", { age })}
          />
        </>
      );
    case "ie":
      return <p className="t-small muted">Single person taxed as a PAYE employee. No other options needed.</p>;
  }
}
