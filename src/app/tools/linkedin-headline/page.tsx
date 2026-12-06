import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { LinkedInHeadline } from "@/components/tools/linkedin-headline/LinkedInHeadline";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("linkedin-headline", {
  description: "Get six LinkedIn headline options within the 220-character limit and a three-paragraph About section draft, plus a profile basics checklist. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="linkedin-headline"
      wide
      lead="Enter your target role, skills and one achievement. Get six headline options, an About section draft and a checklist for the rest of your profile."
    >
      <LinkedInHeadline />
    </ToolShell>
  );
}
