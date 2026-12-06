/**
 * Teamtailor: the RSS feed of every Teamtailor career site.
 *
 *   GET https://{host}/jobs.rss      host = `acme.teamtailor.com` or a custom domain (`careers.acme.com`)
 *
 * One request per board with descriptions, locations (tt:location with country), department and
 * remote status. Teamtailor lets each company opt out of crawlers; some career sites serve
 * `Disallow: /` in robots.txt, so we check robots.txt first and skip those boards.
 */
import { fetchText, HttpError, robotsAllowed } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import type { Fetcher, RawJob, SeedCompany } from "../lib/types";
import type { WorkMode } from "../../src/lib/jobs/schema";
import { uniq } from "./util";
import { xmlBlocks, xmlRaw, xmlText } from "./xml";

export function teamtailorHost(slug: string): string {
  return slug
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
}

const MODE: Record<string, WorkMode> = { fully: "remote", remote: "remote", hybrid: "hybrid", none: "onsite", temporary: "hybrid" };

export function parseTeamtailor(xml: string, c: SeedCompany): { company?: string; jobs: RawJob[] } {
  const channel = xmlBlocks(xml, "channel")[0] ?? xml;
  const head = channel.split("<item")[0];
  const company = cleanLine(xmlText(head, "title")) || undefined;
  const jobs = xmlBlocks(channel, "item").map((it) => {
    const link = xmlText(it, "link");
    const locs = xmlBlocks(it, "tt:location");
    const remote = xmlText(it, "remoteStatus").toLowerCase();
    return {
      source: "teamtailor",
      companySlug: c.slug,
      company: company || c.name,
      id: link.match(/\/jobs\/(\d+)/)?.[1] ?? xmlText(it, "guid"),
      title: cleanLine(xmlText(it, "title")),
      url: link,
      locations: uniq(
        locs.map((l) => {
          const city = cleanLine(xmlText(l, "tt:city"));
          const country = cleanLine(xmlText(l, "tt:country"));
          return city || country ? [city, country].filter(Boolean).join(", ") : cleanLine(xmlText(l, "tt:name"));
        }),
      ),
      countryHints: uniq(locs.map((l) => cleanLine(xmlText(l, "tt:country")))),
      department: uniq([xmlText(it, "tt:department"), xmlText(it, "tt:role")].map(cleanLine)).join(" / "),
      // the description is HTML escaped once inside the XML
      text: htmlToText(xmlText(it, "description") || xmlRaw(it, "description")),
      dates: [xmlText(it, "pubDate")],
      mode: MODE[remote] ?? null,
      hints: {},
    } satisfies RawJob;
  });
  return { company, jobs };
}

export const teamtailor: Fetcher = async (c) => {
  const url = `https://${teamtailorHost(c.slug)}/jobs.rss`;
  if (!(await robotsAllowed(url))) throw new HttpError(403, "disallowed by robots.txt");
  const { company, jobs } = parseTeamtailor(await fetchText(url), c);
  const kept = jobs.filter((j) => j.title && j.url);
  return { company, total: kept.length, jobs: kept };
};
