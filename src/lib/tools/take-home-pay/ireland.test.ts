import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcIreland } from "./ireland.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("Ireland €40,000", () => {
  const c = calcIreland({ gross: 40_000 });
  near(line(c, "Income tax (PAYE, after credits)"), 4_000, "8,000 - 4,000 credits");
  // 0.5% x 12,012 + 2% x 15,370 + 3% x 12,618
  near(line(c, "Universal Social Charge (USC)"), 60.06 + 307.4 + 378.54, "usc");
  near(line(c, "PRSI"), 1_680, "4.2%");
  near(c.net, 33_574, "net");
});

test("Ireland €80,000: higher rate and 8% USC", () => {
  const c = calcIreland({ gross: 80_000 });
  near(line(c, "Income tax (PAYE, after credits)"), 19_200, "8,800 + 14,400 - 4,000");
  near(line(c, "Universal Social Charge (USC)"), 2_443.8, "usc");
  near(c.net, 54_996.2, "net");
});

test("Ireland €12,000: USC exempt, PRSI exempt", () => {
  const c = calcIreland({ gross: 12_000 });
  near(line(c, "Universal Social Charge (USC)"), 0, "usc exempt");
  near(line(c, "PRSI"), 0, "under €352 a week");
  near(line(c, "Income tax (PAYE, after credits)"), 0, "credits cover the tax");
  near(c.net, 12_000, "net");
});
