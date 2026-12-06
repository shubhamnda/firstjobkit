import type { MetadataRoute } from "next";
import { SEGMENTS } from "@/lib/jobs/segments";
import { readCrawl } from "@/lib/jobs/showcase";
import { absUrl } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const crawl = await readCrawl();
  const jobsDate = crawl ? new Date(crawl.meta.updatedAt) : new Date();
  const built = new Date();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly", lastModified = built) => ({
    url: absUrl(path),
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    page("/", 1, "daily", jobsDate),
    page("/jobs/", 0.9, "daily", jobsDate),
    page("/tools/", 0.8, "weekly"),
    ...TOOLS.map((t) => page(`/tools/${t.slug}/`, 0.8, "monthly")),
    ...SEGMENTS.map((s) => page(`/jobs/${s.slug}/`, s.group === "Popular" || s.group === "Level" ? 0.8 : 0.6, "daily", jobsDate)),
    page("/alerts/", 0.5, "monthly"),
    page("/about/", 0.4, "monthly"),
    page("/sponsor/", 0.4, "monthly"),
    page("/credits/", 0.2, "monthly"),
    page("/privacy/", 0.2, "monthly"),
    page("/terms/", 0.2, "monthly"),
  ];
}
