/**
 * FirstJobKit crawler.
 *
 *   pnpm crawl                     full run -> public/data
 *   pnpm crawl:sample              ~150 boards -> pipeline/.cache/sample-data
 *   pnpm crawl --part 3/8          crawl one eighth of the boards -> pipeline/.cache/parts/part-3.*
 *   pnpm merge                     combine every part -> public/data   (see merge.ts)
 *
 * Flags:
 *   --sample N         crawl N boards spread across all ATSs
 *   --ats a,b          only these ATSs
 *   --levels all|early keep every level (default) or only internship / apprenticeship / new grad / entry
 *   --part i/N         crawl only the boards whose key hashes to part i of N (1-based) and write a partial
 *                      result (NDJSON + report + health) instead of the site data; part 1 also runs the feeds
 *   --parts-dir DIR    where partial results go (default pipeline/.cache/parts)
 *   --no-feeds         skip the public job feeds (pipeline/feeds)
 *   --out DIR          output directory (default public/data, or pipeline/.cache/sample-data with --sample)
 *   --recheck-dead     also retry boards that returned 404 on previous runs
 *
 * Env: SITE_URL (used in RSS links), CRAWL_CONCURRENCY (default 16), CRAWL_DEADLINE_MIN (stop starting new
 * boards after this many minutes, so a part always finishes inside the CI time limit; default none).
 */
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { CompactJob, Region } from "../src/lib/jobs/schema";
import { BOARD_WORKERS, FETCHERS, workableDetailStats } from "./ats";
import { FEEDS } from "./feeds";
import { parseAtsUrl } from "./lib/ats-url";
import { finalizeJobs } from "./lib/finalize";
import { HttpError, pool, stats } from "./lib/http";
import { normalize, worthDetail, type LevelScope } from "./lib/normalize";
import { writeOutput } from "./lib/output";
import { boardKey, partOf, type CrawlReport, type Health } from "./lib/parts";
import type { Fetcher, SeedCompany } from "./lib/types";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const CACHE = join(HERE, ".cache");
const HEALTH_FILE = join(CACHE, "health.json");
/** job id -> date first seen, for sources without posting dates (persisted between runs like the health cache) */
const SEEN_FILE = join(CACHE, "first-seen.json");
const DEAD_SKIP_AFTER = 2; // consecutive 404s before a board is skipped
const DEAD_RECHECK_DAYS = 14;
/** Board workers for an ATS missing from BOARD_WORKERS (each ATS runs its own pool so a slow host can't starve the others). */
const DEFAULT_WORKERS = 4;
const workers = BOARD_WORKERS as Record<string, number | undefined>;

// ── args ────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const arg = (name: string): string | undefined => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const fetchers = FETCHERS as Record<string, Fetcher | undefined>;
const sampleN = arg("sample") ? Number(arg("sample")) : 0;
const atsFilter = arg("ats") ? new Set(arg("ats")!.split(",")) : null;
const scope: LevelScope = arg("levels") === "early" ? "early" : "all";
const partArg = arg("part");
const part = partArg ? partArg.split("/").map(Number) : null;
if (part && !(part.length === 2 && part[1] >= 1 && part[0] >= 1 && part[0] <= part[1])) {
  console.error(`--part must look like 3/8 (got ${partArg})`);
  process.exit(2);
}
const partsDir = resolve(ROOT, arg("parts-dir") ?? "pipeline/.cache/parts");
const runFeeds = !argv.includes("--no-feeds") && (!part || part[0] === 1);
const outDir = resolve(ROOT, arg("out") ?? (sampleN ? "pipeline/.cache/sample-data" : "public/data"));
const recheckDead = argv.includes("--recheck-dead");
const siteUrl = process.env.SITE_URL || "https://firstjobkit.site";
const deadline = process.env.CRAWL_DEADLINE_MIN ? Date.now() + Number(process.env.CRAWL_DEADLINE_MIN) * 60_000 : Infinity;
const now = new Date();

