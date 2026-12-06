import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { FollowUp } from "@/components/tools/follow-up/FollowUp";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("follow-up", {
  description: "Know when to follow up after applying, after an interview, after a referral request or before an offer deadline, with the emails ready and a calendar file. Free, in your browser.",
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
