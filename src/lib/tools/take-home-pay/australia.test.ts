import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcAustralia } from "./australia.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("Australia $30,000: LITO and Medicare phase-in", () => {
  const c = calcAustralia({ gross: 30_000, help: false });
  near(line(c, "Income tax (after low income offset)"), 1_770 - 700, "15% x 11,800 - 700");
  near(line(c, "Medicare levy"), 277.8, "10% x (30,000 - 27,222)");
  near(c.net, 28_652.2, "net");
});

test("Australia $60,000", () => {
  const c = calcAustralia({ gross: 60_000, help: false });
  // 15% x 26,800 + 30% x 15,000 = 8,520; LITO 325 - 1.5% x 15,000 = 100
  near(line(c, "Income tax (after low income offset)"), 8_420, "tax");
  near(line(c, "Medicare levy"), 1_200, "2%");
  near(c.net, 50_380, "net");
});

test("Australia $100,000 with HELP debt", () => {
  const c = calcAustralia({ gross: 100_000, help: true });
  near(line(c, "Income tax (after low income offset)"), 20_520, "tax");
  near(line(c, "HELP (HECS) repayment"), 4_950, "15% x 33,000");
  near(c.net, 72_530, "net");
});
