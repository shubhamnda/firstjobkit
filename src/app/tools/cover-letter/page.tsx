import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { CoverLetter } from "@/components/tools/cover-letter/CoverLetter";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("cover-letter", {
  description: "Free cover letter generator: fill in short prompts to get a specific letter in one of three tones, with US, UK, India or Europe conventions. No sign-up.",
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
