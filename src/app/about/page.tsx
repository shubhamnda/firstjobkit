import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/site/TextPage";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/lib/tools";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/about/", {
  title: "How FirstJobKit works",
  description: "Where the jobs come from, how they are sorted, and why every tool runs in your browser.",
});

export default function AboutPage() {
  return (
    <TextPage title="How FirstJobKit works" lead="A free, open-source job search site for every job seeker in every country, from a first internship to a senior role.">
      <h2>Where the jobs come from</h2>
      <p>
        Each day a crawler reads the public job boards that companies publish through their hiring systems, such as
        Greenhouse, Lever, Ashby, SmartRecruiters, Workable and Recruitee. It keeps jobs at every level, from internships
        and apprenticeships to senior and leadership roles. Every listing links to the company’s own posting, so you
        always apply at the source.
      </p>
      <h2>How jobs are sorted</h2>
      <ul>
        <li><strong>Level</strong> comes from the title and the hiring system’s own fields: internship, apprenticeship, new grad, entry level, mid level, senior, and lead or manager.</li>
        <li><strong>Experience asked</strong> is the largest “N years” the description mentions. Early-career jobs that ask for 2 or more years are marked, and you can hide them.</li>
        <li><strong>Visa sponsorship</strong> is marked only when the posting says it sponsors, or says it does not. Most postings say neither.</li>
        <li><strong>Salary</strong> is shown when the company publishes a range.</li>
      </ul>
      <p>The sorting is automatic and can be wrong. Always read the original posting before you apply.</p>
      <h2>Why the tools run in your browser</h2>
      <p>
        Resumes, offer letters and salary details are personal. All {TOOLS.length} tools work on your device: nothing you
        type or upload is sent to a server, and there is no account. Your work is saved in this browser’s local storage,
        and you can export it at any time.
      </p>
      <h2>Free and open source</h2>
      <p>
        FirstJobKit is free to use. The code is open source, and it builds on other open-source projects listed on the{" "}
        <Link href="/credits/">credits page</Link>.
        {SITE.repo && (<> You can read or improve it on <a href={SITE.repo}>GitHub</a>.</>)}
      </p>
    </TextPage>
  );
}
