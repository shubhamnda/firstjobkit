import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcSingapore } from "./singapore.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("Singapore citizen, 25, $60,000", () => {
  const c = calcSingapore({ gross: 60_000, status: "citizen", age: "55" });
  near(line(c, "CPF (employee share)"), 12_000, "20% x 5,000 x 12");
  // chargeable 47,000: 200 + 350 + 7% x 7,000
  near(line(c, "Income tax"), 1_040, "tax");
  near(c.net, 46_960, "net");
});

test("Singapore citizen, 25, $120,000: CPF ordinary wage ceiling", () => {
  const c = calcSingapore({ gross: 120_000, status: "citizen", age: "55" });
  near(line(c, "CPF (employee share)"), 19_200, "20% x 8,000 x 12");
  // chargeable 99,800: 3,350 + 11.5% x 19,800
  near(line(c, "Income tax"), 5_627, "tax");
  near(c.net, 95_173, "net");
});

test("Singapore foreigner, $60,000: no CPF", () => {
  const c = calcSingapore({ gross: 60_000, status: "foreigner", age: "55" });
  near(line(c, "CPF (employee share)"), 0, "no CPF");
  near(line(c, "Income tax"), 1_880, "550 + 7% x 19,000");
  near(c.net, 58_120, "net");
});
