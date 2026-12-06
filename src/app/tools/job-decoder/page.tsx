import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { JobDecoder } from "@/components/tools/job-decoder/JobDecoder";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("job-decoder", {
  description: "Paste a job post to see its level, years asked, must-haves, skills, pay, work mode, visa sponsorship, red flags and questions to ask. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="job-decoder"
      lead="Paste a job post. See what it really asks for, what is optional, what it leaves out, and what to ask before you apply."
      wide
    >
      <JobDecoder />
    </ToolShell>
  );
}
