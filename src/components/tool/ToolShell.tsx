import { ShieldCheck } from "lucide-react";
import { GROUPS, TOOLS, toolBySlug } from "@/lib/tools";
import { JsonLd, breadcrumbJsonLd, webAppJsonLd } from "@/components/seo/JsonLd";
import { GROUP_COLOUR, IconTile, TOOL_ICON } from "@/components/shell/icons";
import { ToolCard } from "@/components/shell/ToolCard";
import { FavButton, TrackRecent } from "./ToolExtras";

/**
 * The frame every tool page uses: the tool's icon, h1, one line under it, the privacy line and a
 * favourite button, then the tool itself, then three related tools.
 * Server component; put the interactive tool inside as a client component.
 */
export function ToolShell({
  slug,
  lead,
  children,
  wide = false,
}: {
  slug: string;
  /** one or two sentences under the h1; defaults to the registry summary */
  lead?: string;
  children: React.ReactNode;
  /** kept for the pages that pass it; every tool now uses the full content width */
  wide?: boolean;
}) {
  const tool = toolBySlug(slug);
  if (!tool) throw new Error(`Unknown tool slug: ${slug}`);
  const related = TOOLS.filter((t) => t.slug !== slug && t.group === tool.group)
    .concat(TOOLS.filter((t) => t.group !== tool.group))
    .slice(0, 3);

  const group = GROUPS.find((g) => g.id === tool.group)!;
  const category = tool.group === "offer" ? "FinanceApplication" : tool.group === "track" ? "ProductivityApplication" : "BusinessApplication";

  return (
    <main id="main" className="app-page">
      <JsonLd
        data={[
          webAppJsonLd({ name: tool.name, description: lead ?? tool.summary, path: `/tools/${slug}/`, category }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Tools", path: "/tools/" },
            { name: group.name, path: `/tools/#${group.id}` },
            { name: tool.name, path: `/tools/${slug}/` },
          ]),
        ]}
      />
      <TrackRecent slug={slug} />
      <div className="wrap">
        <div className="tool-head">
          <IconTile icon={TOOL_ICON[slug]} colour={GROUP_COLOUR[tool.group]} size={56} />
          <div className="tool-head__text">
            <h1>{tool.name}</h1>
            <p>{lead ?? tool.summary}</p>
            <p className="tool-privacy">
              <ShieldCheck size={16} aria-hidden="true" />
              Runs in your browser. Nothing you type is uploaded.
            </p>
          </div>
          <FavButton slug={slug} />
        </div>
        <div className={wide ? "tool-body tool-body--wide" : "tool-body"}>{children}</div>

        <section className="related" aria-labelledby="related-h">
          <div className="section-title">
            <h2 id="related-h">Related tools</h2>
          </div>
          <div className="tool-grid">
            {related.map((t) => (
              <ToolCard key={t.slug} tool={t} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
