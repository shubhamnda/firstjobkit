import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { BulletChecker } from "@/components/tools/bullet-checker/BulletChecker";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("bullet-checker", {
  description: "Score each resume bullet for an action verb, a number, a result and length, with specific fixes and a rewrite template. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="bullet-checker"
      lead="Paste your resume bullets, one per line. Each gets a score, specific fixes and a rewrite template you fill in with your own numbers."
    >
      <BulletChecker />
    </ToolShell>
  );
}
