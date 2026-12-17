import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { GithubReadme } from "@/components/tools/github-readme/GithubReadme";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("github-readme", {
  description:
    "GitHub profile README generator: fill in your intro, skills, projects and contact links, see a live preview, then copy or download the Markdown. Free.",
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
