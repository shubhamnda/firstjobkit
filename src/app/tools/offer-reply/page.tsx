import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { OfferReply } from "@/components/tools/offer-reply/OfferReply";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("offer-reply", {
  description:
    "Short, polite emails to accept a job offer, decline it, ask for more time, ask for the offer in writing or accept after negotiating. Warm or formal. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="offer-reply"
      wide
      lead="Pick how you want to reply to a job offer. Get a short email with a subject line, in a warm or formal tone, ready to copy."
    >
      <OfferReply />
    </ToolShell>
  );
}
