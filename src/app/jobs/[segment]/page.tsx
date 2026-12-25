import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, Building2, CalendarDays, SlidersHorizontal } from "lucide-react";
import { filtersToParams } from "@/lib/jobs/filter";
import { asksExperience } from "@/lib/jobs/index-format";
import { LEVEL_LABEL, MODE_LABEL, formatSalary } from "@/lib/jobs/labels";
import { jobShare } from "@/lib/jobs/share";
import { MIN_INDEXED_JOBS, SEGMENTS, segmentBySlug, segmentFilters } from "@/lib/jobs/segments";
import { readSegment } from "@/lib/jobs/showcase";
import { EARLY_LEVELS } from "@/lib/jobs/schema";
import { absUrl, fitTitle, pageMeta } from "@/lib/seo";
import { JsonLd, ORG_ID, WEBSITE_ID, breadcrumbJsonLd } from "@/components/seo/JsonLd";
import { SEGMENT_GUIDES } from "@/lib/jobs/segment-guides";
import { listJoin, segmentInsights } from "@/lib/jobs/segment-insights";
import { skillLabel } from "@/lib/tools/skills-in-demand/count";
import { SegmentLinks } from "@/components/jobs/SegmentLinks";
import { AskAiButton } from "@/components/jobs/AskAiButton";
import { ShareButton } from "@/components/jobs/ShareButton";
import { SourceCredit } from "@/components/jobs/SourceCredit";
import { feedSource } from "@/lib/jobs/sources";
import s from "@/components/jobs/landing.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return SEGMENTS.map((x) => ({ segment: x.slug }));
}

const SHOWN = 60;
/** Company postings are not endorsed links (nofollow); feed postings link as their providers ask (Remote OK: followed). */
const applyRel = (src: Parameters<typeof feedSource>[0]) => (feedSource(src) ? "noopener" : "nofollow noopener noreferrer");
const COLOURS = ["#ff6a4d", "#3d7bff", "#20b26b", "#f2a516", "#10b3a3", "#ee4a6e", "#16181d"];
const colourFor = (name: string) => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLOURS[h % COLOURS.length];
};
const initials = (name: string) => {
  const w = name.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] ?? "?") + (w.length > 1 ? w[1][0] : (w[0]?.[1] ?? ""))).toUpperCase();
};

