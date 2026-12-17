import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { PfCalculator } from "@/components/tools/pf-calculator/PfCalculator";
import { toolMeta } from "@/lib/seo";
import { EPF_INTEREST_PCT, monthlySplit, projectPf } from "@/lib/tools/pf/pf";

export const metadata: Metadata = {
  ...toolMeta("pf-calculator", {
    description: `Work out your monthly PF from basic pay: your 12%, your employer's share and the pension part, plus your balance at retirement at ${EPF_INTEREST_PCT}%. Free, no sign-up.`,
  }),
  keywords: ["pf calculator", "epf calculator", "provident fund calculator", "pf interest rate", "eps contribution"],
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const BASICS = [15_000, 20_000, 30_000, 50_000];
const atRetire = (basic: number) => projectPf({ basic, age: 22, retireAge: 58, balance: 0, raisePct: 5, ratePct: EPF_INTEREST_PCT, eps: true }).balance;

const FAQ: [string, string][] = [
  ["How is PF calculated?", "You pay 12% of your basic pay plus DA. Your employer pays another 12%. Of the employer's share, 8.33% of pay up to ₹25,000 (at most ₹2,083 a month) goes to the pension scheme (EPS) if you are a member, and the rest goes to your PF account."],
  ["What is the PF interest rate now?", `${EPF_INTEREST_PCT}% a year for 2025-26, the same as the two years before. EPFO sets the rate each year; interest is worked out on your monthly balance and credited once a year.`],
  ["What changed in September 2026?", "The PF wage ceiling rose from ₹15,000 to ₹25,000 a month on 17 September 2026. If your PF was capped at ₹1,800 a month, it is now worked out on ₹25,000 or your actual pay, whichever is lower, so up to ₹3,000 each from you and your employer. If your PF was already on your full basic pay, the amount you pay does not change."],
  ["Can my employer pay PF on only ₹25,000?", "Yes. The law requires PF only on pay up to ₹25,000 a month, so some employers cap it there: ₹3,000 each from you and the employer. Others pay on full basic, which saves more for you but lowers your monthly in-hand pay."],
  ["Am I in the pension scheme (EPS)?", "Most PF members earning up to ₹25,000 a month are. Since 17 September 2026, members on ₹15,000 to ₹25,000 who were left out before can join if they meet the other conditions. If you joined PF on higher pay you may not be a member, and your employer's full 12% then goes to your PF. Your passbook on the EPFO member portal shows the split."],
  ["Can I withdraw my PF if I lose my job?", "As reported in 2026, up to 75% of the balance can be withdrawn after you lose your job and the rest after 12 months without work; a shorter wait was reported as pending. Rules change, so check the EPFO website before you claim. See our PF withdrawal guide for details."],
  ["What happens to my PF when I change jobs?", "Keep the same UAN (Universal Account Number) and give it to your new employer, then transfer the old balance on the EPFO member portal. Don't withdraw it when you switch: you lose the years of interest."],
];

export default function Page() {
  const s = monthlySplit(20_000, { eps: true });
  return (
    <ToolShell
      slug="pf-calculator"
      checked="2026-12-17"
      lead={`Enter your basic pay to see what you and your employer put into PF each month, and your balance at retirement at the ${EPF_INTEREST_PCT}% EPF rate.`}
      summary={
        <p>
          The FirstJobKit PF calculator works out your monthly EPF and your balance at retirement. On {inr(20_000)} of basic
          pay, you and your employer together put {inr(s.toAccount)} a month into your PF account, and {inr(s.eps)} goes to the pension scheme. If you start at 22, get a 5%
          raise each year and retire at 58, that grows to about {inr(atRetire(20_000))} at {EPF_INTEREST_PCT}% interest. It is free and needs no sign-up.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>PF each month for common basic pay</h2>
          <p>PF on full basic pay. Up to ₹25,000 a month most people in PF are also in the pension scheme (EPS). On higher pay, if you are not a member, the employer&apos;s full 12% goes to your PF.</p>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Basic pay a month</th>
                  <th>You pay</th>
                  <th>Employer, not in EPS</th>
                  <th>Employer, EPS member</th>
                  <th>Pension (EPS) part</th>
                </tr>
              </thead>
              <tbody>
                {BASICS.map((b) => {
                  const no = monthlySplit(b, { eps: false });
                  const yes = monthlySplit(b, { eps: true });
                  return (
                    <tr key={b}>
                      <td>{inr(b)}</td>
                      <td>{inr(no.employee)}</td>
                      <td>{inr(no.employerPf)}</td>
                      <td>{inr(yes.employerPf)}</td>
                      <td>{inr(yes.eps)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2>What PF is in your CTC</h2>
          <p>
            Your employer&apos;s PF is usually inside your CTC, and your own 12% comes out of your payslip. That is why a
            6 LPA offer pays less than ₹50,000 a month. See the full breakdown in the{" "}
            <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link>.
          </p>

          <h2>How the interest works</h2>
          <p>
            EPFO works out interest every month on your running balance and adds it to your account once a year. Money paid in
            early in the year earns more. The rate is announced each year, so this calculator lets you change it.
          </p>

          <h2>Leaving or changing jobs?</h2>
          <p>
            Keep your UAN and transfer the balance instead of withdrawing it (see the{" "}
            <Link href="/guides/pf-withdrawal-rules/">PF withdrawal rules</Link> if you are between jobs). Check the{" "}
            <Link href="/tools/joining-documents/">joining documents checklist</Link> for what your next employer will ask
            for, and use the <Link href="/tools/gratuity-calculator/">gratuity calculator</Link> to see if you qualify for
            gratuity too.
          </p>
        </>
      }
    >
      <PfCalculator />
    </ToolShell>
  );
}
