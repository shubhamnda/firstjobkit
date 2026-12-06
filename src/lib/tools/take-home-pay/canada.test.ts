import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { calcCanada } from "./canada.ts";

const near = (actual: number, expected: number, label: string) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${label}: expected ${expected}, got ${actual}`);
const line = (c: { lines: { label: string; amount: number }[] }, label: string) => c.lines.find((l) => l.label === label)?.amount ?? 0;

test("Canada $60,000, Ontario", () => {
  const c = calcCanada({ gross: 60_000, province: "on" });
  near(line(c, "CPP contributions"), 3_361.75, "5.95% x 56,500");
  near(line(c, "Employment Insurance (EI)"), 978, "1.63%");
  // taxable 59,435; 8,380.18 - 14% x (16,452 + 2,796.75 + 978 + 1,501)
  near(line(c, "Federal income tax"), 5_338.295, "federal");
  // 3,269.9765 - 5.05% x (12,747 + 2,796.75 + 978)
  near(line(c, "Ontario income tax"), 2_435.628125, "ontario");
  near(line(c, "Ontario Health Premium"), 600, "OHP");
  near(c.net, 47_286.326875, "net");
});

test("Canada $100,000, British Columbia: CPP2 and EI maximum", () => {
  const c = calcCanada({ gross: 100_000, province: "bc" });
  near(line(c, "CPP contributions"), 4_230.45, "max CPP");
  near(line(c, "CPP2 contributions"), 416, "max CPP2");
  near(line(c, "Employment Insurance (EI)"), 1_123.07, "max EI");
  near(line(c, "Federal income tax"), 13_301.5972, "federal");
  near(line(c, "British Columbia income tax"), 5_431.748688, "bc");
  near(c.net, 75_497.134112, "net");
});

test("Canada $60,000, Quebec: QPP, QPIP and the federal abatement", () => {
  const c = calcCanada({ gross: 60_000, province: "qc" });
  near(line(c, "QPP contributions"), 3_616, "6.4% x 56,500");
  near(line(c, "Employment Insurance (EI)"), 780, "1.30%");
  near(line(c, "Quebec Parental Insurance (QPIP)"), 296.4, "0.494%");
  near(line(c, "Federal income tax (after Quebec abatement)"), 4_416.25154, "federal less 16.5%");
  near(line(c, "Quebec income tax"), 5_760.16, "quebec");
  near(c.net, 45_131.18846, "net");
});

test("Canada $50,000, Alberta: 8% first bracket, credits at 10%", () => {
  const c = calcCanada({ gross: 50_000, province: "ab" });
  // CPP 5.95% x 46,500 = 2,766.75 (base 2,301.75, enhanced 465); EI 815; taxable 49,535
  // AB: 8% x 49,535 - 10% x (22,323 + 2,301.75 + 815)
  near(line(c, "Alberta income tax"), 3_962.8 - 2_543.975, "alberta");
});
