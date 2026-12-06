import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { AnswerBank } from "@/components/tools/answer-bank/AnswerBank";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("answer-bank", {
  description: "Draft and save answers to the questions application forms ask most: why this company, tell us about yourself, salary, notice period, sponsorship and more. Word limits and live counts. Free, in your browser.",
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
