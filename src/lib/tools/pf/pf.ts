/**
 * Employees' Provident Fund (EPF) in India. You pay 12% of basic pay plus DA; your employer pays
 * another 12%, of which 8.33% (on pay up to ₹25,000, so at most ₹2,083 a month) goes to the pension
 * scheme (EPS) and the rest to your PF. Interest is worked out monthly on the running balance and
 * credited once a year.
 *
 * The wage ceiling rose from ₹15,000 to ₹25,000 a month on 17 September 2026 (S.O. 5109(E)) for both
 * PF and the pension scheme: https://egazette.gov.in/WriteReadData/2026/276299.pdf and
 * https://www.pib.gov.in/PressReleasePage.aspx?PRID=2314111
 */

export const PF_RATE = 0.12;
export const EPS_RATE = 0.0833;
/** monthly pay above which PF is optional, and the most the pension share is worked out on */
export const PF_WAGE_CEILING = 25_000;
export const EPS_MAX = 2_083;
/** the EPF rate for FY 2025-26, ratified in 2026 (also the rate for 2023-24 and 2024-25) */
export const EPF_INTEREST_PCT = 8.25;

export interface PfSplit {
  /** the pay PF is worked out on */
  pfWage: number;
  employee: number;
  employerTotal: number;
  eps: number;
  /** the employer's share that goes into your PF account */
  employerPf: number;
  /** what lands in your PF account each month */
  toAccount: number;
}

/** One month's contributions. `capped`: PF on pay up to ₹25,000 only. `eps`: a member of the pension scheme. */
export function monthlySplit(basic: number, { capped = false, eps = true }: { capped?: boolean; eps?: boolean } = {}): PfSplit {
  const b = Math.max(0, basic);
  const pfWage = capped ? Math.min(b, PF_WAGE_CEILING) : b;
  const employee = PF_RATE * pfWage;
  const employerTotal = PF_RATE * pfWage;
  const pension = eps ? Math.min(Math.round(EPS_RATE * Math.min(pfWage, PF_WAGE_CEILING)), EPS_MAX) : 0;
  const employerPf = employerTotal - pension;
  return { pfWage, employee, employerTotal, eps: pension, employerPf, toAccount: employee + employerPf };
}

export interface PfInput {
  basic: number;
  age: number;
  retireAge: number;
  balance: number;
  /** yearly rise in basic pay, % */
  raisePct: number;
  /** yearly interest, % */
  ratePct: number;
  capped?: boolean;
  eps?: boolean;
}

export interface PfYear {
  year: number;
  age: number;
  basic: number;
  contributed: number;
  interest: number;
  balance: number;
}

export interface PfProjection {
  years: PfYear[];
  balance: number;
  contributed: number;
  interest: number;
}

export function projectPf(input: PfInput): PfProjection {
  const n = Math.min(50, Math.max(0, Math.floor(input.retireAge) - Math.floor(input.age)));
  const r = Math.max(0, input.ratePct) / 100 / 12;
  let bal = Math.max(0, input.balance);
  let basic = Math.max(0, input.basic);
  let contributed = 0;
  let interestTotal = 0;
  const years: PfYear[] = [];
  for (let y = 1; y <= n; y++) {
    const c = monthlySplit(basic, input).toAccount;
    let interest = 0;
    for (let m = 0; m < 12; m++) {
      interest += bal * r;
      bal += c;
    }
    bal += interest;
    contributed += c * 12;
    interestTotal += interest;
    years.push({ year: y, age: Math.floor(input.age) + y, basic, contributed: c * 12, interest, balance: bal });
    basic *= 1 + Math.max(0, input.raisePct) / 100;
  }
  return { years, balance: bal, contributed, interest: interestTotal };
}
