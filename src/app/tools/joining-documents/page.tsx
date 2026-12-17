import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { JoiningDocuments } from "@/components/tools/joining-documents/JoiningDocuments";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("joining-documents", {
  description:
    "Joining documents checklist for a new job in India, the US, UK, Canada and four more countries. Pick your situation, tick items off, print or download. Free.",
});

export default function Page() {
  return (
    <ToolShell
      slug="joining-documents"
      wide
      lead="Pick the country and your situation. Get the documents a new employer commonly asks for, tick them off as you gather copies, and print or download the list."
    >
      <JoiningDocuments />
    </ToolShell>
  );
}
