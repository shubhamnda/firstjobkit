/**
 * United States: federal income tax, Social Security, Medicare and a selected state.
 * Single filer, no dependants, standard deduction, wages only.
 *
 * Federal: tax year 2026. Source: IRS, Revenue Procedure 2025-32 (2026 inflation adjustments,
 * including the One Big Beautiful Bill Act changes); Social Security Administration, 2026 wage base.
 * States: tax year 2025 (the latest year whose figures we are sure of). Sources: California Franchise
 * Tax Board and EDD (SDI); New York State Department of Taxation and Finance, NYC; Massachusetts
 * Department of Revenue and DFML (PFML); Illinois Department of Revenue; Washington ESD (Paid
 * Family and Medical Leave) and DSHS (WA Cares).
 */
import type { Bands, Calc, Line } from "./types";

export const US_TAX_YEAR = "2026 federal; 2025 state rules";
export const US_SOURCES = "IRS (Rev. Proc. 2025-32), Social Security Administration, state revenue departments (CA FTB and EDD, NY DTF, MA DOR, IL DOR, WA ESD)";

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

/** IRS, tax year 2026, single filer */
export const US_FEDERAL_2026 = {
  standardDeduction: 16_100,
  bands: [
    [12_400, 0.1],
    [50_400, 0.12],
    [105_700, 0.22],
    [201_775, 0.24],
    [256_225, 0.32],
    [640_600, 0.35],
    [Infinity, 0.37],
  ] as Bands,
  socialSecurityRate: 0.062,
  socialSecurityWageBase: 184_500,
  medicareRate: 0.0145,
  additionalMedicareRate: 0.009,
  additionalMedicareThreshold: 200_000,
};

/** California FTB, tax year 2025, single. The top band includes the 1% Mental Health Services Tax over $1M. */
export const CA_2025 = {
  standardDeduction: 5_706,
  exemptionCredit: 153,
  bands: [
    [11_079, 0.01],
    [26_264, 0.02],
    [41_452, 0.04],
    [57_542, 0.06],
    [72_724, 0.08],
    [371_479, 0.093],
    [445_771, 0.103],
    [742_953, 0.113],
    [1_000_000, 0.123],
    [Infinity, 0.133],
  ] as Bands,
  /** California State Disability Insurance (EDD), 2025: 1.2% of all wages, no wage cap */
  sdiRate: 0.012,
};

/** New York State DTF, tax year 2025, single */
export const NY_2025 = {
  standardDeduction: 8_000,
  bands: [
    [8_500, 0.04],
    [11_700, 0.045],
    [13_900, 0.0525],
    [80_650, 0.055],
    [215_400, 0.06],
    [1_077_550, 0.0685],
    [5_000_000, 0.0965],
    [25_000_000, 0.103],
    [Infinity, 0.109],
  ] as Bands,
  /** the tax benefit recapture starts above this federal AGI */
  recaptureFrom: 107_650,
  recapturePhaseIn: 50_000,
  /** New York City resident income tax (same taxable income) */
  nycBands: [
    [12_000, 0.03078],
    [25_000, 0.03762],
    [50_000, 0.03819],
    [Infinity, 0.03876],
  ] as Bands,
  /** NY disability (SDI): 0.5% of wages, at most $0.60 a week */
  sdiRate: 0.005,
  sdiMax: 31.2,
  /** NY Paid Family Leave, 2025: 0.388% of wages up to $91,373.82 (max $354.53) */
  pflRate: 0.00388,
  pflMax: 354.53,
};

/** Massachusetts DOR, tax year 2025 */
export const MA_2025 = {
  personalExemption: 4_400,
  /** Social Security and Medicare paid are deductible up to this amount */
  ficaDeductionMax: 2_000,
  rate: 0.05,
  surtaxRate: 0.04,
  surtaxFrom: 1_083_150,
  /** Paid Family and Medical Leave, employee share at an employer with 25+ staff, capped at the SS wage base */
  pfmlRate: 0.0046,
};

/** Illinois DOR, tax year 2025 */
export const IL_2025 = {
  rate: 0.0495,
  exemption: 2_850,
  /** no exemption when federal AGI is above this (single) */
  exemptionLimit: 250_000,
};

/** Washington, 2025: no income tax; WA Cares Fund 0.58% of all wages; PFML employee share 0.658% to the SS wage base */
export const WA_2025 = {
  waCaresRate: 0.0058,
  pfmlRate: 0.00658,
};

export type UsState = "notax" | "tx" | "wa" | "ca" | "ny" | "ma" | "il" | "flat";

export const US_STATES: { id: UsState; name: string }[] = [
  { id: "notax", name: "No state income tax (AK, FL, NV, NH, SD, TN, WY)" },
  { id: "tx", name: "Texas" },
  { id: "wa", name: "Washington" },
  { id: "ca", name: "California" },
  { id: "ny", name: "New York" },
  { id: "ma", name: "Massachusetts" },
  { id: "il", name: "Illinois" },
  { id: "flat", name: "Another state (flat % I enter)" },
];

