import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { SalaryHikeCalculator } from "@/components/tools/salary-hike-calculator/SalaryHikeCalculator";
import { toolMeta } from "@/lib/seo";
import { applyHike } from "@/lib/tools/salary-hike/hike";
import { calcIndia } from "@/lib/tools/take-home-pay/india";
import { DEFAULT_STATE } from "@/lib/tools/take-home-pay";

export const metadata: Metadata = {
  ...toolMeta("salary-hike-calculator", {
    description: "Enter your CTC and hike % to see your new CTC and in-hand pay for FY 2026-27, or enter both salaries to find the hike percentage. Free, no sign-up.",
  }),
  keywords: ["salary hike calculator", "hike calculator", "hike percentage calculator", "increment calculator", "salary increase calculator"],
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const inHand = (ctc: number) => calcIndia({ amount: ctc, ...DEFAULT_STATE.in }).net / 12;
const CTCS = [400_000, 600_000, 1_000_000, 1_500_000];
const HIKES = [10, 20, 30, 50];
const lpa = (n: number) => `${(n / 100_000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} LPA`;

const FAQ: [string, string][] = [
  ["How do I calculate a hike percentage?", "Subtract your old salary from the new one, divide by the old salary and multiply by 100. From 6 LPA to 7.8 LPA: (7.8 − 6) ÷ 6 × 100 = 30%."],
  ["How do I calculate my new salary from a hike?", "Multiply your current CTC by 1 plus the hike as a decimal. A 10% hike on 6 LPA is 6 × 1.10 = 6.6 LPA."],
  ["Why is my in-hand raise smaller than my CTC hike?", "Part of a higher CTC goes to PF, gratuity and income tax. Once you pass ₹12 lakh of taxable income, more of each extra rupee is taxed."],
  ["Is the hike on CTC or on basic pay?", "Most companies quote it on CTC, but some raise only fixed pay or include a one-time bonus. Ask for the new CTC split into fixed, variable and bonus before you compare."],
];

export default function Page() {
  return (
    <ToolShell
      slug="salary-hike-calculator"
      checked="2026-12-10"
      lead="Enter your current CTC and the hike to see your new CTC and how much more lands in your account each month. Or enter both salaries to find the hike %."
      summary={
        <p>
          The FirstJobKit salary hike calculator turns a hike percentage into your new CTC and in-hand pay for FY 2026-27. A
          30% hike on 6 LPA gives {lpa(applyHike(600_000, 30))}, and your monthly in-hand pay goes from about {inr(inHand(600_000))} to {inr(inHand(applyHike(600_000, 30)))}. Free, no sign-up, and nothing you type is uploaded.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>New CTC and monthly in-hand pay after a hike</h2>
          <p>In-hand pay for FY 2026-27 under the new regime, with basic pay at 40% of CTC and PF on full basic.</p>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Current CTC</th>
                  {HIKES.map((h) => <th key={h}>{h}% hike</th>)}
                </tr>
              </thead>
              <tbody>
                {CTCS.map((c) => (
                  <tr key={c}>
                    <td>{lpa(c)}<br />{inr(inHand(c))} in hand</td>
                    {HIKES.map((h) => {
                      const n = applyHike(c, h);
                      return <td key={h}>{lpa(n)}<br />{inr(inHand(n))} in hand</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Before you accept a hike</h2>
          <ul>
            <li><strong>Compare fixed pay, not just CTC.</strong> A bigger CTC with more variable pay can mean less each month.</li>
            <li><strong>Check the joining bonus.</strong> It is paid once, so leave it out of the percentage. Many have to be returned if you leave within a year.</li>
            <li><strong>Count your notice period.</strong> A buyout can cost a month or more of pay.</li>
          </ul>
          <p>
            Put both jobs side by side in the <Link href="/tools/offer-compare/">offer comparison calculator</Link>, use the{" "}
            <Link href="/tools/negotiation-script/">negotiation script</Link> to ask for more, and see the full tax
            breakdown in the <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link>, or read <Link href="/guides/12-lpa-in-hand-salary/">12 LPA in hand, worked through</Link>.
          </p>
        </>
      }
    >
      <SalaryHikeCalculator />
    </ToolShell>
  );
}
