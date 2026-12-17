/**
 * Numbers for the data-led guides (src/lib/guide-data/jobs-in-india.json): who is hiring in India,
 * and how many remote jobs are open to people in India. Skills come from guide-skills.ts.
 *
 *   pnpm tsx pipeline/scripts/guide-stats.ts [data dir, default public/data]
 *
 * Run it on a FULL crawl, read the output before publishing, then update the guides' `updated` date
 * and any sentence that describes a ranking. The guides read every figure from the JSON file.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isEarly } from "../../src/lib/jobs/index-format";
import type { CompactJob, JobsMeta } from "../../src/lib/jobs/schema";
import { RESELLERS, inIndia } from "./guide-lib";

const dir = process.argv[2] ?? "public/data";
const OUT = "src/lib/guide-data/jobs-in-india.json";
const meta = JSON.parse(readFileSync(path.join(dir, "meta.json"), "utf8")) as JobsMeta;
const recs = path.join(dir, meta.index!, "r");
const jobs: CompactJob[] = readdirSync(recs).flatMap((f) => JSON.parse(readFileSync(path.join(recs, f), "utf8")) as CompactJob[]);
if (jobs.length !== meta.total) throw new Error(`Read ${jobs.length} jobs, meta.json says ${meta.total}`);

/** One employer, several names in the crawl: matched on the career site's host, then on the name. */
const BY_HOST: Record<string, string> = {
  "eibd.fa.em2.oraclecloud.com": "Adani Group", "iaamcp.fa.ocs.oraclecloud.com": "CSB Bank",
  "fa-elxu-saasfaprod1.fa.ocs.oraclecloud.com": "SVKM (NMIMS)", "ejgk.fa.em2.oraclecloud.com": "KPMG Global Services",
};
const BY_NAME: Record<string, string> = {
  AccorHotel: "Accor", Marriott: "Marriott International", "PHONEPE LIMITED": "PhonePe", "Paytm Payments Services": "Paytm", Jiostar: "JioStar",
  Syneoshealth: "Syneos Health", "Dr Reddy's Laboratories Limited": "Dr. Reddy's", "AlphaSense India": "AlphaSense", HEXAWARE: "Hexaware", "Bosch Group": "Bosch",
  "Amneal India": "Amneal", "Genpact Enterprise Risk Consulting LLP": "Genpact", AccorCorpo: "Accor", "Bosch-HomeComfort": "Bosch",
  // WPP's agencies post under their own brands
  WPP: "WPP", "VML/WPP Enterprise Solutions": "WPP", "WPP Media": "WPP", VML: "WPP", Burson: "WPP", Landor: "WPP", "Design Bridge and Partners": "WPP",
};
const employer = (j: CompactJob) => BY_HOST[new URL(j.u).host] ?? BY_NAME[j.c] ?? j.c;

const TECH = /\b(software|developer|development engineer|programmer|full.?stack|front.?end|back.?end|devops|sre|site reliability|cloud|data|machine learning|ml|ai|genai|python|java|\.net|sde|sdet|qa|test automation|automation engineer|android|ios|security engineer|cyber|platform engineer|systems engineer|solutions? architect|database|dba|salesforce|sap|servicenow|network engineer|it support|analytics)\b/i;
const isTech = (j: CompactJob) => ["software", "data", "ai_ml"].includes(j.ca) && TECH.test(j.t);

const CITIES: [string, RegExp][] = [
  ["Bengaluru", /bengaluru|bangalore/i],
  ["Mumbai region", /mumbai|bombay|\bthane\b/i],
  ["Delhi NCR", /delhi|gurugram|gurgaon|noida|ghaziabad|faridabad/i],
  ["Hyderabad", /hyderabad|secunderabad/i],
  ["Pune", /\bpune\b/i],
  ["Chennai", /chennai|madras/i],
  ["Ahmedabad", /ahmedabad/i],
  ["Kolkata", /kolkata|calcutta/i],
  ["Kochi", /kochi|cochin|ernakulam/i],
  ["Coimbatore", /coimbatore/i],
  ["Jaipur", /jaipur/i],
  ["Chandigarh and Mohali", /chandigarh|mohali|panchkula/i],
];

const count = <T,>(xs: T[], key: (x: T) => string | string[]) => {
  const m = new Map<string, number>();
  for (const x of xs) for (const k of [key(x)].flat()) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, jobs]) => ({ name, jobs }));
};

