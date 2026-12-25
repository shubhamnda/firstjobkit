import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd, ORG_ID, WEBSITE_ID, breadcrumbJsonLd } from "@/components/seo/JsonLd";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { absUrl, ogImage, pageMeta } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  if (!g) return {};
  return pageMeta(`/guides/${g.slug}/`, { title: g.seoTitle ?? g.title, description: g.description, image: `guide-${g.slug}`, type: "article" });
}

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const path = `/guides/${g.slug}/`;
  // the next four, wrapping round, so every guide is linked from others and not only the newest
  const at = GUIDES.indexOf(g);
  const others = [1, 2, 3, 4].map((k) => GUIDES[(at + k) % GUIDES.length]);
  return (
    <main id="main" className="app-page">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            "@id": `${absUrl(path)}#article`,
            headline: g.title,
            description: g.description,
            url: absUrl(path),
            inLanguage: "en",
            image: ogImage(`guide-${g.slug}`).url,
            datePublished: g.published,
            dateModified: g.updated,
            author: { "@id": ORG_ID },
            publisher: { "@id": ORG_ID },
            isPartOf: { "@id": WEBSITE_ID },
            mainEntityOfPage: absUrl(path),
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Guides", path: "/guides/" },
            { name: g.title, path },
          ]),
        ]}
      />
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/guides/">Guides</Link>
          <span aria-hidden="true">/</span>
          <span>{g.title}</span>
        </nav>
        <div className="app-head">
          <h1>{g.title}</h1>
          <p>{g.lead}</p>
          <p className="t-small muted">
            {g.dataDate && <>{g.dataDate.label} <time dateTime={g.dataDate.date}>{fmt(g.dataDate.date)}</time> · </>}
            Checked <time dateTime={g.updated}>{fmt(g.updated)}</time> · by <Link href="/about/">FirstJobKit</Link>
          </p>
        </div>
        <div className="prose">
          <h2>In short</h2>
          {g.summary}
          {g.body}
          {g.sources?.length ? (
            <>
              <h2>Sources</h2>
              <ul>
                {g.sources.map((x) => (
                  <li key={x.href + x.label}>
                    <a href={x.href} target="_blank" rel="noopener">{x.label}</a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <h2>More guides</h2>
          <ul>
            {others.map((x) => (
              <li key={x.slug}><Link href={`/guides/${x.slug}/`}>{x.title}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
