import type { Metadata } from "next";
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
    >
      <TakeHomePay />
    </ToolShell>
  );
}
