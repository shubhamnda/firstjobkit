import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { ResignationLetter } from "@/components/tools/resignation-letter/ResignationLetter";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("resignation-letter", {
  description:
    "Work out your last working day from your notice period, with leave set-off and a notice buyout estimate, then write a short resignation letter or relieving letter request. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="resignation-letter"
      wide
      lead="Enter your resignation date and notice period to see your last working day. Then pick a letter: standard, with thanks, an early release request, or a relieving letter request."
    >
      <ResignationLetter />
    </ToolShell>
  );
}
