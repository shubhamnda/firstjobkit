/**
 * United Kingdom: income tax, employee Class 1 National Insurance, student loan repayments and an
 * optional workplace pension (net pay arrangement). Employee, no other income, standard tax code.
 *
 * Income tax (England, Wales, Northern Ireland) and National Insurance: tax year 2026/27; the personal
 * allowance, the bands and the NI thresholds are frozen, so they are the same as 2025/26.
 * Scottish income tax bands and student loan thresholds: 2025/26 figures (the latest we are sure of).
 * Sources: HMRC (rates and thresholds for employers), Scottish Government, Student Loans Company.
 */
import type { Bands, Calc, Line } from "./types";

export const UK_TAX_YEAR = "2026/27 (England, Wales, NI and NI contributions); 2025/26 Scottish bands and student loan thresholds";
export const UK_SOURCES = "HMRC, Scottish Government, Student Loans Company";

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

export const UK_2026 = {
  personalAllowance: 12_570,
  /** the allowance falls by £1 for every £2 of adjusted net income above this */
  taperFrom: 100_000,
  /** bands on taxable income (after the personal allowance), England, Wales and Northern Ireland */
  rukBands: [
    [37_700, 0.2],
    [125_140, 0.4],
    [Infinity, 0.45],
  ] as Bands,
  /** Scotland 2025/26 bands on taxable income: starter, basic, intermediate, higher, advanced, top */
  scotlandBands: [
    [2_827, 0.19],
    [14_921, 0.2],
    [31_092, 0.21],
    [62_430, 0.42],
    [125_140, 0.45],
    [Infinity, 0.48],
  ] as Bands,
  /** employee Class 1 NI: 8% between the primary threshold and the upper earnings limit, 2% above */
  niPrimaryThreshold: 12_570,
  niUpperLimit: 50_270,
  niMainRate: 0.08,
  niUpperRate: 0.02,
};

/** Student loan repayment thresholds, 2025/26 (annual). 9% above the threshold; postgraduate 6%. */
export const UK_STUDENT_LOANS = {
  plan1: { threshold: 26_065, rate: 0.09, name: "Plan 1" },
  plan2: { threshold: 28_470, rate: 0.09, name: "Plan 2" },
  plan4: { threshold: 32_745, rate: 0.09, name: "Plan 4 (Scotland)" },
  plan5: { threshold: 25_000, rate: 0.09, name: "Plan 5" },
  postgrad: { threshold: 21_000, rate: 0.06, name: "Postgraduate loan" },
} as const;

export type UkPlan = "none" | "plan1" | "plan2" | "plan4" | "plan5";

export interface UkInput {
  gross: number;
  region: "ruk" | "scotland";
  plan: UkPlan;
  postgrad: boolean;
  /** employee pension contribution as % of salary, taken before income tax (net pay arrangement) */
  pensionPct?: number;
}

export function calcUK(input: UkInput): Calc {
  const gross = Math.max(0, input.gross);
  const t = UK_2026;
  const notes: string[] = [];

  const pension = gross * (Math.min(100, Math.max(0, input.pensionPct ?? 0)) / 100);
  const adjustedNet = gross - pension;
  const allowance = Math.max(0, t.personalAllowance - Math.max(0, adjustedNet - t.taperFrom) / 2);
  const taxable = Math.max(0, adjustedNet - allowance);
  const incomeTax = bandTax(taxable, input.region === "scotland" ? t.scotlandBands : t.rukBands);
  if (allowance < t.personalAllowance) notes.push("Your personal allowance is reduced because your income is over £100,000.");

  const ni =
    Math.max(0, Math.min(gross, t.niUpperLimit) - t.niPrimaryThreshold) * t.niMainRate +
    Math.max(0, gross - t.niUpperLimit) * t.niUpperRate;

  const lines: Line[] = [
    { label: input.region === "scotland" ? "Income tax (Scottish rates)" : "Income tax", amount: incomeTax, kind: "tax" },
    { label: "National Insurance", amount: ni, kind: "social" },
  ];

  if (input.plan !== "none") {
    const p = UK_STUDENT_LOANS[input.plan];
    lines.push({ label: `Student loan (${p.name})`, amount: Math.max(0, gross - p.threshold) * p.rate, kind: "loan" });
  }
  if (input.postgrad) {
    const p = UK_STUDENT_LOANS.postgrad;
    lines.push({ label: "Postgraduate loan", amount: Math.max(0, gross - p.threshold) * p.rate, kind: "loan" });
  }
  if (pension > 0) lines.push({ label: "Workplace pension (yours)", amount: pension, kind: "saving" });

  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return { gross, lines, net, notes };
}
