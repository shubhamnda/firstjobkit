import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { ScamChecker } from "@/components/tools/scam-checker/ScamChecker";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("scam-checker", {
  description: "Paste a job message, post or email to check it for common job scam signs, with what each sign means and what to do next. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="scam-checker" lead="Paste a job message, post or email. The checker looks for common scam signs and explains each one. It runs in your browser and cannot see anything beyond the text you paste.">
      <ScamChecker />
    </ToolShell>
  );
}
