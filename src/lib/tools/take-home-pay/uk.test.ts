import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcUK } from "./uk.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("UK £30,000, England, no loan", () => {
  const c = calcUK({ gross: 30_000, region: "ruk", plan: "none", postgrad: false });
  near(line(c, "Income tax"), 3_486, "20% x 17,430");
  near(line(c, "National Insurance"), 1_394.4, "8% x 17,430");
  near(c.net, 25_119.6, "net");
});

test("UK £60,000, England, Plan 2", () => {
  const c = calcUK({ gross: 60_000, region: "ruk", plan: "plan2", postgrad: false });
  near(line(c, "Income tax"), 7_540 + 3_892, "basic + higher");
  near(line(c, "National Insurance"), 3_016 + 194.6, "8% to UEL + 2% above");
  near(line(c, "Student loan (Plan 2)"), 2_837.7, "9% x 31,530");
  near(c.net, 42_519.7, "net");
});

test("UK £40,000, Scotland", () => {
  const c = calcUK({ gross: 40_000, region: "scotland", plan: "none", postgrad: false });
  // taxable 27,430: 19% x 2,827 + 20% x 12,094 + 21% x 12,509
  near(line(c, "Income tax (Scottish rates)"), 537.13 + 2_418.8 + 2_626.89, "scottish tax");
  near(c.net, 40_000 - 5_582.82 - 2_194.4, "net");
});

test("UK £110,000, England: personal allowance taper; postgraduate loan; pension", () => {
  const c = calcUK({ gross: 110_000, region: "ruk", plan: "none", postgrad: false });
  // allowance 12,570 - 5,000 = 7,570; taxable 102,430
  near(line(c, "Income tax"), 7_540 + 25_892, "tax with tapered allowance");
  near(c.net, 72_357.4, "net");
  const pg = calcUK({ gross: 30_000, region: "ruk", plan: "plan1", postgrad: true, pensionPct: 5 });
  near(line(pg, "Postgraduate loan"), 540, "6% x 9,000");
  near(line(pg, "Student loan (Plan 1)"), 354.15, "9% x 3,935");
  near(line(pg, "Workplace pension (yours)"), 1_500, "5%");
  near(line(pg, "Income tax"), (28_500 - 12_570) * 0.2, "pension before tax");
  near(line(pg, "National Insurance"), 1_394.4, "pension does not reduce NI");
});
