import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { PdfAtsTest } from "@/components/tools/pdf-ats-test/PdfAtsTest";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("pdf-ats-test", {
  description: "See the text an applicant tracking system reads from your resume PDF, and check columns, contact details, headings, fonts and broken characters. Free, nothing uploaded.",
});

export default function Page() {
  return (
    <ToolShell
      slug="pdf-ats-test"
      lead="See exactly what an applicant tracking system reads from your resume: the plain text, in order, and a checklist of what could trip it up."
    >
      <PdfAtsTest />
    </ToolShell>
  );
}
