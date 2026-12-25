import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { TakeHomePay } from "@/components/tools/take-home-pay/TakeHomePay";
import { pageMeta } from "@/lib/seo";
import { calcIndia, INDIA_NEW_REGIME, EPF_RATE, GRATUITY_RATE } from "@/lib/tools/take-home-pay/india";
import { DEFAULT_STATE } from "@/lib/tools/take-home-pay";

/**
 * The India view of the take-home pay tool, for people who search "in hand salary calculator" or
 * "CTC to in-hand": the calculator pinned to India, then worked examples computed at build time with
 * the same code, so the table and the calculator always agree.
 */
const PATH = "/tools/in-hand-salary-calculator/";

export const metadata: Metadata = {
  ...pageMeta(PATH, {
    title: "In-hand salary calculator India: CTC to monthly pay 2026-27",
    description: "Turn a CTC or LPA offer into monthly in-hand salary for FY 2026-27: income tax, PF, professional tax and gratuity, new or old regime. Free, no sign-up.",
    image: "take-home-pay",
  }),
  keywords: ["in hand salary calculator", "ctc calculator", "ctc to in hand", "salary calculator india", "lpa to monthly salary", "take home salary", "FY 2026-27"],
};

const LPA = [3, 4, 5, 6, 7, 8, 10, 12, 15, 18, 20, 25, 30, 35];
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function examples() {
  return LPA.map((lpa) => {
    const r = calcIndia({ amount: lpa * 100_000, ...DEFAULT_STATE.in });
    const tax = r.lines.filter((l) => l.kind === "tax").reduce((a, l) => a + l.amount, 0);
    const pf = r.lines.filter((l) => l.kind === "saving").reduce((a, l) => a + l.amount, 0);
    return { lpa, gross: r.gross, tax, pf, monthly: r.net / 12 };
  });
}

const FAQ: [string, string][] = [
  [
    "How do I calculate in-hand salary from CTC?",
    "Start with your CTC, take out what the employer pays but you never receive (employer PF and gratuity), which gives your gross salary. Then take out your own PF, professional tax and income tax. What is left, divided by 12, is your monthly in-hand salary.",
  ],
  [
    "Is a 12 LPA salary tax-free in FY 2026-27?",
    "Usually yes under the new regime. Income tax is nil when taxable income is up to ₹12 lakh, and salaried people also get a ₹75,000 standard deduction, so a gross salary up to about ₹12.75 lakh pays no income tax. You still pay PF and professional tax.",
  ],
  [
    "Why is my in-hand salary less than CTC divided by 12?",
    "Because CTC counts everything the company spends on you: employer PF, gratuity, insurance and variable pay you may not receive in full. Your own PF and professional tax come out of each payslip too, even when you pay no income tax.",
  ],
  [
    "Did Budget 2026 change the tax slabs?",
    "No. Budget 2026 kept the new regime slabs, the ₹75,000 standard deduction and the ₹12 lakh rebate limit for FY 2026-27. This calculator uses those figures.",
  ],
  [
    "New or old regime: which is better for a fresher?",
    "For most freshers the new regime, the default, leaves more in hand, because the old regime only wins when you have large deductions such as HRA on rent, 80C investments beyond PF and a home loan. Switch the regime in the calculator to compare the two for your offer.",
  ],
];

