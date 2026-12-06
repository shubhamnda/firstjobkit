import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { StarStories } from "@/components/tools/star-stories/StarStories";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("star-stories", {
  description: "Build Situation, Task, Action, Result stories for behavioural interviews, check which competencies you cover, and get a 60 to 90 second speaking version. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="star-stories" lead="Turn your experiences into short Situation, Task, Action, Result stories, see which competencies have no story yet, and get a version you can say in 60 to 90 seconds.">
      <StarStories />
    </ToolShell>
  );
}
