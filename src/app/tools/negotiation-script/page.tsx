import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { NegotiationScript } from "@/components/tools/negotiation-script/NegotiationScript";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("negotiation-script", {
  description: "Write a polite, confident email and phone script to ask for a better job offer, with notes for new graduates in the US, UK, Europe and India.",
});

export default function Page() {
  return (
    <ToolShell
      slug="negotiation-script"
      lead="Write a polite, confident email and phone script to ask for a better offer, including what to ask for when the salary is fixed."
    >
      <NegotiationScript />
    </ToolShell>
  );
}
