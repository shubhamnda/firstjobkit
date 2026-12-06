import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error TS5097: node --test --experimental-strip-types needs the explicit .ts extension
import { buildScript, listAsks, EMPTY_INPUT } from "./script.ts";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

test("lists asks and writes an email with the numbers", () => {
  const input = {
    ...EMPTY_INPUT,
    yourName: "Sam",
    contactName: "Priya",
    company: "Acme",
    role: "Data Analyst",
    offerBase: 70_000,
    askBase: 76_000,
    askStartDate: "1 September",
    competing: true,
    competingDetails: "Globex offered $74,000",
    readyToAccept: true,
  };
  assert.deepEqual(listAsks(input, money), ["a base salary of $76,000", "a start date of 1 September"]);
  const s = buildScript(input, money);
  assert.match(s.email, /^Hi Priya,/);
  assert.match(s.email, /- A base salary of \$76,000/);
  assert.match(s.email, /Globex offered \$74,000/);
  assert.match(s.email, /ready to accept/);
  assert.match(s.email, /Best regards,\nSam$/);
  assert.match(s.phone, /1\. Opening/);
  assert.match(s.phone, /\$76,000 would feel right/);
});

test("fixed campus pay never asks for base and suggests other items", () => {
  const input = { ...EMPTY_INPUT, region: "india" as const, fixedPay: true, askBase: 1_500_000, askLocationTeam: "the Pune office" };
  const s = buildScript(input, money);
  assert.ok(!/base salary of/.test(s.email));
  assert.match(s.email, /same for everyone in the cohort/);
  assert.match(s.email, /placement in the Pune office/);
  assert.match(s.phone, /joining bonus/);
  assert.ok(!/ready to accept/.test(s.email));
});
