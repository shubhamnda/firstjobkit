/**
 * Site visits shown on the home page, copied from the Cloudflare dashboard (Analytics > Visitors).
 * The site launched in early December 2026, so the last-30-days figure is the total so far.
 * To update: put the new "Total visits" figure here. The page rounds it down to the thousand.
 */
export const VISITS = { total: 27020, asOf: "2026-12-22" };

/** 27020 -> "27,000+" */
export function visitsLabel(n = VISITS.total): string {
  const step = n >= 1000 ? 1000 : 100;
  return `${(Math.floor(n / step) * step).toLocaleString("en")}+`;
}
