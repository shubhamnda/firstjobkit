import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { AtsChecker } from "@/components/tools/ats-checker/AtsChecker";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("ats-checker", {
  description: "Compare your resume with a job post: a clear match score, missing must-have keywords, and the post highlighted. Free, private, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="ats-checker"
      lead="Paste a job post and your resume (or upload a PDF). See which must-have skills and keywords are missing, and how the score is worked out."
      wide
    >
      <AtsChecker />
    </ToolShell>
  );
}
