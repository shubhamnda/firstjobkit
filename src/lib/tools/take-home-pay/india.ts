/**
 * India: salaried resident individual under 60. New tax regime (default) or old regime, standard
 * deduction, rebate under section 87A (with marginal relief), surcharge (with marginal relief),
 * 4% health and education cess, employee EPF and professional tax. Includes a CTC breakdown, since
 * most campus and fresher offers quote cost to company (CTC) rather than gross salary.
 *
 * Rates: tax year 2026-27 (FY 2026-27). The slabs, the ₹75,000 standard deduction and the ₹12 lakh
 * rebate limit come from the Finance Act 2025; Budget 2026 (Finance Bill 2026) left them unchanged
 * for 2026-27, when the Income-tax Act 2025 took effect. Source: Income Tax Department, Government of
 * India; EPFO for provident fund rates.
 */
import type { Bands, Calc, Line } from "./types";

export const INDIA_TAX_YEAR = "FY 2026-27 slabs (unchanged by Budget 2026)";
export const INDIA_SOURCES = "Income Tax Department (Finance Act 2025, Finance Bill 2026), EPFO";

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

export const INDIA_NEW_REGIME = {
  standardDeduction: 75_000,
  bands: [
    [400_000, 0],
    [800_000, 0.05],
    [1_200_000, 0.1],
    [1_600_000, 0.15],
    [2_000_000, 0.2],
    [2_400_000, 0.25],
    [Infinity, 0.3],
  ] as Bands,
  /** rebate, section 156 of the Income-tax Act 2025 (87A of the 1961 Act): no tax up to this taxable income, with marginal relief just above it */
  rebateLimit: 1_200_000,
  /** surcharge bands [taxable income above, rate]; capped at 25% in the new regime */
  surcharge: [
    [5_000_000, 0.1],
    [10_000_000, 0.15],
    [20_000_000, 0.25],
  ] as Bands,
};

export const INDIA_OLD_REGIME = {
  standardDeduction: 50_000,
  bands: [
    [250_000, 0],
    [500_000, 0.05],
    [1_000_000, 0.2],
    [Infinity, 0.3],
  ] as Bands,
  rebateLimit: 500_000,
  /** section 80C cap; employee EPF counts toward it */
  limit80C: 150_000,
  surcharge: [
    [5_000_000, 0.1],
    [10_000_000, 0.15],
    [20_000_000, 0.25],
    [50_000_000, 0.37],
  ] as Bands,
};

export const INDIA_CESS = 0.04;
/** EPF: 12% of basic pay from the employee and 12% from the employer */
export const EPF_RATE = 0.12;
/** some employers contribute on basic pay up to the ceiling only: ₹25,000 a month since 17 September 2026 (₹15,000 before), S.O. 5109(E) */
export const EPF_WAGE_CEILING = 300_000;
/** gratuity provision employers often include in CTC: 15/26 days per year ÷ 12 months ≈ 4.81% of basic */
export const GRATUITY_RATE = 0.0481;

export type PfMode = "full" | "capped" | "none";

export interface IndiaInput {
  /** "ctc": amount is cost to company; "gross": amount is gross salary */
  mode: "ctc" | "gross";
  amount: number;
  regime: "new" | "old";
  /** basic pay as % of CTC (ctc mode) or of gross salary (gross mode) */
  basicPct: number;
  pf: PfMode;
  /** ctc mode: does the CTC include the employer's PF and a gratuity provision */
  employerPfInCtc?: boolean;
  gratuityInCtc?: boolean;
  /** ctc mode: variable or performance pay included in the CTC, at target */
  variable?: number;
  /** ctc mode: share of the variable pay you expect to receive, % */
  variablePayoutPct?: number;
  /** ctc mode: other employer costs inside the CTC that are not paid to you (insurance, meal cards…) */
  otherBenefits?: number;
  /** professional tax per year (state levy, at most ₹2,500) */
  professionalTax?: number;
  /** old regime only: HRA exemption, 80C beyond EPF, 80D, home loan interest and similar */
  otherDeductions?: number;
}

export interface IndiaBreakdown {
  ctc: number;
  basic: number;
  employerPf: number;
  gratuity: number;
  otherBenefits: number;
  variableTarget: number;
  variableExpected: number;
  fixedGross: number;
  gross: number;
}

function pfOn(basic: number, mode: PfMode): number {
  if (mode === "none") return 0;
  return EPF_RATE * (mode === "capped" ? Math.min(basic, EPF_WAGE_CEILING) : basic);
}

