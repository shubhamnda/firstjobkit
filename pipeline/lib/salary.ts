/** Salary extraction from structured ATS fields or clear text patterns. */
import type { CompactJob } from "../../src/lib/jobs/schema";
import { fold } from "./text";

export type Salary = NonNullable<CompactJob["sa"]>;
type Per = Salary["per"];

const SYMBOLS: [RegExp, string][] = [
  [/^(us\$|usd|\$)$/, "USD"],
  [/^(c\$|ca\$|cad|can\$)$/, "CAD"],
  [/^(a\$|au\$|aud)$/, "AUD"],
  [/^(s\$|sgd)$/, "SGD"],
  [/^(nz\$|nzd)$/, "NZD"],
  [/^(hk\$|hkd)$/, "HKD"],
  [/^(€|eur|euro|euros)$/, "EUR"],
  [/^(£|gbp)$/, "GBP"],
  [/^(₹|inr|rs\.?|rs)$/, "INR"],
  [/^(chf)$/, "CHF"],
  [/^(sek)$/, "SEK"],
  [/^(nok)$/, "NOK"],
  [/^(dkk)$/, "DKK"],
  [/^(pln|zl)$/, "PLN"],
  [/^(r\$|brl)$/, "BRL"],
  [/^(mxn)$/, "MXN"],
  [/^(aed)$/, "AED"],
  [/^(jpy|¥)$/, "JPY"],
];

function currencyOf(sym: string | undefined): string | null {
  if (!sym) return null;
  const s = sym.toLowerCase().replace(/\s+/g, "");
  for (const [re, c] of SYMBOLS) if (re.test(s)) return c;
  return null;
}

function num(s: string): number {
  let t = s.toLowerCase().replace(/\s+/g, "");
  let mult = 1;
  if (t.endsWith("k")) {
    mult = 1000;
    t = t.slice(0, -1);
  }
  // 120.000 (EU thousands) vs 12.5
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
  if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(",", ".");
  // Indian grouping 12,00,000
  if (/^\d{1,2}(,\d{2})+,\d{3}$/.test(t)) t = t.replace(/,/g, "");
  const n = parseFloat(t);
  return Number.isFinite(n) ? n * mult : NaN;
}

function periodOf(s: string): Per | null {
  const t = s.toLowerCase();
  if (/\b(hour|hr|hourly|stunde|heure|hora)\b|\/h\b/.test(t)) return "hour";
  if (/\b(month|monthly|mo|mth|monat|mois|mes|mensual\w*|p\.?m\.?)\b|\/m\b/.test(t)) return "month";
  if (/\b(year|yearly|annual|annually|annum|yr|pa|p\.?a\.?|jahr|an|ano|año|anual)\b|\/y\b/.test(t)) return "year";
  return null;
}

function sane(sa: Salary): Salary | undefined {
  let { min, max } = sa;
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
  const v = max ?? min;
  if (v === undefined || !Number.isFinite(v) || v <= 0) return undefined;
  const inr = sa.cur === "INR";
  const jpy = sa.cur === "JPY";
  const scale = inr ? 80 : jpy ? 150 : 1;
  const lim: Record<Per, [number, number]> = { hour: [3 * scale, 500 * scale], month: [100 * scale, 60000 * scale], year: [3000 * scale, 900000 * scale] };
  const [lo, hi] = lim[sa.per];
  if (v < lo || v > hi) return undefined;
  if (min !== undefined && min < lo / 3) return undefined;
  const out: Salary = { cur: sa.cur, per: sa.per };
  if (min !== undefined) out.min = Math.round(min);
  if (max !== undefined) out.max = Math.round(max);
  return { min: out.min, max: out.max, cur: out.cur, per: out.per };
}

/** Structured comp (Ashby / Lever / Recruitee). */
export function salaryFromStructured(min: unknown, max: unknown, currency: unknown, interval: unknown): Salary | undefined {
  const lo = typeof min === "number" ? min : typeof min === "string" ? parseFloat(min) : NaN;
  const hi = typeof max === "number" ? max : typeof max === "string" ? parseFloat(max) : NaN;
  if (!Number.isFinite(lo) && !Number.isFinite(hi)) return undefined;
  const cur = typeof currency === "string" && /^[A-Za-z]{3}$/.test(currency) ? currency.toUpperCase() : null;
  if (!cur) return undefined;
  const per = periodOf(String(interval ?? "").replace(/[-_]/g, " ")) ?? (Math.max(lo || 0, hi || 0) < 500 ? "hour" : "year");
  return sane({ min: Number.isFinite(lo) ? lo : undefined, max: Number.isFinite(hi) ? hi : undefined, cur, per });
}

