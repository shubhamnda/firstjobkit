import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { QuestionsToAsk } from "@/components/tools/questions-to-ask/QuestionsToAsk";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("questions-to-ask", {
  description: "Good questions to ask at the end of each interview round, grouped by round and by what they reveal, with a printable list. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="questions-to-ask" lead="Pick good questions for the end of each round, grouped by what they help you find out, and build a short list to take with you.">
      <QuestionsToAsk />
    </ToolShell>
  );
}
