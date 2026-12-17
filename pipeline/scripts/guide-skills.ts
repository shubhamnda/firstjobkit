/**
 * Skill shares for /guides/skills-in-demand-india/ (src/lib/guide-data/skills-in-india.json).
 *
 *   pnpm tsx pipeline/scripts/guide-skills.ts [data dir, default public/data]
 *
 * The published index keeps at most eight skills per job and, for some career systems, sees only
 * the title. So this re-reads the FULL text of every India job on Greenhouse, Lever and Ashby (the
 * systems that publish it), counts each skill once per post with no cap, and compares it with jobs outside
 * India at the same employers.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isEarly } from "../../src/lib/jobs/index-format";
import type { CompactJob, JobsMeta } from "../../src/lib/jobs/schema";
import { FETCHERS } from "../ats";
import { pool } from "../lib/http";
import { jobId } from "../lib/normalize";
import { extractSkills } from "../lib/skills";
import type { SeedCompany } from "../lib/types";
import { RESELLERS, inIndia } from "./guide-lib";

const dir = process.argv[2] ?? "public/data";
const OUT = "src/lib/guide-data/skills-in-india.json";
const SOURCES = ["greenhouse", "lever", "ashby"] as const;
const meta = JSON.parse(readFileSync(path.join(dir, "meta.json"), "utf8")) as JobsMeta;
const recs = path.join(dir, meta.index!, "r");
const jobs = new Map<string, CompactJob>();
for (const f of readdirSync(recs)) for (const j of JSON.parse(readFileSync(path.join(recs, f), "utf8")) as CompactJob[]) if ((SOURCES as readonly string[]).includes(j.s)) jobs.set(j.i, j);

const wanted = [...jobs.values()].filter((j) => inIndia(j) && !RESELLERS.has(j.c));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const names = new Set(wanted.map((j) => `${j.s}:${norm(j.c)}`));
const slugs = new Set(wanted.flatMap((j) => {
  const m = j.u.match(/(?:greenhouse\.io|lever\.co|ashbyhq\.com)\/([^/?]+)/i);
  return m ? [`${j.s}:${decodeURIComponent(m[1]).toLowerCase()}`] : [];
}));
const boards: SeedCompany[] = SOURCES.flatMap((ats) =>
  (JSON.parse(readFileSync(`pipeline/companies/${ats}.json`, "utf8")) as Omit<SeedCompany, "ats">[])
    .filter((c) => names.has(`${ats}:${norm(c.name)}`) || names.has(`${ats}:${norm(c.slug)}`) || slugs.has(`${ats}:${c.slug.toLowerCase()}`))
    .map((c) => ({ ...c, ats })),
);
console.log(`${wanted.length} India jobs, ${boards.length} boards to read`);

/**
 * Company boilerplate that names a skill without asking for it: "available across AWS, Google Cloud and
 * Azure" in a product blurb, GitHub Copilot offered as a perk, "agile working" as a culture word.
 */
const boilerplate = (text: string) =>
  text
    .replace(/[^.]*\b(available|runs|deployed|offered|hosted)\b[^.]*\b(aws|amazon web services)\b[^.]*\b(azure|google cloud|gcp)\b[^.]*\./gi, " ")
    .replace(/\bgithub copilot\b/gi, "Copilot")
    .replace(/\bagile(?=,? (working|work|ways|environment|culture|organi[sz]ation|entrepreneurial|and (fast|dynamic|collaborative)))/gi, "");

interface Row { job: CompactJob; india: boolean; skills: string[] }
const rows: Row[] = [];
let failed = 0;
async function main() {
  await pool(boards, 10, async (c) => {
    try {
      const res = await FETCHERS[c.ats](c, () => true);
      for (const r of res.jobs) {
        const job = jobs.get(jobId(r.source, r.companySlug, r.id));
        if (!job || RESELLERS.has(job.c) || r.text.length < 400) continue;
        rows.push({ job, india: inIndia(job), skills: extractSkills(r.title, boilerplate(r.text), 999) });
      }
    } catch {
      failed++;
    }
  });

  const here = rows.filter((r) => r.india);
  const homes = new Set(here.map((r) => r.job.c));
  const away = rows.filter((r) => !r.india && homes.has(r.job.c));
  const tally = (xs: Row[]) => {
    const m = new Map<string, { jobs: number; who: Map<string, number> }>();
    for (const x of xs) for (const s of x.skills) {
      const e = m.get(s) ?? { jobs: 0, who: new Map() };
      e.jobs++;
      e.who.set(x.job.c, (e.who.get(x.job.c) ?? 0) + 1);
      m.set(s, e);
    }
    return m;
  };
  const awayTally = tally(away);
  const top = (xs: Row[], n: number) =>
    [...tally(xs)].map(([name, e]) => ({ name, jobs: e.jobs, pct: (e.jobs / xs.length) * 100, employers: e.who.size, biggest: Math.max(...e.who.values()) }))
      .sort((a, b) => b.jobs - a.jobs || a.name.localeCompare(b.name)).slice(0, n);
  const group = (xs: Row[], n: number) => ({ posts: xs.length, employers: new Set(xs.map((r) => r.job.c)).size, top: top(xs, n) });
  const TECH = ["software", "data", "ai_ml"];
  const day = new Date().toISOString().slice(0, 10);
  const out = {
    read: day,
    crawl: meta.updatedAt.slice(0, 10),
    ...group(here, 25),
    noSkill: here.filter((r) => !r.skills.length).length,
    listed: wanted.length,
    outside: { posts: away.length },
    top: top(here, 25).map((s) => ({ ...s, outsidePct: ((awayTally.get(s.name)?.jobs ?? 0) / away.length) * 100 })),
    tech: group(here.filter((r) => TECH.includes(r.job.ca)), 12),
    nonTech: group(here.filter((r) => !TECH.includes(r.job.ca)), 12),
    early: group(here.filter((r) => isEarly(r.job.lv)), 8),
    fields: Object.fromEntries(["software", "data", "ai_ml", "finance", "marketing", "sales", "operations", "people", "product", "design", "support", "hardware"].map((f) => [f, group(here.filter((r) => r.job.ca === f), 6)])),
  };
  writeFileSync(OUT, `${JSON.stringify(out, null, 1)}\n`);
  console.log(`Wrote ${OUT}: ${here.length} of ${wanted.length} India posts still open with full text, ${away.length} outside India, ${failed} boards failed`);
}

void main();
