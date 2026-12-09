import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { JdKeywords } from "@/components/tools/jd-keywords/JdKeywords";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("jd-keywords", {
  description:
    "Paste two to six job posts and see the skills, tools and phrases they share, with a keyword by post table, and which ones your resume is missing. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="jd-keywords"
      lead="Paste two to six job posts for the same kind of role. See the skills, tools and phrases they all ask for, the ones only one post wants, and which shared ones your resume (CV) is missing."
    >
      <JdKeywords />
    </ToolShell>
  );
}
