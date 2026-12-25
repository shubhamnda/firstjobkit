import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { MIN_INDEXED_JOBS, SEGMENTS } from "@/lib/jobs/segments";
import { readCrawl, readSegment } from "@/lib/jobs/showcase";
import { absUrl } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import { ROLE_PAGES } from "@/lib/tools/interview-questions/roles";

export const dynamic = "force-static";

/** A job landing page goes in the sitemap only when it has enough jobs to be worth a visit (the page itself is noindex below that). */
const MIN_SEGMENT_JOBS = MIN_INDEXED_JOBS;

/**
 * lastmod only where it is true: the crawl date for pages built from the jobs, the written date for
 * guides. Tool and info pages carry none (the build date would say every page changed every day).
 * No priority or changefreq: search engines ignore both.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const crawl = await readCrawl();
  const jobsDate = crawl ? new Date(crawl.meta.updatedAt) : undefined;
  const page = (path: string, lastModified?: Date | string) => ({ url: absUrl(path), ...(lastModified ? { lastModified } : {}) });
  const segments = await Promise.all(
    SEGMENTS.map(async (s) => ({ s, total: crawl ? ((await readSegment(s.slug))?.total ?? 0) : MIN_SEGMENT_JOBS })),
  );
  return [
    page("/", jobsDate),
    page("/jobs/", jobsDate),
    page("/tools/"),
    ...TOOLS.map((t) => page(`/tools/${t.slug}/`)),
    // landing pages for one use of a tool (not in TOOLS, so the tool count stays the same)
    page("/tools/in-hand-salary-calculator/"),
    page("/tools/interview-questions/freshers/"),
    page("/tools/resume-format-for-freshers/"),
    ...ROLE_PAGES.map((r) => page(`/tools/interview-questions/${r.slug}/`)),
    ...segments.filter((x) => x.total >= MIN_SEGMENT_JOBS).map(({ s }) => page(`/jobs/${s.slug}/`, jobsDate)),
    page("/guides/", GUIDES[0]?.updated),
    ...GUIDES.map((g) => page(`/guides/${g.slug}/`, g.updated)),
    page("/alerts/"),
    page("/about/"),
    page("/sponsor/"),
    page("/privacy/"),
    page("/terms/"),
  ];
}
