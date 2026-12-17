import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { GhostJobChecker } from "@/components/tools/ghost-job-checker/GhostJobChecker";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("ghost-job-checker", {
  description: "Ghost job checker: paste a link to see how long a job has been listed and if the company lists the role many times, and check the text for warning signs. Free.",
});

export default function Page() {
  return (
    <ToolShell slug="ghost-job-checker" lead="Paste a job link to see how long the post has been up, and paste its text to check for signs that no one is actively hiring for it.">
      <GhostJobChecker />
    </ToolShell>
  );
}
