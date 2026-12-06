import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { ResumeBuilder } from "@/components/tools/resume-builder/ResumeBuilder";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("resume-builder", {
  description: "Build a one-page, ATS-safe resume (CV) for students and new graduates. Three templates, live preview, bullet tips, PDF and JSON Resume export. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="resume-builder"
      wide
      lead="Build a one-page, ATS-safe resume (CV) with live tips on every bullet, then download a text-based PDF. Saved in your browser as you type."
    >
      <ResumeBuilder />
    </ToolShell>
  );
}
