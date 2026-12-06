/**
 * Germany: annual income tax for an employee in tax class I (single, no children unless stated),
 * solidarity surcharge, optional church tax and the employee share of the social contributions
 * (health with the average additional rate, long-term care, pension, unemployment).
 *
 * Tax year 2026. Income tax tariff: §32a EStG as amended for 2026 (Bundesministerium der Finanzen,
 * BMF). Solidarity surcharge exemption limit 2026 (SolZG). Contribution ceilings 2026
 * (Sozialversicherungsrechengrößen-Verordnung 2026) and the average additional health rate 2026
 * (Bundesministerium für Gesundheit, BMG).
 */
import type { Calc, Line } from "./types";

export const DE_TAX_YEAR = "2026";
export const DE_SOURCES = "BMF (§32a EStG tariff 2026, SolZG), BMAS and BMG (2026 contribution ceilings and rates)";

export const DE_2026 = {
  /** Arbeitnehmer-Pauschbetrag (work expenses allowance) */
  workAllowance: 1_230,
  /** Sonderausgaben-Pauschbetrag */
  specialExpenses: 36,
  basicAllowance: 12_348,
  zone2Upper: 17_799,
  zone3Upper: 69_878,
  zone4Upper: 277_825,
  soliRate: 0.055,
  /** no solidarity surcharge while income tax is at or below this; 11.9% of the excess above it in the phase-in */
  soliExemptTax: 20_350,
  soliPhaseInRate: 0.119,
  /** pension and unemployment insurance ceiling (annual, Germany-wide since 2025) */
  pensionCeiling: 101_400,
  /** health and care insurance ceiling (annual) */
  healthCeiling: 69_750,
  pensionRate: 0.093,
  unemploymentRate: 0.013,
  /** general health rate, employee half (7.3%); 7.0% of it is deductible (the sick-pay part is not) */
  healthRate: 0.073,
  healthDeductibleRate: 0.07,
  /** average additional health contribution 2026, split half and half */
  averageAdditionalHealth: 2.9,
  careRate: 0.018,
  /** extra care contribution for people aged 23+ without children */
  childlessCareSurcharge: 0.006,
  /** monthly pay up to this is in the transition zone (Übergangsbereich) with lower employee contributions */
  transitionZoneMonthly: 2_000,
};

/** Income tax under §32a EStG (2026 tariff) for a taxable income, both rounded down to whole euros. */
export function germanIncomeTax(taxableIncome: number): number {
  const t = DE_2026;
  const x = Math.floor(Math.max(0, taxableIncome));
  let tax: number;
  if (x <= t.basicAllowance) tax = 0;
  else if (x <= t.zone2Upper) {
    const y = (x - t.basicAllowance) / 10_000;
    tax = (914.51 * y + 1_400) * y;
  } else if (x <= t.zone3Upper) {
    const z = (x - t.zone2Upper) / 10_000;
    tax = (173.1 * z + 2_397) * z + 1_034.87;
  } else if (x <= t.zone4Upper) tax = 0.42 * x - 11_135.63;
  else tax = 0.45 * x - 19_470.38;
  return Math.floor(tax);
}

export interface GermanyInput {
  gross: number;
  /** church tax rate: 8% in Bavaria and Baden-Württemberg, 9% elsewhere */
  church: "none" | "8" | "9";
  /** aged 23+ without children: pays the extra care contribution */
  childless: boolean;
  /** your health insurer's additional rate, % (defaults to the 2026 average) */
  healthAdditionalPct?: number;
}

export function calcGermany(input: GermanyInput): Calc {
  const gross = Math.max(0, input.gross);
  const t = DE_2026;
  const notes: string[] = [];
  const add = (input.healthAdditionalPct ?? t.averageAdditionalHealth) / 100;

  const pensionBase = Math.min(gross, t.pensionCeiling);
  const healthBase = Math.min(gross, t.healthCeiling);
  const pension = pensionBase * t.pensionRate;
  const unemployment = pensionBase * t.unemploymentRate;
  const health = healthBase * (t.healthRate + add / 2);
  const careRate = t.careRate + (input.childless ? t.childlessCareSurcharge : 0);
  const care = healthBase * careRate;

  // Deductible provision expenses in the annual assessment: pension in full, basic health and care.
  const deductibleHealth = healthBase * (t.healthDeductibleRate + add / 2);
  const taxable = gross - t.workAllowance - t.specialExpenses - pension - deductibleHealth - care;
  const incomeTax = germanIncomeTax(taxable);

  const soli = incomeTax <= t.soliExemptTax ? 0 : Math.min(incomeTax * t.soliRate, (incomeTax - t.soliExemptTax) * t.soliPhaseInRate);
  const church = input.church === "none" ? 0 : incomeTax * (Number(input.church) / 100);

  const lines: Line[] = [
    { label: "Income tax (Lohnsteuer)", amount: incomeTax, kind: "tax" },
    { label: "Solidarity surcharge", amount: soli, kind: "tax" },
    { label: "Church tax", amount: church, kind: "tax" },
    { label: "Health insurance", amount: health, kind: "social" },
    { label: "Long-term care insurance", amount: care, kind: "social" },
    { label: "Pension insurance", amount: pension, kind: "social" },
    { label: "Unemployment insurance", amount: unemployment, kind: "social" },
  ];

  if (gross > 0 && gross / 12 <= t.transitionZoneMonthly) {
    notes.push("Pay up to €2,000 a month falls in the transition zone (Übergangsbereich), where employee contributions are lower than shown here.");
  }

  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return { gross, lines, net, notes };
}
