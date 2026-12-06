"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { toolBySlug } from "@/lib/tools";
import { GROUP_COLOUR, IconTile, TOOL_ICON } from "@/components/shell/icons";

/** A grid of tool cards from slugs, with an optional star button on each. */
export function ToolList({ slugs, onUnstar }: { slugs: string[]; onUnstar?: (slug: string) => void }) {
  const tools = slugs.map(toolBySlug).filter((t) => t !== undefined);
  return (
    <div className="tool-grid">
      {tools.map((t) => (
        <div key={t.slug} style={{ position: "relative" }}>
          <Link href={`/tools/${t.slug}/`} className="tool-card" style={{ height: "100%" }}>
            <IconTile icon={TOOL_ICON[t.slug]} colour={GROUP_COLOUR[t.group]} size={44} />
            <span className="tool-card__name" style={{ paddingRight: onUnstar ? 36 : 0 }}>{t.name}</span>
            <span className="tool-card__sum">{t.summary}</span>
          </Link>
          {onUnstar && (
            <button
              type="button"
              className="icon-btn"
              style={{ position: "absolute", top: 12, right: 12, width: 36, height: 36 }}
              aria-label={`Remove ${t.name} from favorites`}
              onClick={() => onUnstar(t.slug)}
            >
              <Star size={17} fill="#f2a516" color="#f2a516" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
