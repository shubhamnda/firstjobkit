import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { TellMeAboutYourself } from "@/components/tools/tell-me-about-yourself/TellMeAboutYourself";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("tell-me-about-yourself", {
  description:
    "Build your answer to “tell me about yourself” for a 30, 60 or 90-second target, with a speaking-time estimate, weak phrases flagged and a practice timer. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="tell-me-about-yourself"
      wide
      lead="Fill in short notes on who you are now, one or two things you did, and why this job. Get a spoken answer timed to 30, 60 or 90 seconds, then practise it out loud."
    >
      <TellMeAboutYourself />
    </ToolShell>
  );
}
