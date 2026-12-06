/**
 * Offer comparison: turns two or three offers into comparable yearly values in one currency.
 * Pure functions, no React. All money fields are yearly unless the name says otherwise.
 */

export interface Offer {
  id: string;
  name: string;
  currency: string;
  /** 1 unit of this offer's currency in the comparison currency (1 when they are the same) */
  fxRate: number;
  base: number;
  signOn: number;
  /** months after joining during which the sign-on bonus must be paid back if you leave */
  clawbackMonths: number;
  bonusTargetPct: number;
  /** share of the target bonus you expect to be paid, % */
  bonusPayoutPct: number;
  /** equity or RSUs vesting per year, at today's value */
  equityAnnual: number;
  health: number;
  meals: number;
  transport: number;
  wfh: number;
  learning: number;
  relocation: number;
  /** cost of living index for the location, 100 = your reference city */
  colIndex: number;
  hoursPerWeek: number;
  officeDays: number;
  /** round trip, minutes per office day */
  commuteMinutes: number;
  notice: string;
  bond: string;
  growth: string;
}

export interface Settings {
  currency: string;
  /** how much of the equity value to count, % */
  equityWeightPct: number;
}

export const newOffer = (id: string, name: string, currency: string): Offer => ({
  id,
  name,
  currency,
  fxRate: 1,
  base: 0,
  signOn: 0,
  clawbackMonths: 0,
  bonusTargetPct: 0,
  bonusPayoutPct: 100,
  equityAnnual: 0,
  health: 0,
  meals: 0,
  transport: 0,
  wfh: 0,
  learning: 0,
  relocation: 0,
  colIndex: 100,
  hoursPerWeek: 40,
  officeDays: 5,
  commuteMinutes: 0,
  notice: "",
  bond: "",
  growth: "",
});

export interface OfferValue {
  id: string;
  name: string;
  /** all in the comparison currency */
  base: number;
  bonus: number;
  equity: number;
  benefits: number;
  oneTime: number;
  firstYear: number;
  steadyState: number;
  /** steady-state value divided by the cost of living index (what it buys in your reference city) */
  adjusted: number;
  monthlyBase: number;
  monthlyCash: number;
  perHour: number;
  /** per hour counting the commute as time given to the job */
  perHourWithCommute: number;
  nonCashShare: number;
  commuteHoursPerWeek: number;
}

const n = (x: number) => (Number.isFinite(x) ? x : 0);

export function valueOffer(o: Offer, s: Settings): OfferValue {
  const fx = o.currency === s.currency ? 1 : Math.max(0, n(o.fxRate));
  const c = (x: number) => Math.max(0, n(x)) * fx;
  const base = c(o.base);
  const bonus = base * (Math.max(0, n(o.bonusTargetPct)) / 100) * (Math.max(0, n(o.bonusPayoutPct)) / 100);
  const equity = c(o.equityAnnual) * (Math.min(100, Math.max(0, n(s.equityWeightPct))) / 100);
  const benefits = c(o.health) + c(o.meals) + c(o.transport) + c(o.wfh) + c(o.learning);
  const oneTime = c(o.signOn) + c(o.relocation);
  const steadyState = base + bonus + equity + benefits;
  const firstYear = steadyState + oneTime;
  const index = n(o.colIndex) > 0 ? o.colIndex : 100;
  const hours = Math.max(0, n(o.hoursPerWeek)) * 52;
  const commuteHoursPerWeek = (Math.max(0, n(o.commuteMinutes)) * Math.min(7, Math.max(0, n(o.officeDays)))) / 60;
  const hoursWithCommute = hours + commuteHoursPerWeek * 52;
  return {
    id: o.id,
    name: o.name,
    base,
    bonus,
    equity,
    benefits,
    oneTime,
    firstYear,
    steadyState,
    adjusted: (steadyState * 100) / index,
    monthlyBase: base / 12,
    monthlyCash: (base + bonus) / 12,
    perHour: hours > 0 ? steadyState / hours : NaN,
    perHourWithCommute: hoursWithCommute > 0 ? steadyState / hoursWithCommute : NaN,
    nonCashShare: steadyState > 0 ? (equity + benefits) / steadyState : 0,
    commuteHoursPerWeek,
  };
}

/** Index of the highest value in a list (ties go to the first); -1 when every value is 0 or less. */
export function bestIndex(values: number[]): number {
  let best = -1;
  values.forEach((v, i) => {
    if (Number.isFinite(v) && v > 0 && (best < 0 || v > values[best])) best = i;
  });
  return best;
}
