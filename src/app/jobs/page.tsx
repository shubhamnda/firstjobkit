import type { Metadata } from "next";
import Link from "next/link";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { JobSearch } from "@/components/jobs/JobSearch";
import { SegmentLinks } from "@/components/jobs/SegmentLinks";
import { pageMeta } from "@/lib/seo";
import type { JobsMeta } from "@/lib/jobs/schema";

/** "843,000+" from the build's job count, rounded down; "" when the count is missing or small. */
async function countLabel(): Promise<string> {
  try {
    const meta = JSON.parse(await readFile(path.join(process.cwd(), "public", "data", "meta.json"), "utf8")) as JobsMeta;
    return meta.total >= 1000 ? `${(Math.floor(meta.total / 1000) * 1000).toLocaleString("en-US")}+` : "";
  } catch {
    return "";
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const n = await countLabel();
  return pageMeta("/jobs/", {
    title: n ? `Job search: ${n} jobs from company career pages` : "Job search: jobs from company career pages",
    description: `Search ${n ? `${n} ` : ""}jobs from company career pages, from internships to senior roles. Filter by level, country, remote, visa sponsorship and salary. Free, no sign-up.`,
  });
}

export default function JobsPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>Jobs from company career pages</h1>
          <p>Jobs at every level, from internships and graduate roles to senior and leadership positions, collected each day from the companies’ own hiring pages. Every link opens the original posting. Want new matches without checking back? Set up <Link href="/alerts/">job alerts</Link>.</p>
        </div>
        <JobSearch />
        <SegmentLinks title="Browse jobs by level, field and country" />
      </div>
    </main>
  );
}
