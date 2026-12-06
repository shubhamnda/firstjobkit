import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { CoverLetter } from "@/components/tools/cover-letter/CoverLetter";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("cover-letter", {
  description: "Write a short, specific cover letter from a proven structure, in three tones and with US, UK, India or Europe conventions. Checks for stock phrases. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="cover-letter"
      wide
      lead="Answer five short prompts and get a specific cover letter under 250 words: why this company, two pieces of evidence, a polite close."
    >
      <CoverLetter />
    </ToolShell>
  );
}