/** The page's numbers and newest jobs, precomputed by the pipeline (no job list is loaded at build time). */
async function load(slug: string) {
  const seg = segmentBySlug(slug);
  if (!seg) return null;
  const data = await readSegment(slug);
  return {
    seg,
    jobs: data?.jobs ?? [],
    total: data?.total ?? 0,
    companies: data?.companies ?? 0,
    updated: data ? new Date(data.updatedAt) : null,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ segment: string }> }): Promise<Metadata> {
  const { segment } = await params;
  const d = await load(segment);
  if (!d) return {};
  const n = d.total;
  const count = n > 0 ? `${n.toLocaleString("en")} open ` : "";
  const title = `${d.seg.name}${n > 0 ? ` (${n.toLocaleString("en")} open)` : ""}`;
  const meta = pageMeta(`/jobs/${segment}/`, {
    title: fitTitle(`${title}: updated daily`, title),
    description: `Find ${count}${d.seg.short} for free, from ${d.companies > 0 ? `${d.companies.toLocaleString("en")} companies’ ` : ""}own career pages. Updated every day. No sign-up and no fees, ever.`,
    image: `jobs-${segment}`,
  });
  // too few jobs to be a good search result yet: keep the page for visitors, out of the index
  return d.updated && n < MIN_INDEXED_JOBS ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function SegmentPage({ params }: { params: Promise<{ segment: string }> }) {
  const { segment } = await params;
  const d = await load(segment);
  if (!d) notFound();
  const { seg, jobs, total, companies, updated } = d;
  const earlySeg = !!seg.filters.lv?.length && seg.filters.lv.every((l) => EARLY_LEVELS.includes(l));
  const indiaSeg = !!seg.filters.r?.includes("india");
  const searchHref = `/jobs/?${filtersToParams(segmentFilters(seg)).toString()}`;
  const guide = SEGMENT_GUIDES[seg.slug];
  const x = updated && jobs.length >= 10 ? segmentInsights(jobs, updated) : null;
  const pageUrl = absUrl(`/jobs/${seg.slug}/`);

  return (
    <main id="main" className="app-page">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "@id": `${pageUrl}#webpage`,
            url: pageUrl,
            name: seg.name,
            description: `${seg.name} from company career pages, updated daily.`,
            inLanguage: "en",
            isPartOf: { "@id": WEBSITE_ID },
            publisher: { "@id": ORG_ID },
            ...(updated ? { dateModified: updated.toISOString().slice(0, 10) } : {}),
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Jobs", path: "/jobs/" },
            { name: seg.name, path: `/jobs/${seg.slug}/` },
          ]),
        ]}
      />
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/jobs/">Jobs</Link>
          <span aria-hidden="true">/</span>
          <span>{seg.name}</span>
        </nav>
        <div className={s.head}>
          <h1>{seg.name}</h1>
          <p>
            {total > 0
              ? `${total.toLocaleString("en")} ${seg.short} from ${companies.toLocaleString("en")} companies, collected from their own career pages. Every link opens the original posting, and applying is always free.`
              : `New ${seg.short} appear here as companies post them. The list is collected every day from company career pages.`}
          </p>
          <div className={s.facts}>
            <span className={s.fact}><Briefcase size={15} aria-hidden="true" /> {total.toLocaleString("en")} open</span>
            <span className={s.fact}><Building2 size={15} aria-hidden="true" /> {companies.toLocaleString("en")} companies</span>
            {updated && (
              <span className={s.fact}>
                <CalendarDays size={15} aria-hidden="true" /> Updated {updated.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            )}
          </div>
        </div>
        <div className={s.cta}>
          <Link className="btn btn--primary" href={searchHref}>
            <SlidersHorizontal size={17} aria-hidden="true" /> Filter all {total > 0 ? total.toLocaleString("en") : ""} {seg.short}
          </Link>
          <Link className="btn btn--secondary" href="/tools/resume-builder/">Build your resume</Link>
        </div>

        {jobs.length === 0 ? (
          <p className={s.empty}>No open {seg.short} right now. Try the <Link href="/jobs/" className="link">full job search</Link>.</p>
        ) : (
          <>
            <h2 className="sr-only">Newest {seg.short}</h2>
            <ol className={s.list}>
              {jobs.slice(0, SHOWN).map((j) => (
                <li key={j.i} className={s.row}>
                  <span className={s.avatar} style={{ background: colourFor(j.c) }} aria-hidden="true">{initials(j.c)}</span>
                  <div className={s.main}>
                    <h3 className={s.title}>
                      <a href={j.u} target="_blank" rel={applyRel(j.s)}>{j.t}</a>
                    </h3>
                    <p className={s.meta}>
                      <span>{j.c}</span>
                      <span>{j.l}</span>
                      <SourceCredit source={j.s} />
                      <time dateTime={j.d}>{new Date(`${j.d}T00:00:00Z`).toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" })}</time>
                    </p>
                    <p className={s.tags}>
                      <span className="tag">{LEVEL_LABEL[j.lv]}</span>
                      <span className="tag">{MODE_LABEL[j.w]}</span>
                      {j.v === "yes" && <span className="tag tag--ok">Visa sponsorship</span>}
                      {j.sa && <span className="tag">{formatSalary(j.sa)}</span>}
                      {asksExperience(j) && <span className="tag tag--warn">Asks {j.y}+ years</span>}
                    </p>
                  </div>
                  <div className={s.actions}>
                    <a className={`btn btn--secondary btn--sm ${s.apply}`} href={j.u} target="_blank" rel={applyRel(j.s)}>
                      Apply on company site
                    </a>
                    <AskAiButton job={{ t: j.t, c: j.c, l: j.l, u: j.u, lv: j.lv, w: j.w, k: j.k, y: j.y }} className="btn btn--secondary btn--sm" />
                    <ShareButton item={jobShare(j)} about={`${j.t} at ${j.c}`} className="btn btn--secondary btn--sm" />
                  </div>
                </li>
              ))}
            </ol>
            {total > jobs.length && (
              <p className={s.more}>
                <Link className="btn btn--primary" href={searchHref}>See all {total.toLocaleString("en")} {seg.short}</Link>
              </p>
            )}
          </>
        )}

        {(x || guide) && (
          <section className="prose" aria-labelledby="about-list-h" style={{ marginTop: "var(--s-8)" }}>
            <h2 id="about-list-h">{guide?.heading ?? `About these ${seg.short}`}</h2>
            {x && (
              <p>
                Of the newest {x.n} {seg.short} listed above
                {x.lastWeek > 0 ? `, ${x.lastWeek} were posted in the last 7 days` : ""}
                {x.places.length ? `. The most common locations are ${listJoin(x.places)}` : ""}
                {x.companies.length ? `, and ${listJoin(x.companies)} have the most openings` : ""}.{" "}
                {x.remote > 0 || x.hybrid > 0
                  ? `${x.remote} ${x.remote === 1 ? "is" : "are"} fully remote and ${x.hybrid} hybrid. `
                  : "All of them are on-site. "}
                {x.salary > 0 ? `${x.salary} state a salary or stipend. ` : "None state a salary, so ask about pay early. "}
                {earlySeg && x.asksYears > 0 ? `${x.asksYears} ask for 2 or more years of experience despite being early-career roles, and are marked.` : ""}
              </p>
            )}
            {x && (x.skills.length > 0 || (seg.group !== "Level" && x.levels.length > 1) || x.visa > 0) && (
              <p>
                {x.skills.length > 0 && `The skills these posts mention most are ${listJoin(x.skills.map(skillLabel))}. `}
                {seg.group !== "Level" && x.levels.length > 1 &&
                  `By level: ${listJoin(x.levels.slice(0, 3).map(([l, c]) => `${c} ${LEVEL_LABEL[l].toLowerCase()}`))}. `}
                {x.visa > 0 && `${x.visa} say they sponsor a visa.`}
              </p>
            )}
            {guide?.body}
          </section>
        )}

        <nav aria-label="Free tools for this search" className="prose" style={{ marginTop: "var(--s-8)" }}>
          <h2>Free tools for {seg.short}</h2>
          <ul>
            <li><Link href="/tools/resume-builder/">Resume builder</Link>: a one-page, ATS-friendly PDF</li>
            <li><Link href="/tools/ats-checker/">ATS score checker</Link>: match your resume to a job post</li>
            {earlySeg ? (
              <>
                <li><Link href="/tools/resume-format-for-freshers/">Resume format for freshers</Link>, with a full sample</li>
                <li><Link href="/tools/interview-questions/freshers/">Interview questions for freshers</Link>, with what to say</li>
              </>
            ) : (
              <li><Link href="/tools/interview-questions/">Interview questions</Link> by role, with what a good answer covers</li>
            )}
            {indiaSeg && <li><Link href="/tools/in-hand-salary-calculator/">In-hand salary calculator</Link>: CTC to monthly take-home</li>}
            <li><Link href="/tools/scam-checker/">Job scam checker</Link>: spot fake offers and fee requests</li>
          </ul>
        </nav>

        <SegmentLinks current={seg.slug} title="More job searches" />
      </div>
    </main>
  );
}
