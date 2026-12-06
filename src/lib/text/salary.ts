/**
 * Pay statements in job posts, in many currencies and shapes:
 * "$80,000 - $100,000 a year", "£28k–£32k", "€45k",
 * "₹6-8 LPA", "INR 12 lakh per annum", "Rs. 25,000/month", "S$4,500 per month", "$25/hr",
 * "CTC: 10 LPA", "stipend of 15,000 per month". Dot-grouped amounts ("45.000") are not read.
 *
 * `extractSalaries(text)` returns each statement with currency (ISO code or null), min, max and
 * period. `formatSalary` prints one, with Indian amounts in lakh.
 */

export type PayPeriod = "year" | "month" | "week" | "day" | "hour";

export interface SalaryMention {
  /** ISO 4217 code, or null when no currency is written */
  currency: string | null;
  min: number;
  /** null for a single figure */
  max: number | null;
  period: PayPeriod | null;
  text: string;
  start: number;
  end: number;
}

const CUR = "(US\\$|USD|C\\$|CA\\$|CAD|A\\$|AU\\$|AUD|S\\$|SGD|NZ\\$|NZD|HK\\$|HKD|\\$|£|GBP|€|EUR|₹|Rs\\.?|INR|AED|CHF|JPY|¥|MYR|RM|PHP|₱|ZAR|SEK|NOK|DKK|PLN)";
const AMT = "(\\d{1,3}(?:,\\d{2,3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)\\s*(k|K|mn|m|M|L|lakhs?|lacs?|lpa|LPA|cr|crores?)?(?![\\w])";

const SALARY_RE = new RegExp(
  `(?:${CUR}\\s?)?${AMT}(?:\\s?${CUR}(?![\\w$]))?(?:\\s*(?:-|–|—|to)\\s*(?:${CUR}\\s?)?${AMT}(?:\\s?${CUR}(?![\\w$]))?)?`,
  "g",
);

const CODE: Record<string, string> = {
  "us$": "USD", usd: "USD", $: "USD", "c$": "CAD", "ca$": "CAD", cad: "CAD", "a$": "AUD", "au$": "AUD", aud: "AUD",
  "s$": "SGD", sgd: "SGD", "nz$": "NZD", nzd: "NZD", "hk$": "HKD", hkd: "HKD", "£": "GBP", gbp: "GBP", "€": "EUR",
  eur: "EUR", "₹": "INR", rs: "INR", "rs.": "INR", inr: "INR", aed: "AED", chf: "CHF", jpy: "JPY", "¥": "JPY",
  myr: "MYR", rm: "MYR", php: "PHP", "₱": "PHP", zar: "ZAR", sek: "SEK", nok: "NOK", dkk: "DKK", pln: "PLN",
};

const UNIT: Record<string, number> = { k: 1e3, m: 1e6, mn: 1e6, l: 1e5, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, lpa: 1e5, cr: 1e7, crore: 1e7, crores: 1e7 };

const PAY_WORDS = /(?:salary|pay|paid|compensation|stipend|ctc|wage|wages|rate|remuneration|package|earn|earning|ote|base|bonus|range|per annum|p\.a\.)/i;

