import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { ResignationLetter } from "@/components/tools/resignation-letter/ResignationLetter";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = {
  ...toolMeta("resignation-letter", {
    description:
      "Resignation letter format with 3 samples to copy, plus a notice period calculator: your last working day, leave set-off and buyout cost. Free, in your browser.",
  }),
  keywords: ["resignation letter", "resignation letter format", "resignation letter sample", "notice period calculator", "last working day"],
};

const pre: React.CSSProperties = { whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "inherit", lineHeight: 1.6, padding: "var(--s-5)", border: "1px solid var(--line)", borderRadius: 12 };

const STANDARD = `Subject: Resignation – Priya Nair, Software Engineer

Dear Ms Kapoor,

Please accept this letter as formal notice of my resignation from my position as Software Engineer at Example Systems. In line with my notice period of 60 days, my last working day will be 12 February 2027.

I will finish my current work and hand over the billing module before then. Please let me know who should take it over.

Thank you for the support and the chance to learn here.

Regards,
Priya Nair`;

const EARLY = `Subject: Resignation and request for early release – Priya Nair

Dear Ms Kapoor,

I am resigning from my position as Software Engineer at Example Systems. My notice period is 60 days, so my last working day would be 12 February 2027.

My new employer has asked me to join by 18 January. I would like to ask for an early release on 15 January 2027. I have 12 days of earned leave to set off, and I am willing to buy out the remaining days.

I will complete a full handover before I leave.

Regards,
Priya Nair`;

const SHORT = `Subject: Resignation – Rohan Das

Hi Meera,

I am resigning from my role as Junior Analyst. My notice period is 30 days, so my last working day will be 9 January 2027.

I will share a handover note this week. Thank you for your guidance over the past year.

Rohan`;

const FAQ: [string, string][] = [
  ["What should a resignation letter say?", "That you are resigning, from which role, and your last working day. Add one line on the handover and a short thank you. You don't need to give a reason, and it is best not to criticise anyone: the letter stays in your file."],
  ["How do I calculate my last working day?", "Count your notice period from the day you resign. For a 60-day notice given on 14 December 2026, the last working day is 12 February 2027. Check your offer letter: some companies count in months, some in working days."],
  ["Can I leave before my notice period ends?", "Only if your employer agrees. Ask to set off your earned leave against the notice, or to buy out the remaining days, which usually costs your pay for those days. Get the agreed last day in writing."],
  ["What happens if I don't serve my notice?", "Your employer can recover pay for the missing days as your contract says, and may hold back your relieving letter, which your next employer usually asks for. Read the notice clause before you decide."],
  ["When do I get my final settlement?", "Under the Code on Wages, in force since 21 November 2025, wages due must be paid within two working days of your leaving. Gratuity has its own 30-day limit. Ask HR for a full and final settlement statement that lists salary, leave encashment and any recovery."],
];

export default function Page() {
  return (
    <ToolShell
      slug="resignation-letter"
      wide
      checked="2026-12-10"
      heading="Resignation letter format and notice period calculator"
      lead="Enter your resignation date and notice period to see your last working day. Then pick a letter: standard, with thanks, an early release request, or a relieving letter request."
      summary={
        <p>
          A resignation letter needs three things: that you are resigning, from which role, and your last working day. Add a
          line about the handover and thanks, and leave out the reason. The FirstJobKit resignation letter tool works out
          your last working day from your notice period, including leave set-off and a buyout estimate, and writes the
          letter for you, free.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>Resignation letter sample: standard</h2>
          <pre style={pre}>{STANDARD}</pre>
          <h2>Resignation letter sample: asking for early release</h2>
          <pre style={pre}>{EARLY}</pre>
          <h2>Short resignation email sample for a first job</h2>
          <pre style={pre}>{SHORT}</pre>
          <p>The names are invented. Change the role, dates and handover line to yours, or fill in the tool above to get the dates right.</p>

          <h2>Notice periods in India</h2>
          <ul>
            <li><strong>Common lengths:</strong> 30, 60 or 90 days for confirmed employees. During probation it is often much shorter. Your offer letter or contract sets it.</li>
            <li><strong>Leave set-off:</strong> some companies let you use earned leave to finish earlier. Ask before you count on it.</li>
            <li><strong>Buyout:</strong> you, or your new employer, pay for the days you don&apos;t serve. Many new employers reimburse it if you ask before joining.</li>
            <li><strong>Relieving letter and experience letter:</strong> ask for both in writing. Your next employer will usually want them.</li>
          </ul>

          <h2>Before you resign</h2>
          <ol>
            <li>Get the new offer in writing, and run it through the <Link href="/tools/offer-letter-check/">offer letter check</Link>.</li>
            <li>Read your current contract for the notice period, any bond and a joining bonus you might have to return.</li>
            <li>Check whether you qualify for gratuity in the <Link href="/tools/gratuity-calculator/">gratuity calculator</Link>.</li>
            <li>Tell your manager in a short call first, then send the letter the same day.</li>
            <li>Keep your UAN and payslips: the <Link href="/tools/joining-documents/">joining documents checklist</Link> lists what your next employer will ask for.</li>
          </ol>
        </>
      }
    >
      <ResignationLetter />
    </ToolShell>
  );
}
