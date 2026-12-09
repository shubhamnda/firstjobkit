import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { GhostJobChecker } from "@/components/tools/ghost-job-checker/GhostJobChecker";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("ghost-job-checker", {
  description: "Paste a job link to see how long it has been listed and whether the company lists the same role many times, and check the text for ghost job signs. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="ghost-job-checker" lead="Paste a job link to see how long the post has been up, and paste its text to check for signs that no one is actively hiring for it.">
      <GhostJobChecker />
    </ToolShell>
  );
}
