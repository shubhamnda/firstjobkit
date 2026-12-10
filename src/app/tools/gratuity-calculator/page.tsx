import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { GratuityCalculator } from "@/components/tools/gratuity-calculator/GratuityCalculator";
import { toolMeta } from "@/lib/seo";
import { calcGratuity } from "@/lib/tools/gratuity/gratuity";

export const metadata: Metadata = {
  ...toolMeta("gratuity-calculator", {
    description: "Work out your gratuity from your basic pay and years of service with the 15/26 formula, see if you qualify yet, and what is tax-free. Free, no sign-up.",
  }),
  keywords: ["gratuity calculator", "gratuity formula", "gratuity calculation", "gratuity eligibility", "15/26 gratuity"],
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const WAGES = [20_000, 30_000, 50_000, 80_000];
const YEARS = [5, 7, 10, 15];
const amount = (w: number, y: number) => calcGratuity({ monthlyWages: w, years: y, months: 0, covered: true }).payable;

const FAQ: [string, string][] = [
  ["What is the gratuity formula?", "For employers covered by the Gratuity Act: last drawn basic pay plus DA, times 15, divided by 26, times years of service. A part year of more than six months counts as a full year. Employers not covered by the Act usually divide by 30 and count completed years only."],
  ["How many years do I need to get gratuity?", "Five years of continuous service for permanent employees. The limit does not apply if the job ends because of death or disability. Under the labour codes in force since 21 November 2025, fixed-term employees can qualify after one year."],
  ["Do I get gratuity if I leave after 4 years and 8 months?", "The Act asks for five years of continuous service. Some court rulings have treated 4 years and 240 days as enough, but many employers still use five full years, so ask HR in writing before you plan around it."],
  ["Is gratuity taxable?", "For private-sector employees, gratuity up to ₹20 lakh across your working life is tax-free. Anything above that is taxed as salary."],
  ["Is gratuity part of CTC?", "Often yes. Many offers include about 4.81% of basic pay as a gratuity provision in the CTC. You only receive it if you stay long enough to qualify, so treat it as deferred pay, not monthly pay."],
];

export default function Page() {
  return (
    <ToolShell
      slug="gratuity-calculator"
      checked="2026-12-10"
      lead="Enter your last basic pay and years of service to see your gratuity, whether you qualify yet, and how much of it is tax-free."
      summary={
        <p>
          The FirstJobKit gratuity calculator uses the Gratuity Act formula: last basic pay plus DA × 15 ÷ 26 × years of
          service. For example, {inr(30_000)} of basic pay and 10 years of service gives {inr(amount(30_000, 10))}. You
          usually need five years of service to get it, and up to ₹20 lakh is tax-free. It is free and needs no sign-up.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>Gratuity for common pay and service</h2>
          <p>For an employer covered by the Act, using the last drawn basic pay plus DA.</p>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Basic + DA a month</th>
                  {YEARS.map((y) => <th key={y}>{y} years</th>)}
                </tr>
              </thead>
              <tbody>
                {WAGES.map((w) => (
                  <tr key={w}>
                    <td>{inr(w)}</td>
                    {YEARS.map((y) => <td key={y}>{inr(amount(w, y))}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>How the formula works</h2>
          <ul>
            <li><strong>15 days&apos; pay for each year.</strong> A month is counted as 26 working days, so each year earns basic pay × 15 ÷ 26.</li>
            <li><strong>Years are rounded.</strong> 6 years and 7 months counts as 7 years; 6 years and 5 months counts as 6.</li>
            <li><strong>Only basic pay and DA count,</strong> not HRA, bonus or special allowance.</li>
            <li><strong>The legal maximum is ₹20 lakh.</strong> An employer can choose to pay more.</li>
          </ul>

          <h2>What the labour codes changed</h2>
          <p>
            The four labour codes came into force on 21 November 2025. Two changes matter for gratuity. Fixed-term employees
            can now qualify after one year. And wages must be at least half of your pay package: if your allowances are more
            than half, the extra is counted as wages, so your gratuity can be higher than your basic pay alone suggests.
          </p>

          <h2>When you leave a job</h2>
          <p>
            Ask for gratuity as part of your full and final settlement, along with leave encashment and your relieving letter.
            The <Link href="/tools/resignation-letter/">resignation letter tool</Link> works out your last working day, the{" "}
            <Link href="/tools/pf-calculator/">PF calculator</Link> shows your provident fund, and the{" "}
            <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link> shows how much gratuity sits in your CTC.
          </p>
        </>
      }
    >
      <GratuityCalculator />
    </ToolShell>
  );
}
