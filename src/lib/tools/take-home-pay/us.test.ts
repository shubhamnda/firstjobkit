import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcUS } from "./us.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("US $60,000, Texas: federal, Social Security and Medicare only", () => {
  const c = calcUS({ gross: 60_000, state: "tx" });
  // taxable 60,000 - 16,100 = 43,900; 10% x 12,400 + 12% x 31,500
  near(line(c, "Federal income tax"), 1_240 + 3_780, "federal");
  near(line(c, "Social Security"), 3_720, "social security");
  near(line(c, "Medicare"), 870, "medicare");
  near(c.net, 50_390, "net");
});

test("US $100,000, California: state tax, exemption credit and SDI", () => {
  const c = calcUS({ gross: 100_000, state: "ca" });
  // federal taxable 83,900: 1,240 + 4,560 + 22% x 33,500
  near(line(c, "Federal income tax"), 13_170, "federal");
  // CA taxable 94,294: 110.79 + 303.70 + 607.52 + 965.40 + 1,214.56 + 2,006.01 - 153
  near(line(c, "California income tax"), 5_054.98, "california");
  near(line(c, "California SDI"), 1_200, "sdi");
  near(c.net, 72_925.02, "net");
});

test("US $250,000, no state tax: wage base cap and additional Medicare", () => {
  const c = calcUS({ gross: 250_000, state: "notax" });
  // taxable 233,900: 1,240 + 4,560 + 12,166 + 23,058 + 32% x 32,125
  near(line(c, "Federal income tax"), 51_304, "federal");
  near(line(c, "Social Security"), 11_439, "social security capped at 184,500");
  near(line(c, "Medicare"), 3_625 + 450, "medicare + 0.9% over 200k");
  near(c.net, 183_182, "net");
});

test("US flat state rate and New York City", () => {
  const flat = calcUS({ gross: 60_000, state: "flat", flatRate: 5 });
  near(line(flat, "State income tax (your rate)"), 3_000, "flat 5%");
  const ny = calcUS({ gross: 60_000, state: "ny", nyc: true });
  // NY taxable 52,000: 4% x 8,500 + 4.5% x 3,200 + 5.25% x 2,200 + 5.5% x 38,100
  near(line(ny, "New York State income tax"), 340 + 144 + 115.5 + 2_095.5, "NY state");
  // NYC: 3.078% x 12,000 + 3.762% x 13,000 + 3.819% x 25,000 + 3.876% x 2,000
  near(line(ny, "New York City income tax"), 369.36 + 489.06 + 954.75 + 77.52, "NYC");
  near(line(ny, "NY disability (SDI)"), 31.2, "SDI cap");
  near(line(ny, "NY Paid Family Leave"), 232.8, "PFL");
});