function periodAfter(tail: string): PayPeriod | null {
  const m = tail.match(
    /^\s*(?:(?:\/|per|a|an|each|every)\s*(year|yr|annum|month|mo|mth|week|wk|day|hour|hr)\b|(annually|annual|yearly|per annum|p\.?\s?a\.?(?![a-z])|pa\b|monthly|per month|weekly|daily|hourly|an hour|a year|a month)|(?:\(|,)?\s*(?:ctc|gross|base)?\s*(?:\/|per|a)\s*(year|month|hour|annum))/i,
  );
  if (!m) return null;
  const w = (m[1] ?? m[2] ?? m[3] ?? "").toLowerCase().replace(/[\s.]/g, "");
  if (/^(year|yr|annum|annually|annual|yearly|perannum|pa|ayear)$/.test(w)) return "year";
  if (/^(month|mo|mth|monthly|permonth|amonth)$/.test(w)) return "month";
  if (/^(week|wk|weekly)$/.test(w)) return "week";
  if (/^(day|daily)$/.test(w)) return "day";
  if (/^(hour|hr|hourly|anhour)$/.test(w)) return "hour";
  return null;
}

/** Find pay statements in a text. */
export function extractSalaries(text: string): SalaryMention[] {
  const out: SalaryMention[] = [];
  SALARY_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SALARY_RE.exec(text))) {
    const [whole, c1, a1, u1, c2, c3, a2, u2, c4] = m;
    if (!a1) continue;
    const curRaw = c1 ?? c2 ?? c3 ?? c4 ?? null;
    const unit1 = u1?.toLowerCase() ?? null;
    const unit2 = u2?.toLowerCase() ?? null;
    const unitAny = unit1 ?? unit2;
    const start = m.index;
    const end = start + whole.trimEnd().length;
    const before = text.slice(Math.max(0, start - 40), start);
    const after = text.slice(end, end + 30);
    const period0 = periodAfter(after);
    const indianUnit = unitAny != null && /^(l|lakhs?|lacs?|lpa|cr|crores?)$/.test(unitAny);
    const hasContext = PAY_WORDS.test(before) || PAY_WORDS.test(after.slice(0, 15));
    // a bare number needs a currency, an Indian unit, or pay words around it
    if (!curRaw && !indianUnit && !(hasContext && (period0 || unitAny))) continue;
    // "L" alone is risky ("5L" is fine, "Level 5L" rare); "m" without currency is often metres
    if (!curRaw && unitAny === "m") continue;
    const n1 = parseFloat(a1.replace(/,/g, ""));
    const n2 = a2 ? parseFloat(a2.replace(/,/g, "")) : null;
    // a unit written once applies to both ends ("6-8 LPA", "$80-100k")
    const mul1 = UNIT[unit1 ?? unit2 ?? ""] ?? 1;
    const mul2 = UNIT[unit2 ?? unit1 ?? ""] ?? 1;
    let min = n1 * mul1;
    let max = n2 != null ? n2 * mul2 : null;
    if (max != null && max < min) [min, max] = [max, min];
    if (min <= 0) continue;
    // years and small counts are not pay ("2025", "3 years")
    if (!curRaw && !unitAny && min >= 1900 && min <= 2100) continue;
    if (/^\s*(?:years?|yrs?|months?|days?|hours?|weeks?|%|percent|people|employees|users|customers|countries|offices)\b/i.test(after) && !period0) continue;
    let currency = curRaw ? (CODE[curRaw.toLowerCase()] ?? null) : null;
    if (!currency && indianUnit) currency = "INR";
    let period = period0;
    if (!period && unitAny === "lpa") period = "year";
    if (!period && /\bLPA\b|per annum|\bp\.a\./i.test(after.slice(0, 12))) period = "year";
    out.push({ currency, min, max, period, text: whole.trim(), start, end });
  }
  return out;
}

const PERIOD_WORD: Record<PayPeriod, string> = { year: "a year", month: "a month", week: "a week", day: "a day", hour: "an hour" };

function money(n: number, currency: string | null): string {
  if (!currency) return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(n);
  const locale = currency === "INR" ? "en-IN" : "en";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
      minimumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n}`;
  }
}

function lakh(n: number): string {
  const v = n / 1e5;
  return (Math.round(v * 100) / 100).toString();
}

/** "₹6–8 lakh a year", "$80,000–$100,000 a year", "£2,000 a month" */
export function formatSalary(s: Pick<SalaryMention, "currency" | "min" | "max" | "period">): string {
  const p = s.period ? ` ${PERIOD_WORD[s.period]}` : "";
  if (s.currency === "INR" && s.min >= 1e5 && (s.period === "year" || s.period == null)) {
    const range = s.max != null ? `${lakh(s.min)}–${lakh(s.max)}` : lakh(s.min);
    return `₹${range} lakh${p}`;
  }
  if (s.max != null) return `${money(s.min, s.currency)}–${money(s.max, s.currency)}${p}`;
  return `${money(s.min, s.currency)}${p}`;
}
