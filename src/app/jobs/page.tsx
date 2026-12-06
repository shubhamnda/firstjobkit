import type { Metadata } from "next";
import { JobSearch } from "@/components/jobs/JobSearch";
import { SegmentLinks } from "@/components/jobs/SegmentLinks";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/jobs/", {
  title: "Job search: jobs at every level from company career pages",
  description:
    "Search jobs worldwide at every level, from internships and graduate roles to senior and leadership positions, pulled each day from company career pages. Filter by remote work, visa sponsorship, salary and more.",
});

export default function JobsPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>Jobs from company career pages</h1>
          <p>Jobs at every level, from internships and graduate roles to senior and leadership positions, collected each day from the companies’ own hiring pages. Every link opens the original posting.</p>
        </div>
        <JobSearch />
        <SegmentLinks title="Browse jobs by level, field and country" />
      </div>
    </main>
  );
}
