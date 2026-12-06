/**
 * Singapore: resident income tax and the employee CPF contribution for citizens and permanent
 * residents (third year of PR onward). Foreigners on work passes pay no CPF. Salary is treated as
 * twelve equal monthly ordinary wages.
 *
 * Tax: resident rates for YA 2024 onward (income earned from 2023), still current. Personal tax
 * rebates announced in a Budget are not included. Source: Inland Revenue Authority of Singapore (IRAS).
 * CPF: rates and the $8,000 ordinary wage ceiling from 1 January 2026. Source: CPF Board.
 */
import type { Bands, Calc, Line } from "./types";

export const SG_TAX_YEAR = "Resident rates for YA 2024 onward; CPF rates from 1 January 2026";
export const SG_SOURCES = "IRAS, CPF Board";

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

export const SG_BANDS: Bands = [
  [20_000, 0],
  [30_000, 0.02],
  [40_000, 0.035],
  [80_000, 0.07],
  [120_000, 0.115],
  [160_000, 0.15],
  [200_000, 0.18],
  [240_000, 0.19],
  [280_000, 0.195],
  [320_000, 0.2],
  [500_000, 0.22],
  [1_000_000, 0.23],
  [Infinity, 0.24],
];

export type SgAgeBand = "55" | "60" | "65" | "70" | "70+";

/** Employee CPF rate by age band from 1 January 2026, and earned income relief by age */
export const SG_CPF_2026: Record<SgAgeBand, { label: string; employeeRate: number; earnedIncomeRelief: number }> = {
  "55": { label: "55 and below", employeeRate: 0.2, earnedIncomeRelief: 1_000 },
  "60": { label: "Above 55 to 60", employeeRate: 0.18, earnedIncomeRelief: 6_000 },
  "65": { label: "Above 60 to 65", employeeRate: 0.125, earnedIncomeRelief: 8_000 },
  "70": { label: "Above 65 to 70", employeeRate: 0.075, earnedIncomeRelief: 8_000 },
  "70+": { label: "Above 70", employeeRate: 0.05, earnedIncomeRelief: 8_000 },
};
export const SG_OW_CEILING = 8_000;

/** Monthly employee CPF on an ordinary wage, rounded down to the dollar. */
export function cpfEmployeeMonthly(monthlyWage: number, rate: number): number {
  if (monthlyWage <= 500) return 0;
  // between $500 and $750 a month the employee share phases in at 3x the rate on the excess over $500
  if (monthlyWage <= 750) return Math.floor(rate * 3 * (monthlyWage - 500));
  return Math.floor(rate * Math.min(monthlyWage, SG_OW_CEILING));
}

export interface SingaporeInput {
  gross: number;
  status: "citizen" | "pr" | "foreigner";
  age: SgAgeBand;
}

export function calcSingapore(input: SingaporeInput): Calc {
  const gross = Math.max(0, input.gross);
  const band = SG_CPF_2026[input.age];
  const cpf = input.status === "foreigner" ? 0 : cpfEmployeeMonthly(gross / 12, band.employeeRate) * 12;
  const chargeable = Math.max(0, gross - cpf - band.earnedIncomeRelief);
  const tax = bandTax(chargeable, SG_BANDS);
  const lines: Line[] = [
    { label: "Income tax", amount: tax, kind: "tax" },
    { label: "CPF (employee share)", amount: cpf, kind: "saving" },
  ];
  const notes: string[] = [];
  if (input.status === "pr") notes.push("PRs in their first two years pay CPF at lower graduated rates; this uses the full rate.");
  notes.push("Income tax is paid the following year in Singapore (no withholding), so set it aside from your monthly pay.");
  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return { gross, lines, net, notes };
}
