import { ShieldCheck } from "lucide-react";
import { TOOLS, toolBySlug } from "@/lib/tools";
import { JsonLd, breadcrumbJsonLd, faqJsonLd, webAppJsonLd } from "@/components/seo/JsonLd";
import { TOOL_HELP, TOOL_SOURCES } from "@/lib/tools/help";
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
  heading,
  path,
  guide: guideProp,
  faq: faqProp,
  summary: summaryProp,
  checked,
}: {
  slug: string;
  /** one or two sentences under the h1; defaults to the registry summary */
  lead?: string;
  children: React.ReactNode;
  /** kept for the pages that pass it; every tool now uses the full content width */
  wide?: boolean;
  /** the h1, when it is not the registry name (a landing page for one use of the tool) */
  heading?: string;
  /** the page's own path, for a landing page that is not /tools/<slug>/ */
  path?: string;
  /** reading content under the tool: how it works, worked examples. Rendered as .prose. */
  guide?: React.ReactNode;
  /** questions and answers under the guide, also given to search engines as an FAQ */
  faq?: [string, string][];
  /** two or three plain sentences that name the site and answer the page's question, quoted by search and AI answers */
  summary?: React.ReactNode;
  /** ISO date the page's facts were last checked by hand (not the build date) */
  checked?: string;
}) {
  const tool = toolBySlug(slug);
  if (!tool) throw new Error(`Unknown tool slug: ${slug}`);
  // a landing page for one use of a tool (its own path) keeps only what it passes
  const help = path ? undefined : TOOL_HELP[slug];
  const summary = summaryProp ?? help?.summary;
  const guide = guideProp ?? help?.guide;
  const faq = faqProp ?? help?.faq;
  const sources = TOOL_SOURCES[path ? path.replace(/^\/tools\/|\/$/g, "") : slug];
  const related = TOOLS.filter((t) => t.slug !== slug && t.group === tool.group)
    .concat(TOOLS.filter((t) => t.group !== tool.group))
    .slice(0, 3);

  const category = tool.group === "offer" ? "FinanceApplication" : tool.group === "track" ? "ProductivityApplication" : "BusinessApplication";
  const toolPath = `/tools/${slug}/`;
  const pagePath = path ?? toolPath;
  const title = heading ?? tool.name;

  return (
    <main id="main" className="app-page">
      <JsonLd
        data={[
          webAppJsonLd({ name: title, description: lead ?? tool.summary, path: pagePath, category, dateModified: checked }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Tools", path: "/tools/" },
            { name: tool.name, path: toolPath },
            ...(pagePath !== toolPath ? [{ name: title, path: pagePath }] : []),
          ]),
          ...(faq?.length ? [faqJsonLd(faq)] : []),
        ]}
      />
      <TrackRecent slug={slug} />
      <div className="wrap">
        <div className="tool-head">
          <IconTile icon={TOOL_ICON[slug]} colour={GROUP_COLOUR[tool.group]} size={56} />
          <div className="tool-head__text">
            <h1>{title}</h1>
            <p>{lead ?? tool.summary}</p>
            <p className="tool-privacy">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Runs in your browser. Nothing you type is uploaded.
                {checked && (
                  <>
                    {" "}Checked <time dateTime={checked}>{new Date(`${checked}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time>.
                  </>
                )}
              </span>
            </p>
          </div>
          <FavButton slug={slug} />
        </div>
        <div className={wide ? "tool-body tool-body--wide" : "tool-body"}>{children}</div>

        {summary && (
          <section className="tool-guide prose" aria-labelledby="summary-h">
            <h2 id="summary-h">In short</h2>
            {summary}
          </section>
        )}
        {guide && <section className="tool-guide prose">{guide}</section>}
        {sources?.length ? (
          <section className="tool-guide prose" aria-labelledby="sources-h">
            <h2 id="sources-h">Sources</h2>
            <ul>
              {sources.map((x) => (
                <li key={x.href + x.label}>
                  <a href={x.href} target="_blank" rel="noopener">{x.label}</a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {faq?.length ? (
          <section className="tool-guide" aria-labelledby="faq-h">
            <h2 id="faq-h" className="tool-guide__h">Questions</h2>
            <div className="faq">
              {faq.map(([q, a]) => (
                <div key={q} className="faq__item">
                  <h3>{q}</h3>
                  <p>{a}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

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
