import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/JsonLd";
import { TextPage } from "@/components/site/TextPage";
import { GUIDES } from "@/lib/guides";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/guides/", {
  title: "Job search guides: hiring data, salaries, scams and visas",
  description: "Plain guides for your job search: who is hiring in India, skills in demand, remote jobs, in-hand salary, job scams, negotiation, visas and PF rules.",
});

export default function GuidesPage() {
  return (
    <TextPage title="Job search guides" lead="Short, plain answers to the questions that come up in a job search, at any level, each with the free tools that act on it.">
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
        Looking for jobs instead? Start with <Link href="/jobs/jobs-in-india/">jobs in India</Link>,{" "}
        <Link href="/jobs/fresher-jobs-in-india/">fresher jobs</Link> or the <Link href="/jobs/">full job search</Link>.
      </p>
    </TextPage>
  );
}
