/**
 * Australia: resident individual income tax, low income tax offset (LITO), Medicare levy and optional
 * HELP (HECS) study loan repayments. Salary only; employer superannuation is paid on top of salary,
 * so it is not deducted here.
 *
 * Income tax rates: 2026-27 (the 16% rate falls to 15% from 1 July 2026, as legislated in 2025).
 * Medicare levy low-income threshold and HELP repayment thresholds: 2025-26 figures (the latest we are
 * sure of; they are indexed each year). Source: Australian Taxation Office (ATO).
 */
import type { Bands, Calc, Line } from "./types";

export const AU_TAX_YEAR = "2026-27 tax rates; 2025-26 Medicare levy and HELP thresholds";
export const AU_SOURCES = "Australian Taxation Office (ATO)";

function bandTax(income: number, bands: Bands): number {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of bands) {
    if (income <= lower) break;
    tax += (Math.min(income, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

export const AU_2026 = {
  bands: [
    [18_200, 0],
    [45_000, 0.15],
    [135_000, 0.3],
    [190_000, 0.37],
    [Infinity, 0.45],
  ] as Bands,
  medicareRate: 0.02,
  /** singles: no levy up to this income, then 10c per dollar above it until the full 2% applies */
  medicareLowThreshold: 27_222,
  medicarePhaseInRate: 0.1,
};

/** Low income tax offset: $700, less 5c per $ above $37,500, then 1.5c per $ above $45,000. */
export function lito(income: number): number {
  if (income <= 37_500) return 700;
  if (income <= 45_000) return 700 - (income - 37_500) * 0.05;
  return Math.max(0, 325 - (income - 45_000) * 0.015);
}

/** HELP repayment, 2025-26 marginal system: 15% above $67,000, 17% above $125,000, 10% of all income above $179,285. */
export function helpRepayment(income: number): number {
  if (income <= 67_000) return 0;
  if (income <= 125_000) return (income - 67_000) * 0.15;
  if (income <= 179_285) return 8_700 + (income - 125_000) * 0.17;
  return income * 0.1;
}

export interface AustraliaInput {
  gross: number;
  help: boolean;
}

export function calcAustralia(input: AustraliaInput): Calc {
  const gross = Math.max(0, input.gross);
  const a = AU_2026;
  const incomeTax = Math.max(0, bandTax(gross, a.bands) - lito(gross));
  const medicare = gross <= a.medicareLowThreshold ? 0 : Math.min(gross * a.medicareRate, (gross - a.medicareLowThreshold) * a.medicarePhaseInRate);
  const lines: Line[] = [
    { label: "Income tax (after low income offset)", amount: incomeTax, kind: "tax" },
    { label: "Medicare levy", amount: medicare, kind: "tax" },
  ];
  if (input.help) lines.push({ label: "HELP (HECS) repayment", amount: helpRepayment(gross), kind: "loan" });
  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return {
    gross,
    lines,
    net,
    notes: ["Employer superannuation (12% of salary) is paid on top of your salary and is not taken from it."],
  };
}
