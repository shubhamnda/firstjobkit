import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { GithubReadme } from "@/components/tools/github-readme/GithubReadme";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("github-readme", {
  description:
    "Fill in a short form and get a clean, professional GitHub profile README in Markdown: intro, skills, featured projects and contact links, with a live preview. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="github-readme"
      lead="Fill in a short form to get a clean profile README: who you are, your skills, your best projects and how to reach you. Copy the Markdown or download README.md."
    >
      <GithubReadme />
    </ToolShell>
  );
}
