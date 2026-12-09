/**
 * Notice period calculator: from a resignation date and a notice period (days, weeks or months),
 * the date notice ends and the last working day after leave set-off and a notice buyout.
 *
 * Conventions (the contract, company policy and local law decide; these are common defaults):
 * - Notice starts the day after you resign. Optionally the resignation day counts as day one,
 *   which is the same as resigning a day earlier.
 * - Days and weeks: added to the resignation date (30 days from 1 March ends 31 March).
 * - Months: date to date (15 March to 15 April). When that date does not exist in the end month
 *   (31 January plus one month), or you resign on the last day of a month, notice ends on the last
 *   day of the end month (28 or 29 February; 30 April plus one month is 31 May).
 * - Working days skip Saturdays and Sundays, not public holidays.
 * - Buyout estimate: monthly pay ÷ 30 × days bought out.
 */
import { letterDate } from "@/lib/text/fill";
import { addBusinessDays, addDays, daysBetween, isISODate, isWeekend, toBusinessDay } from "@/lib/tools/tracker/dates";

export type NoticeUnit = "days" | "weeks" | "months";
export type DayCount = "calendar" | "working";
export type PayBasis = "gross" | "basic";

export interface NoticeInput {
  /** the day you hand in your resignation, YYYY-MM-DD */
  resignDate: string;
  amount: number;
  unit: NoticeUnit;
  /** how days (notice in days, leave, buyout) are counted */
  dayCount: DayCount;
  /** count the resignation day as the first day of notice */
  includeResignDay: boolean;
  /** leave days set off against notice */
  leaveDays: number;
  /** notice days bought out */
  buyoutDays: number;
  /** monthly pay used for the buyout (basic or gross, as the contract says) */
  monthlyPay: number;
  payBasis: PayBasis;
}

export const EMPTY_NOTICE: NoticeInput = {
  resignDate: "",
  amount: 30,
  unit: "days",
  dayCount: "calendar",
  includeResignDay: false,
  leaveDays: 0,
  buyoutDays: 0,
  monthlyPay: 0,
  payBasis: "gross",
};

export const MAX_NOTICE: Record<NoticeUnit, number> = { days: 730, weeks: 104, months: 24 };
export const BUYOUT_DIVISOR = 30;

export interface NoticeResult {
  ok: true;
  /** first day of notice */
  start: string;
  /** last day of the full notice period */
  end: string;
  /** last day you work after leave and buyout (never before the resignation date) */
  lastWorkingDay: string;
  /** calendar days from start to end, both included */
  calendarDays: number;
  /** Monday to Friday days from start to end, both included */
  workingDays: number;
  leaveApplied: number;
  buyoutApplied: number;
  /** leave + buyout cover the whole notice */
  coveredAll: boolean;
  /** months: the end date was moved to the last day of the month */
  monthEnd: boolean;
  /** pay ÷ 30 × buyout days, or null without pay or buyout */
  buyoutCost: number | null;
  notes: string[];
}

export type NoticeOutcome = NoticeResult | { ok: false; error: string };

function parts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [y, m, d];
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Add whole months, date to date. If the day does not exist in the target month, or `iso` is the
 * last day of its month, the result is the last day of the target month. Returns the date and
 * whether the day of the month changed (moved to the month end).
 */
export function addMonths(iso: string, n: number): { date: string; monthEnd: boolean } {
  const [y, m, d] = parts(iso);
  const total = m - 1 + n;
  const ty = y + Math.floor(total / 12);
  const tm = (((total % 12) + 12) % 12) + 1;
  const last = daysInMonth(ty, tm);
  const wasLast = d === daysInMonth(y, m);
  const day = wasLast ? last : Math.min(d, last);
  return { date: `${pad(ty, 4)}-${pad(tm)}-${pad(day)}`, monthEnd: day !== d };
}

/** Monday to Friday days from a to b, both included (0 when b is before a). */
export function countWorkingDays(a: string, b: string): number {
  if (b < a) return 0;
  const total = daysBetween(a, b) + 1;
  let count = Math.floor(total / 7) * 5;
  let d = addDays(a, Math.floor(total / 7) * 7);
  while (d <= b) {
    if (!isWeekend(d)) count++;
    d = addDays(d, 1);
  }
  return count;
}

const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function wholeNumber(v: number): number | null {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return null;
  return Math.floor(v);
}

