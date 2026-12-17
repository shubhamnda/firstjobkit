import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { AnswerBank } from "@/components/tools/answer-bank/AnswerBank";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("answer-bank", {
  description: "Answers to common job application questions: why this company, salary, notice period, sponsorship. See what to cover, draft yours within the word limit. Free.",
});

export default function Page() {
  return (
    <ToolShell
      slug="answer-bank"
      wide
      lead="The questions application forms ask most, with what a good answer covers and a structure for each. Write once, reuse, and paste within the word limit."
    >
      <AnswerBank />
    </ToolShell>
  );
}
