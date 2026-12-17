import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { ResumeBuilder } from "@/components/tools/resume-builder/ResumeBuilder";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("resume-builder", {
  description: "Free resume builder: make a one-page, ATS-safe resume (CV) with three templates, a live preview and tips on every bullet, then download the PDF. No sign-up.",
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