export function computeNotice(input: NoticeInput): NoticeOutcome {
  const p = { ...EMPTY_NOTICE, ...input };
  if (!isISODate(p.resignDate)) return { ok: false, error: "Pick the date you resign (or plan to)." };
  const unit: NoticeUnit = p.unit === "weeks" || p.unit === "months" ? p.unit : "days";
  const amount = wholeNumber(p.amount);
  if (amount === null) return { ok: false, error: "Enter your notice period as a whole number, 0 or more." };
  if (amount > MAX_NOTICE[unit]) return { ok: false, error: `That notice period looks too long. The most this calculator takes is ${MAX_NOTICE[unit]} ${unit}.` };
  const leave = wholeNumber(p.leaveDays);
  const buyout = wholeNumber(p.buyoutDays);
  if (leave === null || buyout === null) return { ok: false, error: "Leave and buyout days must be whole numbers, 0 or more." };
  const working = p.dayCount === "working";

  const resign = p.resignDate;
  const base = p.includeResignDay ? addDays(resign, -1) : resign;
  const start = addDays(base, 1);

  let end: string;
  let monthEnd = false;
  if (unit === "months") {
    const r = addMonths(base, amount);
    end = r.date;
    monthEnd = r.monthEnd && amount > 0;
  } else if (unit === "weeks") {
    end = addDays(base, amount * 7);
  } else {
    end = working ? addBusinessDays(base, amount) : addDays(base, amount);
  }
  if (end < resign) end = resign;

  /* Leave and buyout shorten the notice you work. In working-day mode they count Monday to Friday
     back from the last weekday of the notice. */
  const effectiveEnd = working ? (toBusinessDay(end, true) < resign ? resign : toBusinessDay(end, true)) : end;
  const available = working ? countWorkingDays(addDays(resign, 1), effectiveEnd) : daysBetween(resign, end);
  const leaveApplied = Math.min(leave, available);
  const buyoutApplied = Math.min(buyout, available - leaveApplied);
  const reduce = leaveApplied + buyoutApplied;
  let lastWorkingDay = reduce === 0 ? effectiveEnd : working ? addBusinessDays(effectiveEnd, -reduce) : addDays(end, -reduce);
  if (lastWorkingDay < resign) lastWorkingDay = resign;
  const coveredAll = reduce > 0 && reduce >= available;

  const pay = typeof p.monthlyPay === "number" && Number.isFinite(p.monthlyPay) && p.monthlyPay > 0 ? p.monthlyPay : 0;
  const buyoutCost = pay > 0 && buyoutApplied > 0 ? Math.round((pay / BUYOUT_DIVISOR) * buyoutApplied * 100) / 100 : null;

  const calendarDays = end < start ? 0 : daysBetween(start, end) + 1;
  const workingDays = countWorkingDays(start, end);

  const notes: string[] = [];
  if (monthEnd) notes.push("The notice ends on the last day of the month: either that date does not exist in the end month, or you resign on the last day of a month.");
  if (!working && isWeekend(lastWorkingDay) && lastWorkingDay > resign) {
    const fri = toBusinessDay(lastWorkingDay, true);
    notes.push(
      `Your last day falls on a ${WEEKDAY[new Date(`${lastWorkingDay}T00:00:00Z`).getUTCDay()]}. If you do not work weekends, your last day at work is probably the Friday before (${letterDate(fri)}). Ask HR which date goes on your relieving letter.`,
    );
  }
  if (leave > leaveApplied || buyout > buyoutApplied) notes.push("Your leave and buyout days are more than the notice left, so only the days needed are counted.");
  if (coveredAll) notes.push("Leave and buyout cover your whole notice. If your employer agrees, you could be released on the day you resign.");
  if (working) notes.push("Working days skip Saturdays and Sundays but not public holidays. Move the date if a holiday falls inside your notice and your contract excludes it.");

  return {
    ok: true,
    start,
    end,
    lastWorkingDay,
    calendarDays,
    workingDays,
    leaveApplied,
    buyoutApplied,
    coveredAll,
    monthEnd,
    buyoutCost,
    notes,
  };
}

/** "30 days", "30 working days", "1 month", "2 weeks". */
export function noticeLabel(amount: number, unit: NoticeUnit, dayCount: DayCount = "calendar"): string {
  const n = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  if (unit === "months") return `${n} ${n === 1 ? "month" : "months"}`;
  if (unit === "weeks") return `${n} ${n === 1 ? "week" : "weeks"}`;
  return `${n} ${dayCount === "working" ? "working " : ""}${n === 1 ? "day" : "days"}`;
}
