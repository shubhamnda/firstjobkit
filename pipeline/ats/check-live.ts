/**
 * Dev-only live check for one board or one feed. Hits the real endpoint (keep usage small).
 *
 *   pnpm exec tsx pipeline/ats/check-live.ts --ats workday --slug salesforce.wd12/External_Career_Site
 *   pnpm exec tsx pipeline/ats/check-live.ts --ats personio --slug personio [--name "Personio"] [--com]
 *   pnpm exec tsx pipeline/ats/check-live.ts --url https://jobs.jobvite.com/internetbrands
 *   pnpm exec tsx pipeline/ats/check-live.ts --feed remotive
 *   pnpm exec tsx pipeline/ats/check-live.ts ... --no-detail   (prefilter always false: list data only)
 *   pnpm exec tsx pipeline/ats/check-live.ts ... --detail-all  (prefilter always true: test detail calls; small boards only)
 *   pnpm exec tsx pipeline/ats/check-live.ts ... --json        (one-line JSON summary, for scripting)
 *
 * Prints postings found, how many got a description / date / country, and 3 sample jobs.
 */
import { FEEDS } from "../feeds";
import { parseAtsUrl, ATS_LIST, type Ats } from "../lib/ats-url";
import { stats } from "../lib/http";
import { normalize, worthDetail } from "../lib/normalize";
import type { RawJob, SeedCompany } from "../lib/types";
import { FETCHERS } from "./index";

const argv = process.argv.slice(2);
const arg = (n: string) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const flag = (n: string) => argv.includes(`--${n}`);

function summary(label: string, total: number, jobs: RawJob[], ms: number, company?: string) {
  const now = new Date();
  const withText = jobs.filter((j) => j.text.length > 40).length;
  const withDate = jobs.filter((j) => j.dates.some((d) => d !== null && d !== undefined && d !== "")).length;
  const withCountry = jobs.filter((j) => j.countryHints.length).length;
  const withSalary = jobs.filter((j) => j.salary).length;
  let kept = 0;
  for (const j of jobs) if ("job" in normalize(j, now, "all")) kept++;
  const out = { label, company, total, jobs: jobs.length, withText, withDate, withCountry, withSalary, normalized: kept, requests: stats.requests, rateLimited: stats.rateLimited, challenged: stats.challenged, seconds: +(ms / 1000).toFixed(1) };
  if (flag("json")) {
    console.log(JSON.stringify(out));
    return;
  }
  console.log(`\n${label}${company ? ` (${company})` : ""}`);
  console.log(`  postings: ${total}  jobs returned: ${jobs.length}  with description: ${withText}  with date: ${withDate}  with country: ${withCountry}  with salary: ${withSalary}`);
  console.log(`  normalize() kept: ${kept}  ·  ${stats.requests} requests, ${stats.rateLimited} 429s, ${stats.challenged} challenges, ${out.seconds}s`);
  const sample = [...jobs.filter((j) => j.text), ...jobs.filter((j) => !j.text)].slice(0, 3);
  for (const j of sample)
    console.log(
      `  - ${j.title} | ${j.company} | ${j.locations.join(" · ") || "-"} | ${j.countryHints.join(",") || "-"} | ${j.mode ?? "-"} | ${j.department || "-"} | dates ${JSON.stringify(j.dates)}${j.salary ? ` | ${JSON.stringify(j.salary)}` : ""}\n    ${j.url}\n    ${j.text.slice(0, 140).replace(/\s+/g, " ")}${j.text.length > 140 ? "…" : ""}`,
    );
}

async function main() {
  const t0 = Date.now();
  const feedId = arg("feed");
  if (feedId) {
    const f = FEEDS.find((x) => x.id === feedId);
    if (!f) throw new Error(`unknown feed ${feedId}; have ${FEEDS.map((x) => x.id).join(", ")}`);
    const jobs = await f.fetch();
    summary(`feed ${f.id}`, jobs.length, jobs, Date.now() - t0);
    return;
  }
  let c: SeedCompany | null = null;
  if (arg("url")) {
    const b = parseAtsUrl(arg("url")!);
    if (!b) throw new Error(`not a supported ATS URL: ${arg("url")}`);
    c = { ats: b.ats, slug: b.slug, name: arg("name") ?? b.slug, ...(b.eu !== undefined ? { eu: b.eu } : {}) };
  } else if (arg("ats") && arg("slug")) {
    const ats = arg("ats") as Ats;
    if (!ATS_LIST.includes(ats)) throw new Error(`unknown ats ${ats}; have ${ATS_LIST.join(", ")}`);
    c = { ats, slug: arg("slug")!, name: arg("name") ?? arg("slug")!, ...(flag("com") ? { eu: false } : flag("eu") ? { eu: true } : {}) };
  }
  if (!c) {
    console.error("usage: --ats <ats> --slug <slug> | --url <careers url> | --feed <id>");
    process.exit(2);
  }
  const now = new Date();
  let detailCalls = 0;
  const prefilter = flag("no-detail")
    ? () => false
    : flag("detail-all")
      ? () => (detailCalls++, true)
      : (t: string, h: RawJob["hints"], d: RawJob["dates"]) => {
        const ok = worthDetail(t, h, d, now);
        if (ok) detailCalls++;
        return ok;
      };
  const res = await FETCHERS[c.ats](c, prefilter);
  summary(`${c.ats} ${c.slug}`, res.total, res.jobs, Date.now() - t0, res.company);
  if (!flag("json")) console.log(`  prefilter passed (detail fetched): ${detailCalls}`);
}

main().catch((e) => {
  console.error(`FAILED: ${e instanceof Error ? `${e.message}${(e as { status?: number }).status !== undefined ? ` (status ${(e as { status?: number }).status})` : ""}` : String(e)}`);
  process.exit(1);
});
