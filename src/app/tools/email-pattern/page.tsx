import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { EmailPattern } from "@/components/tools/email-pattern/EmailPattern";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("email-pattern", {
  description:
    "Enter a recruiter's or hiring manager's name and the company website to list the work email formats companies commonly use, most common first, with a short email to send. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="email-pattern"
      lead="Enter a name and the company’s website. Get the work email formats companies commonly use, most common first, and a short email to send. It cannot check whether an address exists."
    >
      <EmailPattern />
    </ToolShell>
  );
}
