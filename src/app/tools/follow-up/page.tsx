import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { FollowUp } from "@/components/tools/follow-up/FollowUp";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("follow-up", {
  description: "When to send a follow-up email after applying, an interview or a referral request: dates in working days, emails ready to copy and calendar reminders. Free.",
});

export default function Page() {
  return (
    <ToolShell
      slug="follow-up"
      wide
      lead="Pick your situation and the date. Get follow-up dates in working days, the emails to send, and a calendar file with reminders."
    >
      <FollowUp />
    </ToolShell>
  );
}