export default function Page() {
  const rows = examples();
  const at = (lpa: number) => inr(rows.find((r) => r.lpa === lpa)!.monthly);
  return (
    <ToolShell
      slug="take-home-pay"
      path={PATH}
      checked="2026-12-17"
      summary={
        <p>
          The FirstJobKit in-hand salary calculator turns a CTC or LPA offer into monthly take-home pay for FY 2026-27,
          after income tax, PF and professional tax. It is free, needs no sign-up and runs in your browser. Under the new
          regime, a 6 LPA CTC gives about {at(6)} a month in hand, a 12 LPA CTC about {at(12)} and a 20 LPA CTC about{" "}
          {at(20)}. Income tax is nil up to ₹12 lakh of taxable income, and Budget 2026 left the slabs unchanged.
        </p>
      }
      heading="In-hand salary calculator (CTC to take-home)"
      lead="Enter your CTC or LPA to see your monthly in-hand salary for FY 2026-27, after income tax, PF and professional tax, with the full CTC breakdown."
      faq={FAQ}
      guide={
        <>
          <h2>In-hand salary for common CTC offers (FY 2026-27)</h2>
          <p>
            Monthly in-hand pay under the new regime, with basic pay at 40% of CTC, PF on full basic, gratuity
            inside the CTC and ₹2,500 a year of professional tax. Change any of these in the calculator above.
          </p>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>CTC</th>
                  <th>Gross salary a year</th>
                  <th>Tax and professional tax a year</th>
                  <th>Your PF a year</th>
                  <th>In-hand a month</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.lpa}>
                    <td>{r.lpa} LPA</td>
                    <td>{inr(r.gross)}</td>
                    <td>{inr(r.tax)}</td>
                    <td>{inr(r.pf)}</td>
                    <td>
                      <strong>{inr(r.monthly)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>What comes out of your CTC</h2>
          <ul>
            <li>
              <strong>Employer PF:</strong> {Math.round(EPF_RATE * 100)}% of basic pay, paid into your PF account. It is in
              your CTC but not in your salary.
            </li>
            <li>
              <strong>Gratuity:</strong> about {(GRATUITY_RATE * 100).toFixed(2)}% of basic pay, set aside by the employer and
              paid only if you stay long enough: usually five years, or one year on a fixed-term contract. See yours in the{" "}
              <Link href="/tools/gratuity-calculator/">gratuity calculator</Link>.
            </li>
            <li>
              <strong>Your PF:</strong> another {Math.round(EPF_RATE * 100)}% of basic pay, taken from each payslip. It is
              still your money, saved for later: the <Link href="/tools/pf-calculator/">PF calculator</Link> shows what it grows to.
            </li>
            <li>
              <strong>Professional tax:</strong> a state levy of up to ₹2,500 a year. Some states, such as Delhi, do not
              charge it.
            </li>
            <li>
              <strong>Income tax:</strong> new regime slabs after a ₹{INDIA_NEW_REGIME.standardDeduction.toLocaleString("en-IN")}{" "}
              standard deduction, plus 4% health and education cess.
            </li>
          </ul>

          <h2>FY 2026-27 new regime tax slabs</h2>
          <table>
            <thead>
              <tr>
                <th>Taxable income</th>
                <th>Rate</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Up to ₹4 lakh</td><td>Nil</td></tr>
              <tr><td>₹4 to 8 lakh</td><td>5%</td></tr>
              <tr><td>₹8 to 12 lakh</td><td>10%</td></tr>
              <tr><td>₹12 to 16 lakh</td><td>15%</td></tr>
              <tr><td>₹16 to 20 lakh</td><td>20%</td></tr>
              <tr><td>₹20 to 24 lakh</td><td>25%</td></tr>
              <tr><td>Above ₹24 lakh</td><td>30%</td></tr>
            </tbody>
          </table>
          <p>
            A rebate cancels the tax when taxable income is up to ₹12 lakh. Budget 2026 left these slabs unchanged.
          </p>

          <h2>Comparing two offers?</h2>
          <p>
            For one offer worked through line by line in both tax regimes, read{" "}
            <Link href="/guides/12-lpa-in-hand-salary/">12 LPA in-hand salary</Link>. The same breakdown for other offers:{" "}
            {[6, 8, 10, 15, 20].map((x, i) => (
              <span key={x}>
                {i > 0 && ", "}
                <Link href={`/guides/${x}-lpa-in-hand-salary/`}>{x} LPA</Link>
              </span>
            ))}
            .
          </p>
          <p>
            Put both side by side in the <Link href="/tools/offer-compare/">offer comparison calculator</Link>, check the
            letter for bonds and notice periods with the <Link href="/tools/offer-letter-check/">offer letter check</Link>,
            or convert a stipend or hourly pay with the <Link href="/tools/salary-converter/">salary converter</Link>. After a
            raise, the <Link href="/tools/salary-hike-calculator/">salary hike calculator</Link> shows your new in-hand pay. For
            pay in other countries, use the <Link href="/tools/take-home-pay/">take-home pay calculator for eight countries</Link>.
          </p>
        </>
      }
    >
      <TakeHomePay lockCountry="in" />
    </ToolShell>
  );
}
