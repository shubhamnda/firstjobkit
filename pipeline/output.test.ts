/**
 * Site outputs: search-box suggestions, feed credits and redistribution rules, RSS, landing-page files.
 * Run: pnpm test:pipeline
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { IndexManifest, SiteFiles } from "../src/lib/jobs/index-format";
import type { CompactJob } from "../src/lib/jobs/schema";
import { FEED_SOURCES, mayRedistribute } from "../src/lib/jobs/sources";
import { FEEDS, NO_REDISTRIBUTION } from "./feeds";
import { writeOutput } from "./lib/output";
import { baseTitle, buildSuggestions } from "./lib/suggest";

const job = (i: number, over: Partial<CompactJob>): CompactJob => ({
  i: i.toString(16).padStart(10, "0"), t: "Software Engineer", c: "Acme", u: `https://example.com/${i}`, s: "greenhouse", l: "Berlin, Germany",
  co: ["DE"], r: ["europe"], w: "onsite", lv: "mid", ca: "software", d: "2026-12-05", v: "unknown", k: ["python"], ...over,
});

test("suggestions: titles, skills, companies and places with job counts", () => {
  assert.equal(baseTitle("Senior Software Engineer II - Payments (Remote)"), "Senior Software Engineer II");
  assert.equal(baseTitle("Data Analyst, Growth"), "Data Analyst");
  const jobs = [
    job(1, { t: "Data Analyst - Growth", c: "Globex", l: "London, UK", k: ["sql", "python"] }),
    job(2, { t: "Data Analyst (m/w/d)", c: "Globex", l: "London, UK · Berlin, Germany", k: ["sql"] }),
    job(3, { t: "data analyst", c: "Initech", l: "Remote", k: ["sql"] }),
    job(4, { t: "Product Designer", c: "Initech", k: ["figma"] }),
  ];
  const s = buildSuggestions(jobs);
  assert.equal(s.version, 1);
  assert.deepEqual(s.t[0], ["Data Analyst", 3]); // most used spelling wins, counts merge case-insensitively
  assert.deepEqual(s.s[0], ["Sql", 3]);
  assert.deepEqual(s.c.find(([l]) => l === "Globex"), ["Globex", 2]);
  const places = Object.fromEntries(s.l);
  assert.equal(places["London"], 2);
  assert.equal(places["Berlin"], 2);
  assert.equal(places["Remote"], undefined);
  assert.ok(s.popular.includes("Data Analyst"));
  assert.ok(s.popular.length <= 10);
});

test("feed credits on the site match the pipeline's feeds", () => {
  for (const f of FEEDS) {
    const site = FEED_SOURCES[f.id];
    assert.ok(site, `${f.id} missing from src/lib/jobs/sources.ts`);
    assert.equal(site.name, f.name);
    assert.equal(site.homepage, f.homepage);
    assert.equal(site.attribution, f.attribution);
    assert.equal(site.redistribute, !NO_REDISTRIBUTION.has(f.id), f.id);
  }
  assert.equal(Object.keys(FEED_SOURCES).length, FEEDS.length);
  assert.equal(mayRedistribute("greenhouse"), true);
});

test("output: RSS leaves out feeds that forbid redistribution; site files and meta", () => {
  const dir = mkdtempSync(join(tmpdir(), "fjk-out-"));
  try {
    const jobs = [
      job(1, { lv: "internship", t: "Data Intern", s: "remotive", u: "https://remotive.com/job/1" }),
      job(2, { lv: "internship", t: "Design Intern", s: "remoteok", u: "https://remoteok.com/job/2", r: ["remote_global"], co: [], w: "remote" }),
      job(3, { lv: "senior", t: "Senior Engineer", c: "Globex" }),
      job(4, { lv: "entry", t: "Junior Analyst", c: "Initech", co: ["IN"], r: ["india"], d: "2026-12-04" }),
    ];
    const { meta, index } = writeOutput(dir, jobs, 3, "https://firstjobkit.site", { updatedAt: "2026-12-05T04:17:00.000Z" });
    const all = readFileSync(join(dir, "feeds", "all.xml"), "utf8");
    assert.ok(!all.includes("remotive.com/job/1"), "Remotive job must not be in RSS");
    assert.ok(all.includes("remoteok.com/job/2"));
    assert.equal(meta.total, 4);
    assert.equal(meta.index, `v2/${index.base}`);
    const m = JSON.parse(readFileSync(join(dir, "v2", "index.json"), "utf8")) as IndexManifest;
    assert.equal(m.counts.level.internship, 2);
    const site = JSON.parse(readFileSync(join(dir, "v2", m.base, "site", "site.json"), "utf8")) as SiteFiles;
    assert.equal(site.segments["internships"].total, 2);
    assert.equal(site.segments["early-career-jobs"].total, 3);
    assert.equal(site.segments["jobs-in-india"].companies, 1);
    assert.equal(site.segments["senior-jobs"].jobs[0].t, "Senior Engineer");
    assert.ok(site.showcase.length >= 3);
    assert.ok(m.suggest);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
