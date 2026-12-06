import type { Metadata } from "next";
import { TextPage } from "@/components/site/TextPage";
import { pageMeta } from "@/lib/seo";
import { FEED_SOURCES } from "@/lib/jobs/sources";

export const metadata: Metadata = pageMeta("/credits/", {
  title: "Open source credits",
  description: "The open-source projects, data sources, fonts and icons FirstJobKit is built with.",
});

const DATA: [string, string, string][] = [
  ["kalil0321/ats-scrapers", "MIT (code), CC0 (dataset)", "Company job board list"],
  ["amikai/openings-mcp", "MIT", "Company job board list"],
  ["colophon-group/jobseek", "MIT", "Company job board list"],
  ["Riley-Dorrington/job-board-aggregator", "MIT", "Company job board list"],
  ["outscal/OpenJobs", "MIT", "Company job board list"],
  ["career-ops-hq/career-ops", "MIT", "Company job board list"],
  ["ever-co/ever-jobs", "MIT", "Company job board list"],
  ["namaserajesh/ai-job-search-india", "MIT", "Company job board list for India"],
];

const CODE: [string, string, string, string][] = [
  ["Next.js", "https://github.com/vercel/next.js", "MIT", "The website framework"],
  ["React", "https://github.com/facebook/react", "MIT", "Interface library"],
  ["PDF.js", "https://github.com/mozilla/pdf.js", "Apache-2.0", "Reads resume PDFs in your browser"],
  ["React-pdf", "https://github.com/diegomura/react-pdf", "MIT", "Writes resume PDFs in your browser"],
  ["Tailwind CSS", "https://github.com/tailwindlabs/tailwindcss", "MIT", "Layout utilities"],
  ["Lucide", "https://github.com/lucide-icons/lucide", "ISC", "Interface icons"],
  ["Instrument Sans", "https://github.com/Instrument/instrument-sans", "SIL Open Font License 1.1", "Typeface"],
  ["DM Mono", "https://github.com/googlefonts/dm-mono", "SIL Open Font License 1.1", "Typeface"],
  ["Bricolage Grotesque", "https://github.com/ateliertriay/bricolage", "SIL Open Font License 1.1", "Headline typeface"],
  ["Caveat", "https://github.com/googlefonts/caveat", "SIL Open Font License 1.1", "Handwritten notes"],
];

export default function CreditsPage() {
  return (
    <TextPage title="Open source credits" lead="FirstJobKit is built on open-source software and open data. Thank you to everyone who made these.">
      <h2>Where the company list comes from</h2>
      <p>
        The crawler starts from lists of companies and their public job boards, combined from these projects. The jobs
        themselves are read each day from the companies’ own boards on hiring systems such as Greenhouse, Lever, Ashby,
        SmartRecruiters, Workable, Recruitee, Workday, Personio, Teamtailor, BambooHR, Breezy, JazzHR, Jobvite, Pinpoint,
        Rippling, Oracle and Comeet.
      </p>
      <table>
        <thead>
          <tr><th scope="col">Project</th><th scope="col">Licence</th><th scope="col">Used for</th></tr>
        </thead>
        <tbody>
          {DATA.map(([repo, lic, use]) => (
            <tr key={repo}>
              <td><a href={`https://github.com/${repo}`}>{repo}</a></td>
              <td>{lic}</td>
              <td>{use}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Public job feeds</h2>
      <p>
        Some jobs come from public job feeds that list many companies at once. Those jobs show their source next to the
        posting, and the apply button opens the feed’s own link.
      </p>
      <table>
        <thead>
          <tr><th scope="col">Feed</th><th scope="col">Credit</th></tr>
        </thead>
        <tbody>
          {Object.values(FEED_SOURCES).map((f) => (
            <tr key={f.name}>
              <td><a href={f.homepage} rel="noopener">{f.name}</a></td>
              <td>{f.attribution}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Software, fonts and icons</h2>
      <table>
        <thead>
          <tr><th scope="col">Project</th><th scope="col">Licence</th><th scope="col">Used for</th></tr>
        </thead>
        <tbody>
          {CODE.map(([name, url, lic, use]) => (
            <tr key={name}>
              <td><a href={url}>{name}</a></td>
              <td>{lic}</td>
              <td>{use}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Trademarks</h2>
      <p>Product and company names are trademarks of their owners. FirstJobKit is not affiliated with any employer or hiring platform listed.</p>
    </TextPage>
  );
}
