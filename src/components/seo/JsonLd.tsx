import { SITE } from "@/lib/site";
import { absUrl } from "@/lib/seo";

/** Structured data for search engines (schema.org JSON-LD). Server component. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so a value can never close the script tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export const ORG_ID = `${absUrl("/")}#organization`;
export const WEBSITE_ID = `${absUrl("/")}#website`;

/**
 * The site and its owner as one graph: name, logo, profiles, and the search box Google can show
 * under the result. No personal email: the contact address is shown on the sponsor page instead.
 */
export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: SITE.name,
        url: absUrl("/"),
        logo: { "@type": "ImageObject", url: absUrl("/og/icon-512.png"), width: 512, height: 512 },
        description: SITE.description,
        founder: { "@type": "Person", name: "Shubham", sameAs: [SITE.contact.x] },
        sameAs: [...SITE.profiles],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: SITE.name,
        url: absUrl("/"),
        description: SITE.description,
        inLanguage: "en",
        publisher: { "@id": ORG_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${absUrl("/jobs/")}?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absUrl(it.path) })),
  };
}

/** A free web app that runs in the browser: eligible for software rich results. */
export function webAppJsonLd({ name, description, path, category, dateModified }: { name: string; description: string; path: string; category: string; dateModified?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url: absUrl(path),
    applicationCategory: category,
    operatingSystem: "Any (runs in a web browser)",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
    ...(dateModified ? { dateModified } : {}),
  };
}

export function faqJsonLd(qa: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}