const CUR = "(us\\$|c\\$|ca\\$|can\\$|a\\$|au\\$|s\\$|nz\\$|hk\\$|r\\$|\\$|€|£|₹|\\brs\\.?|usd|cad|aud|sgd|nzd|hkd|eur|gbp|inr|chf|sek|nok|dkk|pln|brl|mxn|aed)";
const AMT = "(\\d{1,3}(?:[.,]\\d{3})+(?:\\.\\d+)?|\\d{1,2}(?:,\\d{2})+,\\d{3}|\\d+(?:\\.\\d+)?)\\s*(k)?";
const SEP = "\\s*(?:-|–|—|to|bis|a|à)\\s*";
const PER = "(?:\\s*(?:\\/|per|an|a|p\\.?)\\s*(hour|hr|month|mo|year|yr|annum|week|day)\\b|\\s*(annually|yearly|monthly|hourly|p\\.?a\\.?|p\\.?m\\.?))?";
const KEYWORD = /\b(salary|salaries|pay|paid|compensation|comp|stipend|wage|wages|base|ctc|remuneration|gehalt|verguetung|salaire|remuneracion|salario|ote|earning|earnings|rate|hourly|range|package)\b/;

const RANGE_RE = new RegExp(`${CUR}\\s?${AMT}${SEP}(?:${CUR}\\s?)?${AMT}\\s*(${CUR.slice(1, -1)})?${PER}`, "gi");
const RANGE_SUFFIX_RE = new RegExp(`\\b${AMT}${SEP}${AMT}\\s*${CUR}${PER}`, "gi");
const SINGLE_PER_RE = new RegExp(`${CUR}\\s?${AMT}\\s*(${CUR.slice(1, -1)})?\\s*(?:\\/|per|an|a)\\s*(hour|hr|month|mo|year|yr|annum)\\b`, "gi");
const LPA_RE = /\b(\d+(?:\.\d+)?)\s*(?:(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(lpa|lakhs? per annum|lakhs? p\.?a\.?|lacs? per annum|lakhs?|lacs?)\b/gi;

function near(text: string, idx: number): boolean {
  const ctx = text.slice(Math.max(0, idx - 120), idx + 40);
  return KEYWORD.test(ctx);
}

function notMoneyRaised(text: string, end: number): boolean {
  const after = text.slice(end, end + 14);
  return !/^\s*(m|mm|bn|b|million|billion|mio|mrd|crore|cr)\b/i.test(after);
}

function inferPer(v: number, cur: string): Per {
  const s = cur === "INR" ? 80 : cur === "JPY" ? 150 : 1;
  if (v < 200 * s) return "hour";
  if (v < 15000 * s) return "month";
  return "year";
}

export function extractSalary(text: string): Salary | undefined {
  if (!text) return undefined;
  const t = fold(text).replace(/ /g, " ");

  for (const m of t.matchAll(RANGE_RE)) {
    const idx = m.index ?? 0;
    if (!notMoneyRaised(t, idx + m[0].length)) continue;
    const cur = currencyOf(m[1]) ?? currencyOf(m[4]) ?? currencyOf(m[7]);
    if (!cur) continue;
    let lo = num(m[2] + (m[3] ?? ""));
    let hi = num(m[5] + (m[6] ?? ""));
    if (m[3] && !m[6] && hi < 1000) hi *= 1000; // "$45k-55"
    if (m[6] && !m[3] && lo < 1000) lo *= 1000;
    const explicitPer = m[8] || m[9];
    if (!explicitPer && !near(t, idx)) continue;
    const per = (explicitPer && periodOf(explicitPer)) || inferPer(hi || lo, cur);
    const s = sane({ min: lo, max: hi, cur, per });
    if (s) return s;
  }
  for (const m of t.matchAll(RANGE_SUFFIX_RE)) {
    const idx = m.index ?? 0;
    const cur = currencyOf(m[5]);
    if (!cur || !near(t, idx)) continue;
    const lo = num(m[1] + (m[2] ?? ""));
    const hi = num(m[3] + (m[4] ?? ""));
    const explicitPer = m[6] || m[7];
    const per = (explicitPer && periodOf(explicitPer)) || inferPer(hi || lo, cur);
    const s = sane({ min: lo, max: hi, cur, per });
    if (s) return s;
  }
  for (const m of t.matchAll(LPA_RE)) {
    const idx = m.index ?? 0;
    const unit = m[3].toLowerCase();
    if (!/lpa|per annum|p\.?a/.test(unit) && !near(t, idx)) continue;
    const lo = parseFloat(m[1]) * 100000;
    const hi = m[2] ? parseFloat(m[2]) * 100000 : lo;
    const s = sane({ min: lo, max: hi, cur: "INR", per: "year" });
    if (s) return s;
  }
  for (const m of t.matchAll(SINGLE_PER_RE)) {
    const idx = m.index ?? 0;
    if (!notMoneyRaised(t, idx + m[0].length)) continue;
    const cur = currencyOf(m[1]) ?? currencyOf(m[4]);
    if (!cur) continue;
    const v = num(m[2] + (m[3] ?? ""));
    const per = periodOf(m[5]) ?? "year";
    const s = sane({ min: v, max: v, cur, per });
    if (s) return s;
  }
  return undefined;
}