/** The same job posted on two of an employer's boards (AlphaSense and AlphaSense India) counts once. */
const seen = new Map<string, string>();
const once = (j: CompactJob) => {
  const key = `${employer(j)}|${j.t.trim().toLowerCase()}|${j.l}`, board = `${new URL(j.u).host}${new URL(j.u).pathname.split("/")[1]}`;
  const first = seen.get(key);
  if (first === undefined) seen.set(key, board);
  return first === undefined || first === board;
};
const india = jobs.filter(inIndia).filter(once);
const own = india.filter((j) => !RESELLERS.has(j.c));
const weekAgo = new Date(Date.parse(meta.updatedAt) - 14 * 86_400_000).toISOString().slice(0, 10);
const employers = count(own, employer);
const recent = new Map(count(own.filter((j) => j.d >= weekAgo), employer).map((x) => [x.name, x.jobs]));
const indiaSet = new Set(india);
const remote = jobs.filter((j) => j.w === "remote" && (!inIndia(j) || indiaSet.has(j)));
const remoteIndia = remote.filter(inIndia);
const noCountry = remote.filter((j) => !j.co.length);
/** Says worldwide. Not cruise ships, "Any location" inside one country, or a team called Global Business Applications. */
const worldwide = noCountry.filter((j) => /world ?wide|\bglobal(ly)?\b|\banywhere\b/i.test(j.l) && !/any (office )?location|global business|liechtenstein \(|cruise|river ships|scylla|u\.s\. preferred/i.test(j.l));

const out = {
  crawl: meta.updatedAt.slice(0, 10),
  world: { jobs: meta.total, companies: meta.companies },
  hiring: {
    jobs: india.length,
    employers: employers.length,
    ownJobs: own.length,
    resellerJobs: india.length - own.length,
    recentSince: weekAgo,
    top: employers.slice(0, 25).map((e) => {
      const js = own.filter((j) => employer(j) === e.name);
      return { ...e, recent: recent.get(e.name) ?? 0, titles: new Set(js.map((j) => j.t.trim().toLowerCase())).size, early: js.filter((j) => isEarly(j.lv)).length, fields: count(js, (j) => j.ca).slice(0, 3) };
    }),
    top10Jobs: employers.slice(0, 10).reduce((s, e) => s + e.jobs, 0),
    fiveOrFewer: employers.filter((e) => e.jobs <= 5).length,
    techJobs: own.filter(isTech).length,
    tech: count(own.filter(isTech), employer).slice(0, 15),
    earlyJobs: own.filter((j) => isEarly(j.lv)).length,
    early: count(own.filter((j) => isEarly(j.lv)), employer).slice(0, 12),
    cities: CITIES.map(([name, re]) => {
      const here = own.filter((j) => re.test(j.l));
      return { name, jobs: here.length, top: count(here, employer).slice(0, 4) };
    }).sort((a, b) => b.jobs - a.jobs),
  },
  remote: {
    world: remote.length,
    india: remoteIndia.length,
    indiaOnly: remoteIndia.filter((j) => j.co.length === 1).length,
    indiaResellers: remoteIndia.filter((j) => RESELLERS.has(j.c)).length,
    indiaEarly: remoteIndia.filter((j) => isEarly(j.lv)).length,
    indiaShareOfIndiaJobs: (remoteIndia.length / india.length) * 100,
    hybridIndia: india.filter((j) => j.w === "hybrid").length,
    countries: count(remote, (j) => j.co).slice(0, 12),
    elsewhere: remote.filter((j) => j.co.length && !inIndia(j)).length,
    noCountry: noCountry.length,
    plainRemote: noCountry.filter((j) => /^\s*(remote|fully remote|100% remote|remote job|remote position|remote \(wfh\)|work from home|home ?based|remote · (corporate|remote))\s*$/i.test(j.l)).length,
    indiaOwn: remoteIndia.filter((j) => !RESELLERS.has(j.c)).length,
    worldOwn: remote.filter((j) => !RESELLERS.has(j.c)).length,
    indiaGigs: remoteIndia.filter((j) => /freelance|contract|ai trainer|per task/i.test(j.t)).length,
    worldwide: { jobs: worldwide.length, employers: new Set(worldwide.map(employer)).size, top: count(worldwide, employer).slice(0, 3) },
    indiaFields: count(remoteIndia, (j) => j.ca),
    indiaEmployers: count(remoteIndia.filter((j) => !RESELLERS.has(j.c)), employer).slice(0, 20),
  },
};
writeFileSync(OUT, `${JSON.stringify(out, null, 1)}\n`);
console.log(`Wrote ${OUT} from the crawl of ${out.crawl}`);
