import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { TakeHomePay } from "@/components/tools/take-home-pay/TakeHomePay";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("take-home-pay", {
  description: "Estimate monthly and yearly pay after tax in the US, UK, India, Germany, Canada, Australia, Singapore and Ireland. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="take-home-pay"
      lead="Estimate your monthly pay after tax and social contributions in eight countries, with a full breakdown. India CTC offers are split into gross and in-hand pay."
      guide={
        <p>
          Working out an Indian offer? The <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link> has
          the FY 2026-27 slabs, a table of monthly in-hand pay from 3 to 20 LPA and answers to common CTC questions.
        </p>
      }
    >
      <TakeHomePay />
    </ToolShell>
  );
}
