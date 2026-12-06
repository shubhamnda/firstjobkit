import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { InterviewQuestions } from "@/components/tools/interview-questions/InterviewQuestions";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("interview-questions", {
  description: "167 interview questions for general, behavioural and role tracks, with what a good answer covers. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="interview-questions" lead="Practise common questions by track. Open any question to see what the interviewer is checking, what a good answer covers and a common mistake.">
      <InterviewQuestions />
    </ToolShell>
  );
}
