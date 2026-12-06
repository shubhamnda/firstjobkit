import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { SalaryConverter } from "@/components/tools/salary-converter/SalaryConverter";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("salary-converter", {
  description: "Convert hourly, weekly, monthly and yearly pay, internship stipends and India LPA. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="salary-converter"
      lead="Convert pay between hourly, daily, weekly, monthly and yearly, work out an internship stipend, or turn India LPA into a monthly figure."
    >
      <SalaryConverter />
    </ToolShell>
  );
}
