import Link from "next/link";
import { Briefcase, ChevronDown, Users, Wrench } from "lucide-react";
import { readCrawl, readPlaces, pickShowcase } from "@/lib/jobs/showcase";
import { EARLY_PARAM } from "@/lib/jobs/places";
import { SEGMENTS } from "@/lib/jobs/segments";
import { GROUPS, TOOLS, toolsInGroup } from "@/lib/tools";
import { GROUP_COLOUR, GROUP_ICON, IconTile } from "@/components/shell/icons";
import { ToolCard } from "@/components/shell/ToolCard";
import { HiringPanel } from "@/components/home/HiringPanel";
import { JobGlobe } from "@/components/home/JobGlobe";
import globe from "@/components/home/job-globe.module.css";
import { RecentStrip } from "@/components/home/RecentStrip";
import { SponsorPanel } from "@/components/home/SponsorPanel";
import { Sticker } from "@/components/home/Sticker";
import { UniversalDrop } from "@/components/home/UniversalDrop";
import { SuggestStrip } from "@/components/site/SuggestStrip";
import s from "@/components/home/home.module.css";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { JsonLd, faqJsonLd } from "@/components/seo/JsonLd";
import { SITE } from "@/lib/site";
import { visitsLabel } from "@/lib/visits";

export const metadata: Metadata = pageMeta("/", {
  title: `${SITE.name}: Free job search + ${TOOLS.length} career tools, no sign-up`,
  absoluteTitle: true,
  description: SITE.description,
});

/** The job searches linked from the home page: a mix of fields, levels and places (all landing pages). */
const HOME_SEARCHES = [
  "remote-jobs",
  "software-engineering-jobs",
  "data-jobs",
  "senior-jobs",
  "internships",
  "new-grad-jobs",
  "fresher-jobs-in-india",
  "jobs-in-united-states",
  "jobs-in-united-kingdom",
  "jobs-in-germany",
  "visa-sponsorship-jobs",
  "marketing-jobs",
];

/** The home page questions, shown as an accordion and given to search engines as an FAQ. */
function faq(countries: number): [string, string][] {
  return [
    ["Is FirstJobKit free?", "Yes. Every tool and the job search are free, with no account and no paid plan, and we will never ask you for money. Sponsors pay for the labelled slots, which keeps it that way."],
    ["Where do the jobs come from?", "From the public job boards companies run on Greenhouse, Lever, Ashby, SmartRecruiters, Workable and Recruitee. We read them every day and keep jobs at every level, from internships and graduate roles to senior positions."],
    ["Do you keep my resume?", "No. Files are read by your browser and never uploaded. Saved work stays in this browser until you clear it in Settings."],
    ["Does it cover my country?", `${countries > 0 ? `Today’s list has jobs in ${countries} countries. ` : ""}Coverage is widest where companies use these hiring systems, and the pay tools cover eight countries.`],
    ["How reliable is the visa sponsorship filter?", "It only shows postings that say they sponsor. Most postings do not say either way, so check with the company."],
  ];
}

export default async function HomePage() {
  const crawl = await readCrawl();
  const places = await readPlaces();
  const meta = crawl?.meta ?? null;
  const hiring = crawl ? pickShowcase(crawl.jobs, 6) : [];
  const countries = crawl ? new Set(crawl.jobs.flatMap((j) => j.co)).size : 0;

  return (
    <main id="main" className={s.home}>
      <JsonLd data={faqJsonLd(faq(countries))} />
      <div className="wrap">
        <section className={s.hero} aria-labelledby="hero-h">
          <span className={s.blobA} aria-hidden="true" />
          <span className={s.blobB} aria-hidden="true" />

          <div className={s.heroMain}>
            <div className={s.kicker}>
              <span className={`hand ${s.kickerHand}`}>free for every job hunt ✶</span>
              <span className={s.fact}>
                {meta ? (
                  <>
                    <Briefcase size={17} aria-hidden="true" /> {meta.total.toLocaleString("en")} jobs today
                  </>
                ) : (
                  <>
                    <Wrench size={17} aria-hidden="true" /> {TOOLS.length} free tools
                  </>
                )}
              </span>
              <span className={`${s.fact} ${s.visitsFact}`}>
                <Users size={17} aria-hidden="true" /> {visitsLabel()} visitors so far
              </span>
            </div>

            <h1 id="hero-h" className={s.h1}>
              Land your{" "}
              <span className={s.underlined}>
                next job.
                <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M4 14 C 60 4, 120 4, 170 10 S 260 16, 296 6" />
                </svg>
              </span>
            </h1>
            <p className={s.h1b}>
              Right in your <span className={s.pill}>browser.</span>
            </p>
            <p className={s.lead}>
              Jobs at every level, resumes, interviews and offers. <strong>Every tool runs inside your browser</strong>, so your resume
              and offer letters never leave this device.
            </p>
            <div className={s.ctaRow}>
              <Link href="/jobs/" className={`btn ${s.btnPop}`}>
                <Briefcase size={18} aria-hidden="true" /> Find jobs
              </Link>
              <Link href="/tools/resume-builder/" className={`btn ${s.btnWhite}`}>
                Build your resume
              </Link>
              <span className={`hand ${s.dropHint}`} aria-hidden="true">
                drop something below
                <svg viewBox="0 0 70 40">
                  <path d="M2 8 C 24 2, 50 6, 62 30" />
                  <path d="M52 26 L 62 31 L 66 20" />
                </svg>
              </span>
            </div>
            <Sticker />
            <UniversalDrop />
          </div>

          <div className={globe.side}>
            {places.length > 0 && <JobGlobe places={places} earlyParam={EARLY_PARAM} />}
            <SponsorPanel />
          </div>
        </section>

        <HiringPanel meta={meta} jobs={hiring} />

        <RecentStrip />

        <section className={s.block} aria-labelledby="popular-h">
          <div className="section-title">
            <h2 id="popular-h">Popular job searches</h2>
            <Link href="/jobs/">Search all jobs</Link>
          </div>
          <ul className={s.chipsRow}>
            {HOME_SEARCHES.map((slug) => SEGMENTS.find((x) => x.slug === slug)).filter((x) => x !== undefined).map((x) => (
              <li key={x.slug}>
                <Link className="chip" href={`/jobs/${x.slug}/`} style={{ minHeight: 40, padding: "0 16px", fontSize: 14.5 }}>
                  {x.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {GROUPS.map((g) => {
          const tools = toolsInGroup(g.id);
          return (
            <section key={g.id} className={s.block} aria-labelledby={`g-${g.id}`}>
              <div className="section-title">
                <h2 id={`g-${g.id}`} className={s.groupTitle}>
                  <IconTile icon={GROUP_ICON[g.id]} colour={GROUP_COLOUR[g.id]} size={36} />
                  {g.name}
                  <span className={s.groupCount}>{tools.length}</span>
                </h2>
                <Link href={`/tools/#${g.id}`}>{g.line.split(".")[0]}</Link>
              </div>
              <div className="tool-grid">
                {tools.map((t) => (
                  <ToolCard key={t.slug} tool={t} />
                ))}
              </div>
            </section>
          );
        })}

        <section className={s.block} aria-labelledby="faq-h">
          <div className="section-title">
            <h2 id="faq-h">Questions</h2>
            <Link href="/about/">How it works</Link>
          </div>
          <div className={s.faq}>
            {faq(countries).map(([q, a]) => (
              <details key={q} className={s.faqItem}>
                <summary>
                  {q}
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <SuggestStrip />
      </div>
    </main>
  );
}
