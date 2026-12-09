import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { JoiningDocuments } from "@/components/tools/joining-documents/JoiningDocuments";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("joining-documents", {
  description:
    "A checklist of the documents new employers ask for at joining and background verification, for India, the US, UK, Canada, Australia, Germany, Singapore and Ireland, by situation. Tick, add your own, print or download. Free, in your browser.",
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