// ── seed ────────────────────────────────────────────────────────────────────
/** Every board in pipeline/companies: custom.json first (it overrides names), then one file per ATS. Unknown ATSs are skipped. */
function loadSeed(): { boards: SeedCompany[]; unknown: Record<string, number> } {
  const out: SeedCompany[] = [];
  const seen = new Set<string>();
  const unknown: Record<string, number> = {};
  const push = (c: SeedCompany) => {
    if (!fetchers[c.ats]) {
      unknown[c.ats] = (unknown[c.ats] ?? 0) + 1;
      return;
    }
    const k = boardKey(c).toLowerCase();
    if (seen.has(k) || (atsFilter && !atsFilter.has(c.ats))) return;
    seen.add(k);
    out.push(c);
  };
  const dir = join(HERE, "companies");
  const read = (file: string): unknown[] => {
    try {
      const v = JSON.parse(readFileSync(join(dir, file), "utf8"));
      return Array.isArray(v) ? v : [];
    } catch (e) {
      console.warn(`seed: skipping ${file} (${(e as Error).message})`);
      return [];
    }
  };
  if (existsSync(join(dir, "custom.json"))) {
    for (const e of read("custom.json") as { url?: string; ats?: string; slug?: string; name?: string; eu?: boolean }[]) {
      const b = e.url ? parseAtsUrl(e.url) : e.ats && e.slug ? { ats: e.ats, slug: e.slug, eu: e.eu } : null;
      // keep an explicit eu: false (Personio .com boards), drop it when unset
      if (b) push({ ats: b.ats as SeedCompany["ats"], slug: b.slug, name: e.name || b.slug, ...(typeof b.eu === "boolean" ? { eu: b.eu } : {}) });
    }
  }
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "custom.json" && !f.startsWith("_")).sort() : [];
  for (const f of files) {
    const ats = f.slice(0, -5);
    for (const e of read(f) as { name?: string; slug?: string; eu?: boolean }[]) {
      if (!e || typeof e.slug !== "string" || !e.slug) continue;
      push({ ats: ats as SeedCompany["ats"], slug: e.slug, name: e.name || e.slug, ...(typeof e.eu === "boolean" ? { eu: e.eu } : {}) });
    }
  }
  return { boards: out, unknown };
}

function sample(list: SeedCompany[], n: number): SeedCompany[] {
  const by = new Map<string, SeedCompany[]>();
  for (const c of list) {
    if (!by.has(c.ats)) by.set(c.ats, []);
    by.get(c.ats)!.push(c);
  }
  const per = Math.ceil(n / Math.max(1, by.size));
  const out: SeedCompany[] = [];
  for (const q of by.values()) {
    const step = Math.max(1, Math.floor(q.length / per));
    let taken = 0;
    for (let i = 0; i < q.length && out.length < n && taken < per; i += step, taken++) out.push(q[i]);
  }
  return out;
}

// ── health cache ────────────────────────────────────────────────────────────
const health: Record<string, Health> = existsSync(HEALTH_FILE) ? JSON.parse(readFileSync(HEALTH_FILE, "utf8")) : {};
const touched: Record<string, Health> = {};
const firstSeen: Record<string, string> = existsSync(SEEN_FILE) ? JSON.parse(readFileSync(SEEN_FILE, "utf8")) : {};
const seenNow: Record<string, string> = {};
/** An undated posting keeps the date it was first seen, instead of looking new on every run. */
function dateUndated(j: CompactJob): void {
  const d = firstSeen[j.i] ?? j.d;
  j.d = d;
  seenNow[j.i] = d;
}
const setHealth = (k: string, h: Health) => {
  health[k] = h;
  touched[k] = h;
};
function skipDead(c: SeedCompany): boolean {
  if (recheckDead) return false;
  const h = health[boardKey(c)];
  if (!h || h.dead < DEAD_SKIP_AFTER) return false;
  const age = (now.getTime() - new Date(h.lastChecked).getTime()) / 86_400_000;
  return age < DEAD_RECHECK_DAYS;
}

