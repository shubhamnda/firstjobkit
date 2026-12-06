/**
 * Ireland: PAYE income tax (single person, personal and employee tax credits), Universal Social
 * Charge (USC) and employee PRSI (Class A1). Employment income only.
 *
 * Tax year 2025 (Budget 2025 figures, the latest we are sure of). PRSI at 4.2%, the rate from
 * 1 October 2025, applied to the whole year. Source: Revenue (Irish Tax and Customs) and the
 * Department of Social Protection.
 */
import type { Bands, Calc, Line } from "./types";

export const IE_TAX_YEAR = "2025 (PRSI at 4.2%, the rate from October 2025)";
export const IE_SOURCES = "Revenue (Irish Tax and Customs), Department of Social Protection";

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

export const IE_2025 = {
  /** standard rate band for a single person */
  bands: [
    [44_000, 0.2],
    [Infinity, 0.4],
  ] as Bands,
  personalCredit: 2_000,
  employeeCredit: 2_000,
  uscExemptUpTo: 13_000,
  usc: [
    [12_012, 0.005],
    [27_382, 0.02],
    [70_044, 0.03],
    [Infinity, 0.08],
  ] as Bands,
  prsiRate: 0.042,
  /** no PRSI at or below €352 a week; a PRSI credit tapers between €352.01 and €424 */
  prsiWeeklyExempt: 352,
  prsiCreditMax: 12,
  prsiCreditUpper: 424,
};

export function irishPrsi(gross: number): number {
  const p = IE_2025;
  const weekly = gross / 52;
  if (weekly <= p.prsiWeeklyExempt) return 0;
  let week = weekly * p.prsiRate;
  if (weekly <= p.prsiCreditUpper) {
    const credit = Math.max(0, p.prsiCreditMax - (weekly - (p.prsiWeeklyExempt + 0.01)) / 6);
    week = Math.max(0, week - credit);
  }
  return week * 52;
}

export interface IrelandInput {
  gross: number;
}

export function calcIreland(input: IrelandInput): Calc {
  const gross = Math.max(0, input.gross);
  const i = IE_2025;
  const incomeTax = Math.max(0, bandTax(gross, i.bands) - i.personalCredit - i.employeeCredit);
  const usc = gross <= i.uscExemptUpTo ? 0 : bandTax(gross, i.usc);
  const prsi = irishPrsi(gross);
  const lines: Line[] = [
    { label: "Income tax (PAYE, after credits)", amount: incomeTax, kind: "tax" },
    { label: "Universal Social Charge (USC)", amount: usc, kind: "tax" },
    { label: "PRSI", amount: prsi, kind: "social" },
  ];
  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return { gross, lines, net, notes: [] };
}
