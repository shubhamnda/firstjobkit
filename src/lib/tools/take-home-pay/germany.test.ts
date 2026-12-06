import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcGermany, germanIncomeTax } from "./germany.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("German tariff 2026 zones", () => {
  assert.equal(germanIncomeTax(12_348), 0);
  // zone 2 at 17,799: (914.51 x 0.5451 + 1,400) x 0.5451 = 1,034.87
  assert.equal(germanIncomeTax(17_799), 1_034);
  // zone 4: 0.42 x 81,866 - 11,135.63
  assert.equal(germanIncomeTax(81_866), 23_248);
});

test("Germany €50,000, childless, no church tax", () => {
  const c = calcGermany({ gross: 50_000, church: "none", childless: true });
  // taxable 50,000 - 1,266 - 4,650 - 4,225 - 1,200 = 38,659; z = 2.086
  near(line(c, "Income tax (Lohnsteuer)"), 6_788, "income tax");
  near(line(c, "Solidarity surcharge"), 0, "soli under the limit");
  near(line(c, "Health insurance"), 4_375, "8.75%");
  near(line(c, "Long-term care insurance"), 1_200, "2.4%");
  near(line(c, "Pension insurance"), 4_650, "9.3%");
  near(line(c, "Unemployment insurance"), 650, "1.3%");
  near(c.net, 32_337, "net");
});

test("Germany €100,000, church tax 9%: ceilings and soli phase-in", () => {
  const c = calcGermany({ gross: 100_000, church: "9", childless: true });
  near(line(c, "Income tax (Lohnsteuer)"), 23_248, "income tax");
  near(line(c, "Solidarity surcharge"), 344.862, "11.9% x (23,248 - 20,350)");
  near(line(c, "Church tax"), 2_092.32, "9%");
  near(line(c, "Health insurance"), 6_103.125, "capped at 69,750");
  near(c.net, 55_937.693, "net");
});

test("Germany €30,000 with children (no care surcharge)", () => {
  const c = calcGermany({ gross: 30_000, church: "none", childless: false });
  // taxable 30,000 - 1,266 - 2,790 - 2,535 - 540 = 22,869
  near(line(c, "Income tax (Lohnsteuer)"), 2_294, "income tax");
  near(c.net, 30_000 - 2_294 - 6_345, "net");
});
