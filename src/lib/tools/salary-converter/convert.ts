/**
 * Pay period conversion for the salary converter. Pure functions, no React.
 * Hourly and daily pay scale with the hours, days and paid weeks you set; semi-monthly and monthly
 * figures are fixed shares of the year (24 and 12 payments).
 */

export type PayUnit = "hour" | "day" | "week" | "biweek" | "semimonth" | "month" | "year";

export const PAY_UNITS: { id: PayUnit; label: string; short: string }[] = [
  { id: "hour", label: "Hourly", short: "per hour" },
  { id: "day", label: "Daily", short: "per day" },
  { id: "week", label: "Weekly", short: "per week" },
  { id: "biweek", label: "Bi-weekly (every two weeks)", short: "every two weeks" },
  { id: "semimonth", label: "Semi-monthly (twice a month)", short: "twice a month" },
  { id: "month", label: "Monthly", short: "per month" },
  { id: "year", label: "Yearly", short: "per year" },
];

export interface WorkPattern {
  hoursPerWeek: number;
  daysPerWeek: number;
  /** weeks you are paid for in a year: 52 when holidays are paid */
  weeksPerYear: number;
}

export const DEFAULT_PATTERN: WorkPattern = { hoursPerWeek: 40, daysPerWeek: 5, weeksPerYear: 52 };

/** How many of each unit there are in one year for this work pattern. */
export function unitsPerYear(unit: PayUnit, p: WorkPattern): number {
  const w = Math.max(0, p.weeksPerYear);
  switch (unit) {
    case "hour":
      return Math.max(0, p.hoursPerWeek) * w;
    case "day":
      return Math.max(0, p.daysPerWeek) * w;
    case "week":
      return w;
    case "biweek":
      return w / 2;
    case "semimonth":
      return 24;
    case "month":
      return 12;
    case "year":
      return 1;
  }
}

/** Convert an amount from one unit to every unit. Units with no time in them come out as NaN. */
export function convertPay(amount: number, from: PayUnit, p: WorkPattern): Record<PayUnit, number> {
  const annual = amount * unitsPerYear(from, p);
  const out = {} as Record<PayUnit, number>;
  for (const u of PAY_UNITS) {
    const n = unitsPerYear(u.id, p);
    out[u.id] = n > 0 ? annual / n : NaN;
  }
  return out;
}

export interface StipendResult {
  total: number;
  perMonth: number;
  perWeek: number;
  perHour: number;
  /** what the stipend would be over a full year at the same monthly rate */
  annualised: number;
  weeks: number;
}

/** Internship stipend: an amount per month for a number of months. */
export function convertStipend(perMonth: number, months: number, hoursPerWeek: number): StipendResult {
  const m = Math.max(0, months);
  const weeks = (m * 52) / 12;
  const total = perMonth * m;
  const perWeek = weeks > 0 ? total / weeks : NaN;
  const perHour = weeks > 0 && hoursPerWeek > 0 ? total / (weeks * hoursPerWeek) : NaN;
  return { total, perMonth, perWeek, perHour, annualised: perMonth * 12, weeks };
}

/** India: lakh per annum (LPA) to a monthly amount and back. 1 lakh = 100,000. */
export const lpaToMonthly = (lpa: number) => (lpa * 100_000) / 12;
export const monthlyToLpa = (monthly: number) => (monthly * 12) / 100_000;
