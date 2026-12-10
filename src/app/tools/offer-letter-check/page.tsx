import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { OfferLetterCheck } from "@/components/tools/offer-letter-check/OfferLetterCheck";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = {
  ...toolMeta("offer-letter-check", {
    description: "Offer letter format with a full sample, what each part should say, and a free checker that flags bonds, fees, notice periods and risky clauses before you sign.",
  }),
  keywords: ["offer letter format", "offer letter sample", "job offer letter", "offer letter check", "employment bond"],
};

const SAMPLE = `Example Systems Pvt Ltd
Baner, Pune

10 December 2026

Subject: Offer of employment – Software Engineer

Dear Ananya Sharma,

We are pleased to offer you the position of Software Engineer at Example Systems Pvt Ltd, based in Pune.

1. Joining date: 4 January 2027. This offer is valid until 17 December 2026.
2. Compensation: your cost to company (CTC) is ₹6,00,000 a year, as set out in Annexure A, made up of basic pay, HRA, special allowance, employer PF and gratuity.
3. Working hours: 9:30 am to 6:30 pm, Monday to Friday.
4. Probation: 6 months from your joining date.
5. Notice period: 30 days during probation and 60 days after confirmation, from either side.
6. Leave: 18 days of paid leave a year, plus public holidays.
7. Documents: please bring your degree certificate, ID proof, PAN and two photographs on your joining date.

This offer depends on the verification of your documents and references. Please sign and return a copy to accept.

Yours sincerely,
Meera Kapoor
Head of HR, Example Systems Pvt Ltd

Accepted: ____________________   Date: ______________`;

const PARTS: [string, string][] = [
  ["Company name and address", "The registered name, not only a brand name. Search it on the MCA website and check the address is real."],
  ["Job title, location and joining date", "The same title and city you agreed. Remote work should be written down if it was promised."],
  ["Salary and its breakdown", "CTC split into fixed pay, variable pay, employer PF, gratuity and any bonus. Ask for the breakdown if it is missing."],
  ["Probation and notice period", "How long each lasts and whether the notice is the same for both sides."],
  ["Conditions", "Background checks, documents and any bond or training cost. These are the clauses to read twice."],
  ["Signature and validity", "Who signed it, how to accept, and by when."],
];

const FAQ: [string, string][] = [
  ["What is the format of an offer letter?", "Company letterhead and date, your name, the job title and location, the joining date, the salary with a breakdown, working hours, probation and notice period, leave, the conditions of the offer, and the signature of someone from HR or management with space for yours."],
  ["Is an offer letter the same as an appointment letter?", "No. The offer letter says the company wants to hire you and on what terms. The appointment letter, or employment contract, is the full agreement and usually comes on or after joining. Check that the two match."],
  ["Is a bond in an offer letter legal?", "Employers can ask you to repay real training costs if you leave early, but a penalty with no link to a cost is hard to enforce, and a company should never hold your original certificates. Ask what the amount covers and get legal advice before signing a large bond."],
  ["Should I pay anything to get an offer letter?", "No. A real employer does not charge for an offer, training, a laptop or a background check. If someone asks for money, check the message with the job scam checker and don't pay."],
  ["Can I ask for changes to an offer letter?", "Yes. It is normal to ask about the joining date, notice period, salary split or a missing breakdown before you sign. Ask by email, so the answer is in writing."],
];

export default function Page() {
  return (
    <ToolShell
      slug="offer-letter-check"
      checked="2026-12-10"
      heading="Offer letter format and clause checker"
      lead="Paste an offer letter or contract. The check flags bonds, fees, notice periods, non-competes and other clauses, explains each one and lists questions to ask before you sign."
      summary={
        <p>
          An offer letter should name the company, your job title, joining date, salary with a breakdown, probation, notice
          period and any conditions. The FirstJobKit offer letter check reads the letter in your browser and flags bonds,
          fees, long notice periods and other risky clauses, with a question to ask about each. It is free and nothing you
          paste is uploaded.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>Offer letter sample</h2>
          <p>A typical format for a first job in India. The company and people are invented.</p>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "inherit", lineHeight: 1.6, padding: "var(--s-5)", border: "1px solid var(--line)", borderRadius: 12 }}>{SAMPLE}</pre>

          <h2>What each part should say</h2>
          <table>
            <thead>
              <tr>
                <th>Part</th>
                <th>What to check</th>
              </tr>
            </thead>
            <tbody>
              {PARTS.map(([part, check]) => (
                <tr key={part}>
                  <td>{part}</td>
                  <td>{check}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2>Clauses to ask about before you sign</h2>
          <ul>
            <li><strong>A bond or training cost</strong> you must repay if you leave within a year or two.</li>
            <li><strong>A notice period of 90 days</strong> when the company can let you go with much less.</li>
            <li><strong>Pay that is mostly variable,</strong> or a joining bonus you must return if you leave early.</li>
            <li><strong>Original certificates kept by the company.</strong> Never hand them over.</li>
            <li><strong>Any fee</strong> for training, a laptop, documents or an ID card.</li>
          </ul>
          <p>
            Turn the CTC into monthly pay with the <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link>,
            compare two letters with the <Link href="/tools/offer-compare/">offer comparison calculator</Link>, check the
            message that came with it in the <Link href="/tools/scam-checker/">job scam checker</Link>, and reply with the{" "}
            <Link href="/tools/offer-reply/">offer reply emails</Link>.
          </p>
        </>
      }
    >
      <OfferLetterCheck />
    </ToolShell>
  );
}
