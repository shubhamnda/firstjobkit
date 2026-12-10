/**
 * Gratuity in India. Under the Payment of Gratuity Act, 1972 (carried into the Code on Social
 * Security, 2020, in force from 21 November 2025): 15 days' wages for each year of service, where a
 * month's wages count as 26 working days, and a part year of more than six months counts as a year.
 * Employers outside the Act usually pay half a month's wages (15/30) per completed year.
 */

/** the most an employer must pay under the Act, and the tax-free limit for private-sector employees */
export const GRATUITY_LIMIT = 2_000_000;
/** years of continuous service before gratuity is due (fixed-term employees: 1 year under the labour codes) */
export const MIN_YEARS = 5;
export const MIN_YEARS_FIXED_TERM = 1;

export interface GratuityInput {
  /** last drawn monthly basic pay plus dearness allowance */
  monthlyWages: number;
  years: number;
  /** months beyond the whole years, 0-11 */
  months: number;
  /** is the employer covered by the Act (10 or more employees) */
  covered: boolean;
  /** a fixed-term contract, eligible after one year */
  fixedTerm?: boolean;
}

export interface GratuityResult {
  /** the years the formula counts */
  countedYears: number;
  eligible: boolean;
  /** the formula's amount before the limit */
  formula: number;
  /** what the employer must pay: the formula capped at the limit, or 0 if not yet eligible */
  payable: number;
  taxFree: number;
  taxable: number;
  /** 15/26 or 15/30 */
  divisor: 26 | 30;
}

export function countedYears(years: number, months: number, covered: boolean): number {
  const y = Math.max(0, Math.floor(years));
  const m = Math.min(11, Math.max(0, Math.floor(months)));
  return covered && m > 6 ? y + 1 : y;
}

export function calcGratuity(input: GratuityInput): GratuityResult {
  const wages = Math.max(0, input.monthlyWages);
  const divisor = input.covered ? 26 : 30;
  const counted = countedYears(input.years, input.months, input.covered);
  const served = Math.max(0, input.years) + Math.min(11, Math.max(0, input.months)) / 12;
  const eligible = served >= (input.fixedTerm ? MIN_YEARS_FIXED_TERM : MIN_YEARS);
  const formula = (wages * 15 * counted) / divisor;
  const payable = eligible ? Math.min(formula, GRATUITY_LIMIT) : 0;
  const taxFree = Math.min(payable, GRATUITY_LIMIT);
  return { countedYears: counted, eligible, formula, payable, taxFree, taxable: payable - taxFree, divisor };
}
