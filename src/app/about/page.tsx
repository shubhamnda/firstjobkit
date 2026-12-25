import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/site/TextPage";
import { TOOLS } from "@/lib/tools";
import { pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMeta("/about/", {
  title: "About FirstJobKit: who builds it and how it works",
  absoluteTitle: true,
  description: "Who builds FirstJobKit, where its jobs come from (Greenhouse, Lever, Ashby and other job boards), how they are sorted and why tools run in your browser.",
});

export default function AboutPage() {
  return (
    <TextPage title="How FirstJobKit works" lead="A free job search site for every job seeker in every country, from a first internship to a senior role.">
      <h2>Who builds FirstJobKit</h2>
      <p>
        I’m Shubham, and I built FirstJobKit during my own job hunt. I was checking dozens of company career pages every day
        and pasting the same details into the same kinds of tools, so I wrote a crawler that collects the jobs in one place and
        made the tools I kept needing: a resume builder, an ATS check, salary, PF and gratuity calculators, and a scam checker.
      </p>
      <p>
        It is one person’s project, now visited thousands of times a week. If a job is listed wrong,
        a number looks off or something is missing, tell me on <a href={SITE.contact.x} target="_blank" rel="noopener">X ({SITE.contact.xHandle})</a>.
        Money tools list the official sources they follow, and each shows the date its figures were last checked.
      </p>
      <p>
        FirstJobKit is also listed on{" "}
        {SITE.listings.map((l, i) => (
          <span key={l.href}>
            {i > 0 && (i === SITE.listings.length - 1 ? " and " : ", ")}
            <a href={l.href} target="_blank" rel="noopener">{l.name}</a>
          </span>
        ))}
        , where you can leave a review or follow new features.
      </p>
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
      <h2>Free to use</h2>
      <p>
        FirstJobKit is free to use, with no account. It is kept running by <Link href="/sponsor/">sponsors</Link> and{" "}
        <a href={SITE.coffee} target="_blank" rel="noopener">tips</a>. Read the <Link href="/guides/">job search guides</Link> for help
        with the rest of the search.
      </p>
    </TextPage>
  );
}
