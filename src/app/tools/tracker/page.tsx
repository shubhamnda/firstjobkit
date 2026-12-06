import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { Tracker } from "@/components/tools/tracker/Tracker";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("tracker", {
  description: "Track job and internship applications on a board: stages, dates, next steps, contacts and notes. Import and export CSV. Free, private, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="tracker"
      wide
      lead="Keep every application on one board, with its stage, next step and date. Saved in your browser, exportable to CSV."
    >
      <Tracker />
    </ToolShell>
  );
}
