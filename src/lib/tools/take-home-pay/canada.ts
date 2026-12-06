/**
 * Canada: federal and provincial income tax, CPP/CPP2 (QPP/QPP2 in Quebec), EI and QPIP.
 * Employee, single, employment income only, basic non-refundable credits (basic personal amount,
 * Canada employment amount, CPP/QPP base contributions, EI and QPIP premiums).
 *
 * Federal tax, CPP/QPP and EI: 2026 (14% lowest federal rate, 2026 indexed brackets, 2026 YMPE and
 * YAMPE, 2026 EI maximum insurable earnings). Source: Canada Revenue Agency (CRA), Employment and
 * Social Development Canada, Retraite Québec.
 * Provincial tax and QPIP: 2025 (the latest provincial figures we are sure of). Sources: CRA (Ontario,
 * British Columbia and Alberta tables), Revenu Québec, Conseil de gestion de l'assurance parentale.
 */
import type { Bands, Calc, Line } from "./types";

export const CA_TAX_YEAR = "2026 federal tax, CPP/QPP and EI; 2025 provincial tax and QPIP";
export const CA_SOURCES = "CRA, Revenu Québec, Retraite Québec, ESDC";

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

export const CA_FEDERAL_2026 = {
  bands: [
    [58_523, 0.14],
    [117_045, 0.205],
    [181_440, 0.26],
    [258_482, 0.29],
    [Infinity, 0.33],
  ] as Bands,
  creditRate: 0.14,
  /** basic personal amount: full up to the 26% bracket start, falling to the minimum at the 33% start */
  bpaMax: 16_452,
  bpaMin: 14_829,
  employmentAmount: 1_501,
  /** Quebec abatement: 16.5% of basic federal tax for Quebec residents */
  quebecAbatement: 0.165,
};

export const CA_PAYROLL_2026 = {
  ympe: 74_600,
  yampe: 85_000,
  basicExemption: 3_500,
  cppRate: 0.0595,
  /** of the 5.95%, 4.95% is the base part (credit) and 1% the first enhancement (deduction) */
  cppBaseRate: 0.0495,
  qppRate: 0.064,
  qppBaseRate: 0.054,
  secondRate: 0.04,
  eiMaxInsurable: 68_900,
  eiRate: 0.0163,
  eiRateQuebec: 0.013,
};

/** QPIP (Quebec parental insurance) employee rate and maximum insurable earnings, 2025 */
export const QPIP_2025 = { rate: 0.00494, maxInsurable: 98_000 };

export type Province = "on" | "bc" | "ab" | "qc";

export const PROVINCES: { id: Province; name: string }[] = [
  { id: "on", name: "Ontario" },
  { id: "bc", name: "British Columbia" },
  { id: "ab", name: "Alberta" },
  { id: "qc", name: "Quebec" },
];

/** Provincial tables, 2025 */
export const PROVINCIAL_2025 = {
  on: {
    bands: [
      [52_886, 0.0505],
      [105_775, 0.0915],
      [150_000, 0.1116],
      [220_000, 0.1216],
      [Infinity, 0.1316],
    ] as Bands,
    bpa: 12_747,
    creditRate: 0.0505,
    surtax1From: 5_710,
    surtax1Rate: 0.2,
    surtax2From: 7_307,
    surtax2Rate: 0.36,
    /** Ontario tax reduction basic amount */
    reduction: 294,
  },
  bc: {
    bands: [
      [49_279, 0.0506],
      [98_560, 0.077],
      [113_158, 0.105],
      [137_407, 0.1229],
      [186_306, 0.147],
      [259_829, 0.168],
      [Infinity, 0.205],
    ] as Bands,
    bpa: 12_932,
    creditRate: 0.0506,
    /** BC tax reduction for low incomes */
    reductionMax: 562,
    reductionFrom: 25_020,
    reductionRate: 0.0356,
  },
  ab: {
    bands: [
      [60_000, 0.08],
      [151_234, 0.1],
      [181_481, 0.12],
      [241_974, 0.13],
      [362_961, 0.14],
      [Infinity, 0.15],
    ] as Bands,
    bpa: 22_323,
    /** non-refundable credits stay at 10% after the 8% bracket was added in 2025 */
    creditRate: 0.1,
  },
  qc: {
    bands: [
      [53_255, 0.14],
      [106_495, 0.19],
      [129_590, 0.24],
      [Infinity, 0.2575],
    ] as Bands,
    bpa: 18_571,
    creditRate: 0.14,
    /** deduction for employment income: 6% of employment income, capped */
    employmentDeductionRate: 0.06,
    employmentDeductionMax: 1_420,
  },
};

