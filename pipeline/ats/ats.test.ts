/**
 * Offline tests for the ATS fetchers added after the first six. Each fetcher runs end to end
 * against recorded (trimmed) real responses in pipeline/ats/testdata/<ats>/, served by a fake
 * global fetch, so no test touches the network.
 *
 *   pnpm exec tsx --test pipeline/ats/ats.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAtsUrl } from "../lib/ats-url";
import { parseRobots, robotsAllows } from "../lib/http";
import type { Prefilter, RawJob, SeedCompany } from "../lib/types";
import { FETCHERS } from "./index";
import { jazzDate } from "./jazzhr";
import { jobviteLastPage } from "./jobvite";
import { jsonAfter, postedAgo, slugify } from "./util";
import { locationFromPath, workdayBoard } from "./workday";
import { xmlBlocks, xmlText } from "./xml";

const HERE = dirname(fileURLToPath(import.meta.url));
const fx = (p: string) => readFileSync(join(HERE, "testdata", p), "utf8");

type Route = [RegExp, string | (() => string), number?];
const calls: string[] = [];
function serve(routes: Route[]) {
  calls.length = 0;
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(url);
    for (const [re, body, status] of routes) {
      if (re.test(url)) return new Response(typeof body === "function" ? body() : body, { status: status ?? 200 });
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

const company = (ats: SeedCompany["ats"], slug: string, name = "Test Co", extra: Partial<SeedCompany> = {}): SeedCompany => ({ ats, slug, name, ...extra });
const none: Prefilter = () => false;
const titled =
  (re: RegExp): Prefilter =>
  (t) =>
    re.test(t);

function sane(jobs: RawJob[], source: string) {
  assert.ok(jobs.length > 0, `${source}: no jobs`);
  for (const j of jobs) {
    assert.equal(j.source, source);
    assert.ok(j.id, `${source}: missing id`);
    assert.ok(j.title, `${source}: missing title`);
    assert.match(j.url, /^https:\/\//, `${source}: bad url ${j.url}`);
    assert.ok(Array.isArray(j.locations) && Array.isArray(j.countryHints) && Array.isArray(j.dates));
  }
  assert.equal(new Set(jobs.map((j) => j.id)).size, jobs.length, `${source}: duplicate ids`);
}

// ── helpers ─────────────────────────────────────────────────────────────────
test("postedAgo converts Workday relative dates", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  assert.equal(postedAgo("Posted Today", now), "2026-12-05");
  assert.equal(postedAgo("Posted Yesterday", now), "2026-12-04");
  assert.equal(postedAgo("Posted 3 Days Ago", now), "2026-12-02");
  assert.equal(postedAgo("Posted 30+ Days Ago", now), "2026-11-04");
  assert.equal(postedAgo("whenever", now), null);
});

test("small parsers", () => {
  assert.equal(slugify("Iwerta GmbH & Co. KG"), "iwerta-gmbh-and-co-kg");
  assert.equal(jazzDate("job_20260106122430_CR9WJRTY9BDUBAKM"), "2026-01-06T12:24:30Z");
  assert.equal(locationFromPath("/job/India---Hyderabad/Manager_JR1"), "India - Hyderabad");
  assert.deepEqual(workdayBoard("nvidia.wd5/NVIDIAExternalCareerSite")?.api, "https://nvidia.wd5.myworkdayjobs.com/wday/cxs/nvidia/NVIDIAExternalCareerSite");
  assert.equal(workdayBoard("nvidia/NVIDIA"), null);
  assert.deepEqual(jsonAfter('x = 1; var DATA = [{"a":"]"},{"b":2}];', "DATA ="), [{ a: "]" }, { b: 2 }]);
  assert.equal(jobviteLastPage('<a href="?p=1">2</a><a href="/x/jobs?p=3">4</a>'), 3);
  const xml = "<a><b>1</b><c><b>2</b></c><d><![CDATA[<p>x &amp; y</p>]]></d><e>Q &amp; A</e></a>";
  assert.deepEqual(xmlBlocks(xml, "b"), ["1", "2"]);
  assert.equal(xmlText(xml, "d"), "<p>x &amp; y</p>");
  assert.equal(xmlText(xml, "e"), "Q & A");
});

test("robots.txt rules", () => {
  const rules = parseRobots("User-agent: AhrefsBot\nDisallow: /\n\nUser-agent: *\nDisallow: /app/\nAllow: /app/public\n");
  assert.equal(robotsAllows(rules, "/jobs.rss"), true);
  assert.equal(robotsAllows(rules, "/app/x"), false);
  assert.equal(robotsAllows(rules, "/app/public/x"), true);
  assert.equal(robotsAllows(parseRobots("User-Agent: *\nDisallow: /\n"), "/jobs.rss"), false);
  assert.equal(robotsAllows(parseRobots("User-agent: *\nDisallow: /\nDisallow: /*company\nAllow: /login"), "/career?company=esa"), false);
  assert.equal(robotsAllows(parseRobots("User-agent: FirstJobKitBot\nAllow: /\n\nUser-agent: *\nDisallow: /\n"), "/x"), true);
});

test("parseAtsUrl handles the new platforms", () => {
  const p = (u: string) => parseAtsUrl(u);
  assert.deepEqual(p("https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/X_JR1"), { ats: "workday", slug: "nvidia.wd5/NVIDIAExternalCareerSite" });
  assert.deepEqual(p("https://intel.wd1.myworkdayjobs.com/Careers"), { ats: "workday", slug: "intel.wd1/Careers" });
  assert.deepEqual(p("https://foo.jobs.personio.com/job/1"), { ats: "personio", slug: "foo", eu: false });
  assert.deepEqual(p("https://foo.jobs.personio.de/"), { ats: "personio", slug: "foo" });
  assert.deepEqual(p("https://career.teamtailor.com/jobs"), { ats: "teamtailor", slug: "career.teamtailor.com" });
  assert.deepEqual(p("https://foo.bamboohr.com/careers/12"), { ats: "bamboohr", slug: "foo" });
  assert.deepEqual(p("https://continued.breezy.hr/p/abc"), { ats: "breezy", slug: "continued" });
  assert.deepEqual(p("https://heritage.applytojob.com/apply/x"), { ats: "jazzhr", slug: "heritage" });
  assert.deepEqual(p("https://jobs.jobvite.com/internetbrands/job/o1"), { ats: "jobvite", slug: "internetbrands" });
  assert.deepEqual(p("https://workwithus.pinpointhq.com/"), { ats: "pinpoint", slug: "workwithus" });
  assert.deepEqual(p("https://ats.rippling.com/rippling/jobs/1"), { ats: "rippling", slug: "rippling" });
  assert.deepEqual(p("https://eeho.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/1"), { ats: "oracle", slug: "eeho.fa.us2.oraclecloud.com|CX_1" });
  assert.deepEqual(p("https://www.comeet.com/jobs/gett/A0.002/x/46.A6A"), { ats: "comeet", slug: "gett/A0.002" });
  assert.equal(p("https://careers-acme.icims.com/jobs"), null); // dropped: robots.txt disallows
});

// ── fetchers ────────────────────────────────────────────────────────────────
test("workday: list + prefiltered detail", async () => {
  serve([
    [/\/wday\/cxs\/salesforce\/External_Career_Site\/jobs$/, fx("workday/list.json")],
    [/\/wday\/cxs\/salesforce\/External_Career_Site\/job\//, fx("workday/detail.json")],
  ]);
  const c = company("workday", "salesforce.wd12/External_Career_Site", "Salesforce");
  const res = await FETCHERS.workday(c, titled(/UX Architect/));
  sane(res.jobs, "workday");
  assert.equal(res.jobs.length, 5);
  assert.equal(calls.filter((u) => /\/jobs$/.test(u)).length, 1, "one list page (5 < 20)");
  const ux = res.jobs.find((j) => /UX Architect/.test(j.title))!;
  assert.equal(ux.id, "JR367123");
  assert.match(ux.url, /^https:\/\/salesforce\.wd12\.myworkdayjobs\.com\/External_Career_Site\/job\//);
  assert.ok(ux.text.length > 100, "detail description merged");
  assert.deepEqual(ux.countryHints, ["IN"]);
  assert.equal(ux.mode, "hybrid"); // remoteType "Office - Flexible"
  assert.equal(ux.dates[0], "2026-12-05");
  const multi = res.jobs.find((j) => /Technical Consulting  ?\(/.test(j.title) || /Manager\/Senior Manager/.test(j.title))!;
  assert.deepEqual(multi.locations, ["India - Hyderabad"], '"3 Locations" falls back to the path');
  assert.equal(multi.text, "", "not prefiltered: no detail call");
  assert.equal(calls.length, 2);
});

test("workday: a bot challenge fails fast", async () => {
  serve([[/myworkdayjobs/, "<html><title>Security Check</title><script>cf_chl_opt</script></html>", 429]]);
  await assert.rejects(FETCHERS.workday(company("workday", "acme.wd99/Ext"), none), /bot challenge/);
  assert.equal(calls.length, 1, "no retries on a challenge page");
});

test("personio: XML feed", async () => {
  serve([[/personio\.jobs\.personio\.de\/xml$/, fx("personio/feed.xml")]]);
  const res = await FETCHERS.personio(company("personio", "personio", "Personio"), none);
  sane(res.jobs, "personio");
  assert.equal(res.jobs.length, 3);
  const dev = res.jobs.find((j) => j.id === "2908467")!;
  assert.deepEqual(dev.locations, ["Munich", "Berlin"]);
  assert.equal(dev.department, "Product and Tech");
  assert.equal(dev.url, "https://personio.jobs.personio.de/job/2908467");
  assert.deepEqual(dev.salary, { min: 110000, max: undefined, cur: "EUR", per: "year" });
  assert.match(dev.text, /Role Responsibilities/);
  assert.equal(dev.dates[0], "2026-11-26T13:59:59+00:00");
});

test("personio: .com host when eu=false", async () => {
  serve([[/acme2\.jobs\.personio\.com\/xml$/, fx("personio/feed.xml")]]);
  const res = await FETCHERS.personio(company("personio", "acme2", "A", { eu: false }), none);
  assert.equal(res.jobs.length, 3);
});

test("teamtailor: RSS feed, robots respected", async () => {
  serve([
    [/\/robots\.txt$/, "User-Agent: *\nDisallow: /app/\n"],
    [/career\.teamtailor\.com\/jobs\.rss$/, fx("teamtailor/jobs.rss")],
  ]);
  const res = await FETCHERS.teamtailor(company("teamtailor", "career.teamtailor.com"), none);
  sane(res.jobs, "teamtailor");
  assert.equal(res.company, "Teamtailor");
  const sdr = res.jobs[0];
  assert.equal(sdr.id, "8845258");
  assert.deepEqual(sdr.locations, ["Chicago, United States"]);
  assert.deepEqual(sdr.countryHints, ["United States"]);
  assert.equal(sdr.mode, "hybrid");
  assert.equal(sdr.department, "Sales / Sales Development Representative");
  assert.ok(!/[<>]/.test(sdr.text) && sdr.text.length > 100, "escaped HTML decoded to text");

  serve([[/\/robots\.txt$/, "User-Agent: *\nDisallow: /\n"]]);
  await assert.rejects(FETCHERS.teamtailor(company("teamtailor", "optout.teamtailor.com"), none), /robots/);
  assert.ok(!calls.some((u) => u.endsWith("jobs.rss")), "feed not requested when disallowed");
});

test("jazzhr: XML export, date from id", async () => {
  serve([[/app\.jazz\.co\/feeds\/export\/jobs\/firstadvantage$/, fx("jazzhr/feed.xml")]]);
  const res = await FETCHERS.jazzhr(company("jazzhr", "firstadvantage"), none);
  sane(res.jobs, "jazzhr");
  assert.equal(res.company, "First Advantage");
  const j = res.jobs[0];
  assert.equal(j.title, "Software Engineer- Remote");
  assert.deepEqual(j.countryHints, ["India"]);
  assert.equal(j.mode, "remote");
  assert.equal(j.dates[0], "2026-01-06T12:24:30Z");
  assert.ok(j.text.length > 100);
});

test("breezy: JSON list + JSON-LD detail", async () => {
  serve([
    [/continued\.breezy\.hr\/json$/, fx("breezy/list.json")],
    [/continued\.breezy\.hr\/p\//, fx("breezy/posting.html")],
  ]);
  const res = await FETCHERS.breezy(company("breezy", "continued"), () => true);
  sane(res.jobs, "breezy");
  const j = res.jobs[0];
  assert.equal(res.company, "Continued");
  assert.deepEqual(j.countryHints, ["US"]);
  assert.equal(j.mode, "remote");
  assert.equal(j.department, "Technology");
  assert.match(j.text, /ABOUT CONTINUED/);
});

test("jobvite: HTML list with departments + JSON-LD detail", async () => {
  serve([
    [/jobs\.jobvite\.com\/internetbrands\/jobs$/, fx("jobvite/list.html")],
    [/jobs\.jobvite\.com\/internetbrands\/job\//, fx("jobvite/posting.html")],
  ]);
  const res = await FETCHERS.jobvite(company("jobvite", "internetbrands"), titled(/^Account Manager$/));
  sane(res.jobs, "jobvite");
  assert.ok(res.jobs.length >= 3);
  const am = res.jobs.find((j) => j.title === "Account Manager")!;
  assert.equal(am.department, "Account Management");
  assert.equal(am.url, `https://jobs.jobvite.com/internetbrands/job/${am.id}`);
  assert.equal(am.dates[0], "2026-09-10");
  assert.deepEqual(am.countryHints, ["United States"]);
  assert.ok(am.text.length > 50);
  const fin = res.jobs.find((j) => j.department === "Accounting and Finance");
  assert.ok(fin, "second category heading picked up");
});

test("pinpoint: postings.json", async () => {
  serve([[/workwithus\.pinpointhq\.com\/postings\.json$/, fx("pinpoint/postings.json")]]);
  const res = await FETCHERS.pinpoint(company("pinpoint", "workwithus", "Pinpoint"), none);
  sane(res.jobs, "pinpoint");
  const pm = res.jobs.find((j) => /Product Marketing/.test(j.title))!;
  assert.equal(pm.mode, "remote");
  assert.equal(pm.department, "Marketing");
  assert.deepEqual(pm.locations, ["London, United Kingdom"]);
  assert.match(pm.text, /What you'll do/);
});

test("rippling: v2 list grouped by job + v1 detail", async () => {
  serve([
    [/ats\.rippling\.com\/api\/v2\/board\/rippling\/jobs\?page=0/, fx("rippling/list.json")],
    [/api\.rippling\.com\/platform\/api\/ats\/v1\/board\/rippling\/jobs\//, fx("rippling/detail.json")],
  ]);
  const res = await FETCHERS.rippling(company("rippling", "rippling", "Rippling"), () => true);
  sane(res.jobs, "rippling");
  const list = JSON.parse(fx("rippling/list.json")) as { items: { id: string }[] };
  assert.equal(res.jobs.length, new Set(list.items.map((i) => i.id)).size, "one RawJob per job id");
  const j = res.jobs[0];
  assert.ok(j.locations.length >= 1 && j.countryHints.includes("US"));
  assert.match(j.text, /About Rippling/);
  assert.equal(j.dates[0], "2026-08-12T12:08:39.818000-07:00");
});

test("oracle: requisitions list + prefiltered detail", async () => {
  serve([
    [/recruitingCEJobRequisitions\?/, fx("oracle/list.json")],
    [/recruitingCEJobRequisitionDetails\?/, fx("oracle/detail.json")],
  ]);
  const c = company("oracle", "eeho.fa.us2.oraclecloud.com|CX_1", "Oracle");
  const res = await FETCHERS.oracle(c, (_t, _h, d) => d[0] === "2026-12-05");
  sane(res.jobs, "oracle");
  assert.equal(res.jobs.length, 4);
  assert.equal(calls.filter((u) => /JobRequisitions\?/.test(u)).length, 1, "4 < limit: one list page");
  const multi = res.jobs.find((j) => j.locations.length > 1)!;
  assert.ok(multi.countryHints.includes("US"));
  const first = res.jobs.find((j) => j.id === "350870")!;
  assert.equal(first.url, "https://eeho.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/350870");
  assert.match(first.department, /Product and Research/);
  assert.ok(first.text.length > 200);
});

test("comeet: positions embedded in the board page", async () => {
  serve([[/www\.comeet\.com\/jobs\/gett\/A0\.002$/, fx("comeet/board.html")]]);
  const res = await FETCHERS.comeet(company("comeet", "gett/A0.002"), none);
  sane(res.jobs, "comeet");
  assert.equal(res.company, "Gett");
  const j = res.jobs[0];
  assert.equal(j.id, "46.A6A");
  assert.deepEqual(j.countryHints, ["IL"]);
  assert.equal(j.mode, "hybrid");
  assert.match(j.text, /Description/);
  assert.match(j.url, /^https:\/\/www\.comeet\.com\/jobs\/gett\/A0\.002\//);
});

test("bamboohr: empty board and unknown company", async () => {
  serve([[/aha\.bamboohr\.com\/careers\/list$/, fx("bamboohr/list-empty.json")]]);
  const res = await FETCHERS.bamboohr(company("bamboohr", "aha"), none);
  assert.deepEqual(res, { total: 0, jobs: [] });
  serve([[/nope\.bamboohr\.com\/careers\/list$/, "<!DOCTYPE html><html>BambooHR</html>"]]);
  await assert.rejects(FETCHERS.bamboohr(company("bamboohr", "nope"), none), (e: { status?: number }) => e.status === 404);
});

test("bamboohr: list + prefiltered detail", async () => {
  serve([
    [/canopy\.bamboohr\.com\/careers\/list$/, fx("bamboohr/list.json")],
    [/canopy\.bamboohr\.com\/careers\/52\/detail$/, fx("bamboohr/detail-52.json")],
  ]);
  const res = await FETCHERS.bamboohr(company("bamboohr", "canopy", "Canopy"), titled(/Claims/));
  sane(res.jobs, "bamboohr");
  assert.equal(res.jobs.length, 3);
  const am = res.jobs.find((j) => j.id === "42")!;
  assert.deepEqual(am.locations, ["Kingston"]);
  assert.equal(am.mode, "hybrid"); // locationType "2"
  assert.equal(am.text, "", "not prefiltered");
  const mgr = res.jobs.find((j) => j.id === "52")!;
  assert.deepEqual(mgr.locations, ["Kingston, Jamaica"]);
  assert.deepEqual(mgr.countryHints, ["Jamaica"]);
  assert.equal(mgr.dates[0], "2026-02-22");
  assert.equal(mgr.mode, "onsite"); // locationType "0"
  assert.equal(mgr.hints.senior, true); // minimumExperience "Senior Manager/Supervisor"
  assert.match(mgr.text, /SUMMARY OF DUTIES/);
  assert.equal(calls.length, 2);
});
