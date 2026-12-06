import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { OutreachMessages } from "@/components/tools/outreach-messages/OutreachMessages";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("outreach-messages", {
  description: "Templates for referral requests, alumni messages, recruiter notes, LinkedIn connection notes, cold emails and thank-yous, with live character counts. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="outreach-messages"
      wide
      lead="Short, specific messages for referrals, alumni, recruiters and hiring managers. Each one follows the same structure: who you are, why them, one clear ask, an easy yes."
    >
      <OutreachMessages />
    </ToolShell>
  );
}
