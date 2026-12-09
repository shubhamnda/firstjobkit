import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { SkillsInDemand } from "@/components/tools/skills-in-demand/SkillsInDemand";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("skills-in-demand", {
  description: "See which skills the newest job posts ask for, by field, level and region, counted from real postings on company career pages. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="skills-in-demand" lead="Pick a field and level to see which skills the newest job posts on this site list most, counted from up to 1,000 real postings.">
      <SkillsInDemand />
    </ToolShell>
  );
}