/** Split a CTC (or a gross salary) into the parts a payslip shows. */
export function indiaBreakdown(input: IndiaInput): IndiaBreakdown {
  const amount = Math.max(0, input.amount);
  const basicShare = Math.min(100, Math.max(0, input.basicPct)) / 100;
  if (input.mode === "gross") {
    const basic = amount * basicShare;
    return { ctc: amount, basic, employerPf: 0, gratuity: 0, otherBenefits: 0, variableTarget: 0, variableExpected: 0, fixedGross: amount, gross: amount };
  }
  const basic = amount * basicShare;
  const employerPf = input.employerPfInCtc === false ? 0 : pfOn(basic, input.pf);
  const gratuity = input.gratuityInCtc === false ? 0 : basic * GRATUITY_RATE;
  const otherBenefits = Math.max(0, input.otherBenefits ?? 0);
  const variableTarget = Math.min(Math.max(0, input.variable ?? 0), amount);
  const payout = Math.min(200, Math.max(0, input.variablePayoutPct ?? 100)) / 100;
  const variableExpected = variableTarget * payout;
  const fixedGross = Math.max(0, amount - employerPf - gratuity - otherBenefits - variableTarget);
  return { ctc: amount, basic, employerPf, gratuity, otherBenefits, variableTarget, variableExpected, fixedGross, gross: fixedGross + variableExpected };
}

/** Income tax + surcharge for a taxable income, before cess. */
export function indiaTax(taxable: number, regime: "new" | "old"): { tax: number; surcharge: number } {
  const r = regime === "new" ? INDIA_NEW_REGIME : INDIA_OLD_REGIME;
  const slab = (x: number) => {
    const t = bandTax(x, r.bands);
    if (x <= r.rebateLimit) return 0;
    // 87A marginal relief (new regime): tax may not exceed the income above the rebate limit
    if (regime === "new") return Math.min(t, x - r.rebateLimit);
    return t;
  };
  const tax = slab(taxable);
  // surcharge with marginal relief: tax + surcharge may not exceed the tax at the threshold plus the income above it
  let rate = 0;
  let threshold = 0;
  let prevRate = 0;
  for (const [from, r2] of r.surcharge) {
    if (taxable > from) {
      prevRate = rate;
      rate = r2;
      threshold = from;
    }
  }
  if (rate === 0) return { tax, surcharge: 0 };
  const full = tax * (1 + rate);
  const capped = slab(threshold) * (1 + prevRate) + (taxable - threshold);
  return { tax, surcharge: Math.max(0, Math.min(full, capped) - tax) };
}

export function calcIndia(input: IndiaInput): Calc & { breakdown: IndiaBreakdown } {
  const b = indiaBreakdown(input);
  const gross = b.gross;
  const notes: string[] = [];
  // employee PF follows basic pay; in ctc mode basic is part of the fixed pay
  const employeePf = pfOn(b.basic, input.pf);
  const professionalTax = Math.min(2_500, Math.max(0, input.professionalTax ?? 0));

  let taxable: number;
  if (input.regime === "new") {
    taxable = Math.max(0, gross - INDIA_NEW_REGIME.standardDeduction);
  } else {
    const o = INDIA_OLD_REGIME;
    const deductions = o.standardDeduction + professionalTax + Math.min(o.limit80C, employeePf) + Math.max(0, input.otherDeductions ?? 0);
    taxable = Math.max(0, gross - deductions);
  }

  const { tax, surcharge } = indiaTax(taxable, input.regime);
  const cess = (tax + surcharge) * INDIA_CESS;

  const lines: Line[] = [
    { label: "Income tax", amount: tax, kind: "tax" },
    { label: "Surcharge", amount: surcharge, kind: "tax" },
    { label: "Health and education cess (4%)", amount: cess, kind: "tax" },
    { label: "Employee PF (EPF)", amount: employeePf, kind: "saving" },
    { label: "Professional tax", amount: professionalTax, kind: "tax" },
  ];
  if (input.regime === "new" && taxable > 0 && taxable <= INDIA_NEW_REGIME.rebateLimit) {
    notes.push("No income tax: taxable income up to ₹12 lakh is covered by the tax rebate (section 156, earlier 87A) in the new regime.");
  }
  if (input.regime === "old" && taxable > 0 && taxable <= INDIA_OLD_REGIME.rebateLimit) {
    notes.push("No income tax: taxable income up to ₹5 lakh is covered by the tax rebate (section 156, earlier 87A) in the old regime.");
  }

  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return { gross, lines, net, notes, breakdown: b };
}
