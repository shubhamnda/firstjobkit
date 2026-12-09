import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { CompanyHiring } from "@/components/tools/company-hiring/CompanyHiring";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("company-hiring", {
  description: "Type a company to see its open roles by level, work mode, country and field, how recently it posted, and its newest jobs. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell slug="company-hiring" lead="Type a company to see how many roles it has open in this site’s job list, at what levels and where, and how recently it posted.">
      <CompanyHiring />
    </ToolShell>
  );
}