// ── run ─────────────────────────────────────────────────────────────────────
async function main() {
  const t0 = Date.now();
  const { boards: all, unknown } = loadSeed();
  if (Object.keys(unknown).length) console.warn("seed: no fetcher for", unknown);
  let seed = part ? all.filter((c) => partOf(boardKey(c), part[1]) === part[0] - 1) : all;
  if (sampleN) seed = sample(seed, sampleN);
  const skipped = seed.filter(skipDead);
  const boards = seed.filter((c) => !skipDead(c));
  console.log(
    `seed: ${all.length} boards${part ? `; part ${part[0]}/${part[1]}: ${seed.length + 0}` : ""}; crawling ${boards.length} (${skipped.length} skipped as dead); levels: ${scope}; feeds: ${runFeeds ? FEEDS.length : "off"}`,
  );

  const per: CrawlReport["perAts"] = {};
  const drops: Record<string, number> = {};
  const failures: { board: string; error: string }[] = [];
  const deadBoards: string[] = [];
  const kept: CompactJob[] = [];
  let done = 0;
  let notStarted = 0;
  const drop = (why: string, n = 1) => (drops[why] = (drops[why] ?? 0) + n);
  const keep = (j: CompactJob) => kept.push(j);

  const prefilter = (title: string, hints: Parameters<typeof worthDetail>[1], dates: Parameters<typeof worthDetail>[2]) => worthDetail(title, hints, dates, now);

  const crawlBoard = async (c: SeedCompany) => {
    if (Date.now() > deadline) {
      notStarted++;
      return;
    }
    const st = (per[c.ats] ??= { tried: 0, ok: 0, dead: 0, failed: 0, raw: 0, kept: 0 });
    st.tried++;
    const key = boardKey(c);
    try {
      const res = await fetchers[c.ats]!(c, prefilter);
      st.ok++;
      st.raw += res.total;
      setHealth(key, { dead: 0, lastStatus: "ok", lastChecked: now.toISOString() });
      for (const r of res.jobs) {
        if (res.company && (r.company === c.name || !r.company)) r.company = res.company;
        const n = normalize(r, now, scope);
        if ("job" in n) {
          if (n.undated) dateUndated(n.job);
          keep(n.job);
          st.kept++;
        } else drop(n.drop);
      }
      // postings a fetcher left out (e.g. no detail fetched) are counted, not silently lost
      const missing = res.total - res.jobs.length;
      if (missing > 0) drop("not-returned-by-fetcher", missing);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 0;
      const msg = e instanceof Error ? e.message : String(e);
      if (status === 404 || status === 410) {
        st.dead++;
        deadBoards.push(key);
        setHealth(key, { dead: (health[key]?.dead ?? 0) + 1, lastStatus: String(status), lastChecked: now.toISOString() });
      } else {
        st.failed++;
        failures.push({ board: key, error: msg });
        setHealth(key, { dead: health[key]?.dead ?? 0, lastStatus: msg, lastChecked: now.toISOString() });
      }
    }
    done++;
    if (done % 500 === 0 || done === boards.length)
      console.log(
        `  ${done}/${boards.length} boards · ${kept.length} kept · ${stats.requests} req · ${stats.rateLimited} 429s · ${stats.timeouts} timeouts · ${Math.round((Date.now() - t0) / 1000)}s`,
      );
  };
  const atsInSeed = [...new Set(boards.map((b) => b.ats))];
  await Promise.all(
    atsInSeed.map(async (a) => {
      const list = boards.filter((b) => b.ats === a);
      await pool(list, workers[a] ?? DEFAULT_WORKERS, crawlBoard);
      console.log(`  [${a}] done: ${list.length} boards in ${Math.round((Date.now() - t0) / 1000)}s`);
    }),
  );

  // public job feeds, classified like any posting
  const feedStats: CrawlReport["feeds"] = {};
  if (runFeeds) {
    for (const f of FEEDS) {
      const fs = (feedStats[f.id] = { raw: 0, kept: 0, error: "" });
      try {
        const raw = await f.fetch();
        fs.raw = raw.length;
        for (const r of raw) {
          const n = normalize(r, now, scope);
          if ("job" in n) {
            if (n.undated) dateUndated(n.job);
            keep(n.job);
            fs.kept++;
          } else drop(n.drop);
        }
      } catch (e) {
        fs.error = e instanceof Error ? e.message : String(e);
      }
      console.log(`  [feed ${f.id}] ${fs.raw} postings, ${fs.kept} kept${fs.error ? ` (error: ${fs.error})` : ""}`);
    }
  }

  const report: CrawlReport = {
    finishedAt: new Date().toISOString(),
    seconds: Math.round((Date.now() - t0) / 1000),
    seedBoards: all.length,
    crawled: boards.length,
    notStarted,
    skippedDead: skipped.length,
    perAts: per,
    feeds: feedStats,
    rawPostings: Object.values(per).reduce((a, b) => a + b.raw, 0) + Object.values(feedStats).reduce((a, b) => a + b.raw, 0),
    kept: kept.length,
    drops,
    http: { ...stats },
    workableDetail: workableDetailStats(),
    deadBoards,
    failures,
  };

  if (part) {
    // partial result: merge.ts combines every part, dedupes and indexes
    mkdirSync(partsDir, { recursive: true });
    const name = `part-${part[0]}`;
    await new Promise<void>((res, rej) => {
      const out = createWriteStream(join(partsDir, `${name}.ndjson`));
      out.on("error", rej);
      for (const j of kept) out.write(JSON.stringify(j) + "\n");
      out.end(res);
    });
    writeFileSync(join(partsDir, `${name}.report.json`), JSON.stringify(report));
    if (!sampleN) {
      writeFileSync(join(partsDir, `${name}.health.json`), JSON.stringify(touched));
      writeFileSync(join(partsDir, `${name}.seen.json`), JSON.stringify(seenNow));
    }
    console.log(`\npart ${part[0]}/${part[1]}: ${kept.length} jobs from ${boards.length} boards in ${report.seconds}s -> ${join(partsDir, name)}.ndjson`);
    console.log("drops:", drops);
    return;
  }

  const fin = finalizeJobs(kept, new Set(FEEDS.map((f) => f.id)));
  if (fin.capped) drops["same-title-cap"] = fin.capped;
  if (fin.duplicates) drops["duplicate"] = fin.duplicates;
  if (!fin.jobs.length && !sampleN) {
    console.error("No jobs kept — refusing to overwrite existing data.");
    process.exit(1);
  }
  const { meta, index } = writeOutput(outDir, fin.jobs, fin.companies, siteUrl);

  mkdirSync(CACHE, { recursive: true });
  if (!sampleN) {
    writeFileSync(HEALTH_FILE, JSON.stringify(health));
    // only jobs still listed: a posting that comes back later counts as new
    const listed = new Set(fin.jobs.map((j) => j.i));
    writeFileSync(SEEN_FILE, JSON.stringify(Object.fromEntries(Object.entries(seenNow).filter(([i]) => listed.has(i)))));
  }
  const reportFile = join(CACHE, sampleN ? "last-sample-run.json" : "last-run.json");
  writeFileSync(reportFile, JSON.stringify({ ...report, keptAfterDedupe: fin.jobs.length }, null, 2));

  // ── summary ──
  const pad = (s: string | number, n: number) => String(s).padStart(n);
  console.log("\n=== FirstJobKit crawl summary ===");
  console.log(`time ${report.seconds}s · ${stats.requests} requests (${stats.retries} retries) · ${(stats.bytes / 1e6).toFixed(0)} MB`);
  console.log("ats              tried     ok   dead failed      raw   kept");
  for (const [a, s] of Object.entries(per)) {
    console.log(`${a.padEnd(15)} ${pad(s.tried, 6)} ${pad(s.ok, 6)} ${pad(s.dead, 6)} ${pad(s.failed, 6)} ${pad(s.raw, 8)} ${pad(s.kept, 6)}`);
  }
  console.log(`raw postings ${report.rawPostings} -> kept ${kept.length} -> after dedupe ${fin.jobs.length} (companies with jobs: ${fin.companies})`);
  console.log("drops:", drops);
  console.log("level:", meta.counts.level);
  const regions = Object.entries(meta.counts.region).sort((a, b) => b[1]! - a[1]!) as [Region, number][];
  console.log("region:", Object.fromEntries(regions));
  console.log("source:", meta.counts.source, "visa yes:", meta.counts.visa);
  console.log(`index: ${index.files.total} files, ${(index.files.bytes / 1e6).toFixed(1)} MB -> ${join(outDir, "v2")} · feeds: ${meta.feeds.length}`);
  console.log(`report: ${reportFile}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
