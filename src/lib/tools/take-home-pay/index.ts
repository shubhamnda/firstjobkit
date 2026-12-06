/**
 * The country list and one entry point for the take-home pay UI. The calculators live in one file
 * per country with their rate tables, tax year and official sources.
 */
import type { Calc } from "./types";
import { calcUS, US_SOURCES, US_TAX_YEAR, type UsState } from "./us";
import { calcUK, UK_SOURCES, UK_TAX_YEAR, type UkPlan } from "./uk";
import { calcIndia, INDIA_SOURCES, INDIA_TAX_YEAR, type IndiaBreakdown, type PfMode } from "./india";
import { calcGermany, DE_SOURCES, DE_TAX_YEAR } from "./germany";
import { calcCanada, CA_SOURCES, CA_TAX_YEAR, type Province } from "./canada";
import { calcAustralia, AU_SOURCES, AU_TAX_YEAR } from "./australia";
import { calcSingapore, SG_SOURCES, SG_TAX_YEAR, type SgAgeBand } from "./singapore";
import { calcIreland, IE_SOURCES, IE_TAX_YEAR } from "./ireland";

export type CountryId = "us" | "uk" | "in" | "de" | "ca" | "au" | "sg" | "ie";

export interface CountryMeta {
  id: CountryId;
  name: string;
  currency: string;
  locale: string;
  taxYear: string;
  sources: string;
  /** a typical entry-level salary for the example (annual, local currency) */
  example: number;
}

export const COUNTRIES: CountryMeta[] = [
  { id: "us", name: "United States", currency: "USD", locale: "en-US", taxYear: US_TAX_YEAR, sources: US_SOURCES, example: 75_000 },
  { id: "uk", name: "United Kingdom", currency: "GBP", locale: "en-GB", taxYear: UK_TAX_YEAR, sources: UK_SOURCES, example: 32_000 },
  { id: "in", name: "India", currency: "INR", locale: "en-IN", taxYear: INDIA_TAX_YEAR, sources: INDIA_SOURCES, example: 1_200_000 },
  { id: "de", name: "Germany", currency: "EUR", locale: "de-DE", taxYear: DE_TAX_YEAR, sources: DE_SOURCES, example: 50_000 },
  { id: "ca", name: "Canada", currency: "CAD", locale: "en-CA", taxYear: CA_TAX_YEAR, sources: CA_SOURCES, example: 65_000 },
  { id: "au", name: "Australia", currency: "AUD", locale: "en-AU", taxYear: AU_TAX_YEAR, sources: AU_SOURCES, example: 75_000 },
  { id: "sg", name: "Singapore", currency: "SGD", locale: "en-SG", taxYear: SG_TAX_YEAR, sources: SG_SOURCES, example: 60_000 },
  { id: "ie", name: "Ireland", currency: "EUR", locale: "en-IE", taxYear: IE_TAX_YEAR, sources: IE_SOURCES, example: 40_000 },
];

export const countryById = (id: CountryId) => COUNTRIES.find((c) => c.id === id) ?? COUNTRIES[0];

/** Everything the form holds. One object so it can be saved in localStorage as is. */
export interface PayState {
  country: CountryId;
  /** what the amount box means: a yearly or a monthly figure */
  period: "year" | "month";
  /** amount typed per country, so switching countries keeps each one */
  amounts: Partial<Record<CountryId, number>>;
  us: { state: UsState; nyc: boolean; flatRate: number };
  uk: { region: "ruk" | "scotland"; plan: UkPlan; postgrad: boolean; pensionPct: number };
  in: {
    mode: "ctc" | "gross";
    regime: "new" | "old";
    basicPct: number;
    pf: PfMode;
    employerPfInCtc: boolean;
    gratuityInCtc: boolean;
    variable: number;
    variablePayoutPct: number;
    otherBenefits: number;
    professionalTax: number;
    otherDeductions: number;
  };
  de: { church: "none" | "8" | "9"; childless: boolean; healthAdditionalPct: number };
  ca: { province: Province };
  au: { help: boolean };
  sg: { status: "citizen" | "pr" | "foreigner"; age: SgAgeBand };
}

export const DEFAULT_STATE: PayState = {
  country: "us",
  period: "year",
  amounts: {},
  us: { state: "tx", nyc: false, flatRate: 5 },
  uk: { region: "ruk", plan: "none", postgrad: false, pensionPct: 0 },
  in: {
    mode: "ctc",
    regime: "new",
    basicPct: 40,
    pf: "full",
    employerPfInCtc: true,
    gratuityInCtc: true,
    variable: 0,
    variablePayoutPct: 100,
    otherBenefits: 0,
    professionalTax: 2_500,
    otherDeductions: 0,
  },
  de: { church: "none", childless: true, healthAdditionalPct: 2.9 },
  ca: { province: "on" },
  au: { help: false },
  sg: { status: "citizen", age: "55" },
};

export type Result = Calc & { breakdown?: IndiaBreakdown };

/** Run the calculator for the selected country on an annual amount. */
export function runCountry(s: PayState, annual: number): Result {
  switch (s.country) {
    case "us":
      return calcUS({ gross: annual, state: s.us.state, nyc: s.us.nyc, flatRate: s.us.flatRate });
    case "uk":
      return calcUK({ gross: annual, ...s.uk });
    case "in":
      return calcIndia({ amount: annual, ...s.in });
    case "de":
      return calcGermany({ gross: annual, ...s.de });
    case "ca":
      return calcCanada({ gross: annual, province: s.ca.province });
    case "au":
      return calcAustralia({ gross: annual, help: s.au.help });
    case "sg":
      return calcSingapore({ gross: annual, ...s.sg });
    case "ie":
      return calcIreland({ gross: annual });
  }
}

/** Income taxes and social contributions only (not retirement savings or loan repayments). */
export function taxAndSocial(c: Calc): number {
  return c.lines.reduce((sum, l) => (l.kind === "tax" || l.kind === "social" ? sum + l.amount : sum), 0);
}

/** Effective rate: tax and social contributions as a share of gross pay. */
export function effectiveRate(c: Calc): number {
  return c.gross > 0 ? taxAndSocial(c) / c.gross : 0;
}

/**
 * Marginal rate: the share of the next slice of pay that goes to tax and social contributions.
 * Measured on a slice of 1% of pay (at least 100 units) so step changes such as a rebate limit show
 * up honestly.
 */
export function marginalRate(s: PayState, annual: number): number {
  if (annual <= 0) return 0;
  const step = Math.max(100, annual * 0.01);
  const a = runCountry(s, annual);
  const b = runCountry(s, annual + step);
  const grossDelta = b.gross - a.gross;
  if (grossDelta <= 0) return 0;
  return Math.min(1, Math.max(0, (taxAndSocial(b) - taxAndSocial(a)) / grossDelta));
}

export type { Calc, Line, LineKind } from "./types";
export { US_STATES } from "./us";
export { UK_STUDENT_LOANS } from "./uk";
export { PROVINCES } from "./canada";
export { SG_CPF_2026 } from "./singapore";
