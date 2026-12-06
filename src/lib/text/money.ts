/**
 * Money and number formatting for the pay tools (take-home pay, offer comparison, salary converter,
 * negotiation script). Intl only, no network.
 */

export interface CurrencyOption {
  code: string;
  name: string;
  locale: string;
}

/** Currencies students most often see in offers; any ISO code also works with formatMoney. */
export const CURRENCIES: CurrencyOption[] = [
  { code: "USD", name: "US dollar", locale: "en-US" },
  { code: "EUR", name: "Euro", locale: "en-IE" },
  { code: "GBP", name: "Pound sterling", locale: "en-GB" },
  { code: "INR", name: "Indian rupee", locale: "en-IN" },
  { code: "CAD", name: "Canadian dollar", locale: "en-CA" },
  { code: "AUD", name: "Australian dollar", locale: "en-AU" },
  { code: "SGD", name: "Singapore dollar", locale: "en-SG" },
  { code: "NZD", name: "New Zealand dollar", locale: "en-NZ" },
  { code: "CHF", name: "Swiss franc", locale: "de-CH" },
  { code: "JPY", name: "Japanese yen", locale: "ja-JP" },
  { code: "CNY", name: "Chinese yuan", locale: "zh-CN" },
  { code: "HKD", name: "Hong Kong dollar", locale: "en-HK" },
  { code: "AED", name: "UAE dirham", locale: "en-AE" },
  { code: "ZAR", name: "South African rand", locale: "en-ZA" },
  { code: "BRL", name: "Brazilian real", locale: "pt-BR" },
  { code: "MXN", name: "Mexican peso", locale: "es-MX" },
  { code: "NGN", name: "Nigerian naira", locale: "en-NG" },
  { code: "PHP", name: "Philippine peso", locale: "en-PH" },
  { code: "PKR", name: "Pakistani rupee", locale: "en-PK" },
  { code: "BDT", name: "Bangladeshi taka", locale: "en-BD" },
  { code: "SEK", name: "Swedish krona", locale: "sv-SE" },
  { code: "PLN", name: "Polish zloty", locale: "pl-PL" },
];

export const currencyLocale = (code: string) => CURRENCIES.find((c) => c.code === code)?.locale ?? "en-US";

const cache = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, locale: string, digits: number): Intl.NumberFormat {
  const key = `${currency}|${locale}|${digits}`;
  let f = cache.get(key);
  if (!f) {
    try {
      f = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits });
    } catch {
      f = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    }
    cache.set(key, f);
  }
  return f;
}

/**
 * Format an amount in a currency. Whole units by default; pass digits: 2 for hourly rates.
 * Non-finite values print as a dash.
 */
export function formatMoney(amount: number, currency: string, opts: { locale?: string; digits?: number } = {}): string {
  if (!Number.isFinite(amount)) return "–";
  const locale = opts.locale ?? currencyLocale(currency);
  const digits = opts.digits ?? 0;
  const value = Math.abs(amount) < 0.5 / 10 ** digits ? 0 : amount;
  return formatter(currency, locale, digits).format(value);
}

/** Format a share (0.234) as a percentage ("23.4%"). */
export function formatPct(share: number, digits = 1): string {
  if (!Number.isFinite(share)) return "–";
  return `${(share * 100).toFixed(digits).replace(/\.0+$/, "")}%`;
}

/**
 * Read a number a person typed: allows thousands separators, spaces and a trailing k (thousand),
 * L / lakh / LPA (hundred thousand) or cr / crore (ten million). Returns NaN for empty or invalid text.
 */
export function parseAmount(text: string): number {
  const t = text.trim().toLowerCase().replace(/[,_\s]/g, "").replace(/^[^\d.-]+/, "");
  if (!t) return NaN;
  const m = t.match(/^(-?\d*\.?\d+)(k|l|lakh|lakhs|lac|lpa|cr|crore|crores|m)?$/);
  if (!m) return NaN;
  const n = Number(m[1]);
  switch (m[2]) {
    case "k":
      return n * 1_000;
    case "l":
    case "lakh":
    case "lakhs":
    case "lac":
    case "lpa":
      return n * 100_000;
    case "cr":
    case "crore":
    case "crores":
      return n * 10_000_000;
    case "m":
      return n * 1_000_000;
    default:
      return n;
  }
}
