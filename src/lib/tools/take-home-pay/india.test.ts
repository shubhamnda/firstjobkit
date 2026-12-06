import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcIndia, indiaTax } from "./india.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("India ₹10 lakh gross, new regime: 87A rebate means no tax", () => {
  const c = calcIndia({ mode: "gross", amount: 1_000_000, regime: "new", basicPct: 50, pf: "full", professionalTax: 2_500 });
  near(line(c, "Income tax"), 0, "tax");
  near(line(c, "Employee PF (EPF)"), 60_000, "12% of 5,00,000 basic");
  near(c.net, 937_500, "net");
});

test("India ₹15 lakh gross, new regime, PF on ₹15,000 basic", () => {
  const c = calcIndia({ mode: "gross", amount: 1_500_000, regime: "new", basicPct: 40, pf: "capped", professionalTax: 0 });
  // taxable 14,25,000: 5% x 4L + 10% x 4L + 15% x 2.25L
  near(line(c, "Income tax"), 93_750, "slab tax");
  near(line(c, "Health and education cess (4%)"), 3_750, "cess");
  near(line(c, "Employee PF (EPF)"), 21_600, "12% x 1,80,000");
  near(c.net, 1_380_900, "net");
});

test("India new regime marginal relief just above ₹12 lakh", () => {
  const c = calcIndia({ mode: "gross", amount: 1_290_000, regime: "new", basicPct: 40, pf: "none", professionalTax: 0 });
  // taxable 12,15,000: slab tax 62,250 but capped at the 15,000 above 12 lakh
  near(line(c, "Income tax"), 15_000, "marginal relief");
  near(c.net, 1_290_000 - 15_600, "net");
});

test("India ₹10 lakh gross, old regime with PF in 80C and professional tax", () => {
  const c = calcIndia({ mode: "gross", amount: 1_000_000, regime: "old", basicPct: 50, pf: "full", professionalTax: 2_500, otherDeductions: 0 });
  // taxable 10,00,000 - 50,000 - 2,500 - 60,000 = 8,87,500: 12,500 + 20% x 3,87,500
  near(line(c, "Income tax"), 90_000, "old regime tax");
  near(c.net, 843_900, "net");
});

test("India CTC ₹12 lakh: employer PF and gratuity come out of CTC", () => {
  const c = calcIndia({ mode: "ctc", amount: 1_200_000, regime: "new", basicPct: 40, pf: "full", employerPfInCtc: true, gratuityInCtc: true, professionalTax: 0 });
  // basic 4,80,000; employer PF 57,600; gratuity 23,088; gross 11,19,312
  near(c.breakdown.gross, 1_119_312, "gross");
  near(c.net, 1_119_312 - 57_600, "net");
});

test("India surcharge marginal relief just above ₹50 lakh", () => {
  // new regime slab tax at 50L taxable: 20k+40k+60k+80k+100k+30% x 26L = 10,80,000
  const at = indiaTax(5_000_000, "new");
  near(at.tax, 1_080_000, "tax at 50L");
  near(at.surcharge, 0, "no surcharge at 50L");
  const above = indiaTax(5_010_000, "new");
  // full surcharge would be 10% x 10,83,000; relief caps tax+surcharge at 10,80,000 + 10,000
  near(above.tax + above.surcharge, 1_090_000, "capped by marginal relief");
});