/** Ontario Health Premium on taxable income: [from, to, base, rate on the excess, cap] */
function ontarioHealthPremium(income: number): number {
  if (income <= 20_000) return 0;
  if (income <= 36_000) return Math.min(300, (income - 20_000) * 0.06);
  if (income <= 48_000) return Math.min(450, 300 + (income - 36_000) * 0.06);
  if (income <= 72_000) return Math.min(600, 450 + (income - 48_000) * 0.25);
  if (income <= 200_000) return Math.min(750, 600 + (income - 72_000) * 0.25);
  return Math.min(900, 750 + (income - 200_000) * 0.25);
}

export interface CanadaInput {
  gross: number;
  province: Province;
}

export function calcCanada(input: CanadaInput): Calc {
  const gross = Math.max(0, input.gross);
  const p = CA_PAYROLL_2026;
  const f = CA_FEDERAL_2026;
  const quebec = input.province === "qc";
  const notes: string[] = [];

  const pensionable = Math.max(0, Math.min(gross, p.ympe) - p.basicExemption);
  const pensionRate = quebec ? p.qppRate : p.cppRate;
  const pensionBaseRate = quebec ? p.qppBaseRate : p.cppBaseRate;
  const pension = pensionable * pensionRate;
  const pensionBase = pensionable * pensionBaseRate;
  const pensionEnhanced = pension - pensionBase;
  const pension2 = Math.max(0, Math.min(gross, p.yampe) - p.ympe) * p.secondRate;
  const ei = Math.min(gross, p.eiMaxInsurable) * (quebec ? p.eiRateQuebec : p.eiRate);
  const qpip = quebec ? Math.min(gross, QPIP_2025.maxInsurable) * QPIP_2025.rate : 0;

  // Federal
  const taxable = Math.max(0, gross - pensionEnhanced - pension2);
  const bpa =
    taxable <= 181_440 ? f.bpaMax : taxable >= 258_482 ? f.bpaMin : f.bpaMax - ((taxable - 181_440) / (258_482 - 181_440)) * (f.bpaMax - f.bpaMin);
  const federalCredits = f.creditRate * (bpa + pensionBase + ei + qpip + Math.min(f.employmentAmount, gross));
  let federal = Math.max(0, bandTax(taxable, f.bands) - federalCredits);
  if (quebec) federal *= 1 - f.quebecAbatement;

  // Provincial
  let provincial = 0;
  let healthPremium = 0;
  let provinceName = "";
  switch (input.province) {
    case "on": {
      const o = PROVINCIAL_2025.on;
      provinceName = "Ontario";
      const basic = Math.max(0, bandTax(taxable, o.bands) - o.creditRate * (o.bpa + pensionBase + ei));
      const surtax = Math.max(0, basic - o.surtax1From) * o.surtax1Rate + Math.max(0, basic - o.surtax2From) * o.surtax2Rate;
      const beforeReduction = basic + surtax;
      const reduction = Math.min(beforeReduction, Math.max(0, 2 * o.reduction - beforeReduction));
      provincial = beforeReduction - reduction;
      healthPremium = ontarioHealthPremium(taxable);
      break;
    }
    case "bc": {
      const b = PROVINCIAL_2025.bc;
      provinceName = "British Columbia";
      const basic = Math.max(0, bandTax(taxable, b.bands) - b.creditRate * (b.bpa + pensionBase + ei));
      const reduction = Math.max(0, b.reductionMax - Math.max(0, taxable - b.reductionFrom) * b.reductionRate);
      provincial = Math.max(0, basic - reduction);
      break;
    }
    case "ab": {
      const a = PROVINCIAL_2025.ab;
      provinceName = "Alberta";
      provincial = Math.max(0, bandTax(taxable, a.bands) - a.creditRate * (a.bpa + pensionBase + ei));
      break;
    }
    case "qc": {
      const q = PROVINCIAL_2025.qc;
      provinceName = "Quebec";
      const qTaxable = Math.max(0, gross - pensionEnhanced - pension2 - Math.min(q.employmentDeductionMax, gross * q.employmentDeductionRate));
      provincial = Math.max(0, bandTax(qTaxable, q.bands) - q.creditRate * q.bpa);
      notes.push("Quebec tax is estimated with the basic personal amount only; other Quebec credits are not included.");
      break;
    }
  }

  const lines: Line[] = [
    { label: quebec ? "Federal income tax (after Quebec abatement)" : "Federal income tax", amount: federal, kind: "tax" },
    { label: `${provinceName} income tax`, amount: provincial, kind: "tax" },
  ];
  if (input.province === "on") lines.push({ label: "Ontario Health Premium", amount: healthPremium, kind: "tax" });
  lines.push({ label: quebec ? "QPP contributions" : "CPP contributions", amount: pension, kind: "social" });
  lines.push({ label: quebec ? "QPP2 contributions" : "CPP2 contributions", amount: pension2, kind: "social" });
  lines.push({ label: "Employment Insurance (EI)", amount: ei, kind: "social" });
  if (quebec) lines.push({ label: "Quebec Parental Insurance (QPIP)", amount: qpip, kind: "social" });

  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return { gross, lines, net, notes };
}
