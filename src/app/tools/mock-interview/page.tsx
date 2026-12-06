import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { MockInterview } from "@/components/tools/mock-interview/MockInterview";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("mock-interview", {
  description: "Answer random interview questions out loud against a timer, record yourself in the browser, rate each answer and see what to redo. Free, nothing uploaded.",
});

export default function Page() {
  return (
    <ToolShell slug="mock-interview" lead="Answer random questions out loud against the clock. Optional recording stays in this browser tab, and you rate each answer before moving on.">
      <MockInterview />
    </ToolShell>
  );
}
