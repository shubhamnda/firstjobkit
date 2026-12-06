import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { OfferLetterCheck } from "@/components/tools/offer-letter-check/OfferLetterCheck";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("offer-letter-check", {
  description: "Paste an offer letter or contract to flag bonds, fees, notice periods, non-competes and other clauses worth asking about before you sign. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="offer-letter-check" lead="Paste an offer letter or contract. The check flags bonds, fees, notice periods, non-competes and other clauses, explains each one and lists questions to ask before you sign.">
      <OfferLetterCheck />
    </ToolShell>
  );
}
