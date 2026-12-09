import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { AptitudePractice } from "@/components/tools/aptitude-practice/AptitudePractice";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("aptitude-practice", {
  description:
    "Timed practice for online aptitude and placement tests: quantitative, logical reasoning and verbal questions with worked explanations, topic scores and a retry of wrong answers. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="aptitude-practice"
      wide
      lead="Practise the quant, logical reasoning and verbal questions that online aptitude and placement tests use. Pick topics and a timer, answer one question at a time, then see your score by topic with a worked explanation for every answer."
    >
      <AptitudePractice />
    </ToolShell>
  );
}