export interface UsInput {
  gross: number;
  state: UsState;
  /** New York City resident (only used with state "ny") */
  nyc?: boolean;
  /** percent of gross pay, for state "flat" */
  flatRate?: number;
}

function nyStateTax(agi: number, taxable: number): number {
  const t = NY_2025;
  const graduated = bandTax(taxable, t.bands);
  if (agi <= t.recaptureFrom) return graduated;
  // Tax benefit recapture: above $107,650 of AGI the benefit of the lower rates is phased out over
  // $50,000, so the tax moves toward the flat rate of the band the income falls in. This follows the
  // DTF tax computation worksheets for most incomes; above $215,400 it is an approximation.
  let lower = 0;
  let rate = t.bands[0][1];
  for (const [upper, r] of t.bands) {
    rate = r;
    if (taxable <= upper) break;
    lower = upper;
  }
  const flat = taxable * rate;
  const start = Math.max(t.recaptureFrom, lower);
  const share = Math.min(1, Math.max(0, (agi - start) / t.recapturePhaseIn));
  return graduated + Math.max(0, flat - graduated) * share;
}

export function calcUS(input: UsInput): Calc {
  const gross = Math.max(0, input.gross);
  const f = US_FEDERAL_2026;
  const notes: string[] = [];

  const federalTaxable = Math.max(0, gross - f.standardDeduction);
  const federal = bandTax(federalTaxable, f.bands);
  const socialSecurity = Math.min(gross, f.socialSecurityWageBase) * f.socialSecurityRate;
  const medicare = gross * f.medicareRate + Math.max(0, gross - f.additionalMedicareThreshold) * f.additionalMedicareRate;

  const lines: Line[] = [
    { label: "Federal income tax", amount: federal, kind: "tax" },
    { label: "Social Security", amount: socialSecurity, kind: "social" },
    { label: "Medicare", amount: medicare, kind: "social" },
  ];

  switch (input.state) {
    case "ca": {
      const c = CA_2025;
      const taxable = Math.max(0, gross - c.standardDeduction);
      const tax = Math.max(0, bandTax(taxable, c.bands) - c.exemptionCredit);
      lines.push({ label: "California income tax", amount: tax, kind: "tax" });
      lines.push({ label: "California SDI", amount: gross * c.sdiRate, kind: "social" });
      break;
    }
    case "ny": {
      const n = NY_2025;
      const taxable = Math.max(0, gross - n.standardDeduction);
      lines.push({ label: "New York State income tax", amount: nyStateTax(gross, taxable), kind: "tax" });
      if (input.nyc) lines.push({ label: "New York City income tax", amount: bandTax(taxable, n.nycBands), kind: "tax" });
      lines.push({ label: "NY disability (SDI)", amount: Math.min(gross * n.sdiRate, n.sdiMax), kind: "social" });
      lines.push({ label: "NY Paid Family Leave", amount: Math.min(gross * n.pflRate, n.pflMax), kind: "social" });
      if (gross > 215_400 + n.standardDeduction) notes.push("New York's high-income tax benefit recapture is approximated.");
      break;
    }
    case "ma": {
      const m = MA_2025;
      const ficaDeduction = Math.min(m.ficaDeductionMax, socialSecurity + medicare);
      const taxable = Math.max(0, gross - m.personalExemption - ficaDeduction);
      const tax = taxable * m.rate + Math.max(0, taxable - m.surtaxFrom) * m.surtaxRate;
      lines.push({ label: "Massachusetts income tax", amount: tax, kind: "tax" });
      lines.push({ label: "MA Paid Family and Medical Leave", amount: Math.min(gross, f.socialSecurityWageBase) * m.pfmlRate, kind: "social" });
      break;
    }
    case "il": {
      const i = IL_2025;
      const exemption = gross > i.exemptionLimit ? 0 : i.exemption;
      lines.push({ label: "Illinois income tax", amount: Math.max(0, gross - exemption) * i.rate, kind: "tax" });
      break;
    }
    case "wa": {
      lines.push({ label: "WA Cares Fund", amount: gross * WA_2025.waCaresRate, kind: "social" });
      lines.push({ label: "WA Paid Family and Medical Leave", amount: Math.min(gross, f.socialSecurityWageBase) * WA_2025.pfmlRate, kind: "social" });
      break;
    }
    case "flat": {
      const rate = Math.min(100, Math.max(0, input.flatRate ?? 0)) / 100;
      lines.push({ label: "State income tax (your rate)", amount: gross * rate, kind: "tax" });
      break;
    }
    case "tx":
    case "notax":
      break;
  }

  const net = gross - lines.reduce((s, l) => s + l.amount, 0);
  return { gross, lines, net, notes };
}
