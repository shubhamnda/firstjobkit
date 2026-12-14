import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/JsonLd";
import { TextPage } from "@/components/site/TextPage";
import { GUIDES } from "@/lib/guides";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/guides/", {
  title: "Job search guides for freshers",
  description: "Plain guides for a first job search: the best job sites in India, fake job offer red flags, salary negotiation, ghost jobs, visas and PF rules.",
});

export default function GuidesPage() {
  return (
    <TextPage title="Job search guides" lead="Short, plain answers to the questions that come up in a first job search, each with the free tools that act on it.">
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides/" }])} />
      <ul>
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/guides/${g.slug}/`}><strong>{g.title}</strong></Link>
            <br />
            {g.lead}
          </li>
        ))}
      </ul>
      <p>
        Looking for jobs instead? Start with <Link href="/jobs/fresher-jobs-in-india/">fresher jobs in India</Link> or the{" "}
        <Link href="/jobs/">full job search</Link>.
      </p>
    </TextPage>
  );
}
