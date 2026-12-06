/**
 * Calendar-date helpers working on "YYYY-MM-DD" strings in the user's local calendar.
 * Dates are parsed as UTC midnight internally so day arithmetic never drifts across time zones.
 */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isISODate(v: unknown): v is string {
  if (typeof v !== "string") return false;
  const m = ISO.exec(v);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** Today in the user's local calendar, as YYYY-MM-DD. Call from effects or handlers. */
export function todayISO(now: Date = new Date()): string {
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function toISO(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function toUTC(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUTC(d: Date): string {
  return toISO(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function addDays(iso: string, n: number): string {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTC(d);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(iso: string): number {
  return toUTC(iso).getUTCDay();
}

export const isWeekend = (iso: string) => {
  const w = weekday(iso);
  return w === 0 || w === 6;
};

/** Move n business days (Mon-Fri) from iso; n may be negative. Weekends only, not public holidays. */
export function addBusinessDays(iso: string, n: number): string {
  let d = iso;
  const step = n < 0 ? -1 : 1;
  let left = Math.abs(n);
  while (left > 0) {
    d = addDays(d, step);
    if (!isWeekend(d)) left--;
  }
  return d;
}

/** The same day if it is a weekday, otherwise the next Monday (or previous Friday with back=true). */
export function toBusinessDay(iso: string, back = false): string {
  let d = iso;
  while (isWeekend(d)) d = addDays(d, back ? -1 : 1);
  return d;
}

/** "5 Dec 2026" in the reader's own locale style. */
export function formatDate(iso: string, style: "medium" | "long" | "full" = "medium", locale?: string): string {
  if (!isISODate(iso)) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: style, timeZone: "UTC" }).format(toUTC(iso));
}

/** "Mon 7 Dec" style, short, for lists. */
export function formatShort(iso: string, locale?: string): string {
  if (!isISODate(iso)) return "";
  return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(toUTC(iso));
}

/** "today", "tomorrow", "in 3 days", "2 days ago" */
export function relativeDay(iso: string, today: string): string {
  const n = daysBetween(today, iso);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
