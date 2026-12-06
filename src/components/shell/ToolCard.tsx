import Link from "next/link";
import type { Tool } from "@/lib/tools";
import { GROUP_COLOUR, IconTile, TOOL_ICON } from "./icons";

export function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tools/${tool.slug}/`} className="tool-card">
      <IconTile icon={TOOL_ICON[tool.slug]} colour={GROUP_COLOUR[tool.group]} size={44} />
      <span className="tool-card__name">{tool.name}</span>
      <span className="tool-card__sum">{tool.summary}</span>
    </Link>
  );
}
