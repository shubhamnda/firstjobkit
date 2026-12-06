import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { OfferCompare } from "@/components/tools/offer-compare/OfferCompare";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("offer-compare", {
  description: "Compare two or three job offers side by side: base, bonus, equity, benefits, cost of living and commute. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="offer-compare"
      lead="Compare two or three offers side by side: base pay, bonuses, equity, benefits, location and commute, in one currency."
      wide
    >
      <OfferCompare />
    </ToolShell>
  );
}
