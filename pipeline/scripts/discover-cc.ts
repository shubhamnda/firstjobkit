/**
 * Discover ATS job boards from the Common Crawl URL index (CDX API,
 * https://index.commoncrawl.org/). Public web data, used under Common Crawl's
 * Terms of Use. Only index rows are read (fl=url,status,timestamp); no page content is
 * downloaded. A capture with HTTP status 200 is evidence the board was live at crawl time.
 *
 *   pnpm tsx pipeline/scripts/discover-cc.ts [--ats workday,greenhouse] [--crawls 3] [--via cluster|api] [--pause ms]
 *
 * --via cluster (default): download each crawl's cluster.idx once (~100 MB) and
 * range-read only the index blocks covering the ATS hosts from data.commoncrawl.org.
 * --via api: page through the CDX server (index.commoncrawl.org) instead.
 *
 * Requests are strictly sequential with a pause between them and long back-off on
 * 5xx / 429 / timeouts (the index server is shared). Every fetched page is cached
 * under pipeline/.cache/discovery/cc-raw/, so the script can be stopped and resumed.
 * Output: pipeline/.cache/discovery/cc/<ats>.json  ({ key: { slug, eu?, hits, ok, last } }),
 * where ok = captures with status 200 and last = newest capture timestamp (YYYYMMDDhhmmss).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { DEFAULT_ATS, EXCLUDED_ATS, DISCOVERY_DIR, boardKey, extractBoard, log, readJson, sleep, writeJson, type DAts } from "./discovery-lib";

const UA = "FirstJobKitBot/1.0 (+https://firstjobkit.site; board discovery)";
const INDEX = "https://index.commoncrawl.org";

/** [url, matchType] per ATS. `domain` = host and all subdomains; `prefix` = URL prefix. */
const QUERIES: Record<DAts, [string, "domain" | "prefix"][]> = {
  workday: [
    ["myworkdayjobs.com", "domain"],
    ["myworkdaysite.com", "domain"],
  ],
  greenhouse: [
    ["boards.greenhouse.io/", "prefix"],
    ["job-boards.greenhouse.io/", "prefix"],
    ["job-boards.eu.greenhouse.io/", "prefix"],
    ["boards.eu.greenhouse.io/", "prefix"],
    ["boards-api.greenhouse.io/v1/boards/", "prefix"],
  ],
  lever: [
    ["jobs.lever.co/", "prefix"],
    ["jobs.eu.lever.co/", "prefix"],
    ["api.lever.co/v0/postings/", "prefix"],
  ],
  ashby: [
    ["jobs.ashbyhq.com/", "prefix"],
    ["api.ashbyhq.com/posting-api/job-board/", "prefix"],
  ],
  smartrecruiters: [
    ["jobs.smartrecruiters.com/", "prefix"],
    ["careers.smartrecruiters.com/", "prefix"],
  ],
  workable: [["apply.workable.com/", "prefix"]],
  recruitee: [["recruitee.com", "domain"]],
  icims: [["icims.com", "domain"]],
  personio: [
    ["jobs.personio.de", "domain"],
    ["jobs.personio.com", "domain"],
  ],
  teamtailor: [["teamtailor.com", "domain"]],
  bamboohr: [["bamboohr.com", "domain"]],
  breezy: [["breezy.hr", "domain"]],
  jazzhr: [["applytojob.com", "domain"]],
  jobvite: [
    ["jobs.jobvite.com/", "prefix"],
    ["careers.jobvite.com/", "prefix"],
  ],
  pinpoint: [["pinpointhq.com", "domain"]],
  rippling: [["ats.rippling.com/", "prefix"]],
  oracle: [["oraclecloud.com", "domain"]],
  successfactors: [
    ["successfactors.com", "domain"],
    ["successfactors.eu", "domain"],
    ["sapsf.com", "domain"],
    ["sapsf.eu", "domain"],
  ],
  comeet: [
    ["www.comeet.com/jobs/", "prefix"],
    ["comeet.com/jobs/", "prefix"],
  ],
};
/** Server-side regex filters for huge domains (fewer bytes over the wire). */
const FILTERS: Partial<Record<DAts, string>> = {
  oracle: "~url:.*/hcmUI/CandidateExperience/.*",
  successfactors: "~url:.*[cC]ompany=.*",
  bamboohr: "~url:.*bamboohr\\.com/(careers|jobs).*",
};

const args = process.argv.slice(2);
const arg = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const atsList = (arg("ats")?.split(",") ?? DEFAULT_ATS).filter((a) => !EXCLUDED_ATS.includes(a as DAts)) as DAts[];
const nCrawls = Number(arg("crawls") ?? 3);
const VIA = arg("via") ?? "cluster"; // "cluster" (default) or "api"
const PAUSE = Number(arg("pause") ?? (VIA === "api" ? 2000 : 300));

const RAW_DIR = join(DISCOVERY_DIR, "cc-raw");
const OUT_DIR = join(DISCOVERY_DIR, "cc");
export const ccStats = { requests: 0, failures: 0, backoffs: 0, pages: 0 };

async function get(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 7; attempt++) {
    if (attempt > 0) {
      ccStats.backoffs++;
      const wait = Math.min(15_000 * 2 ** (attempt - 1), 240_000);
      log(`  cc backoff ${Math.round(wait / 1000)}s (attempt ${attempt + 1})`);
      await sleep(wait);
    }
    ccStats.requests++;
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(240_000) });
      const text = await res.text();
      await sleep(PAUSE);
      if (res.status === 404 && /No Captures found/i.test(text)) return "";
      if (res.ok) return text;
      log(`  cc HTTP ${res.status} ${url}`);
      if (res.status === 400) return null;
    } catch (e) {
      log(`  cc error ${(e as Error).name}: ${(e as Error).message} ${url}`);
      await sleep(PAUSE);
    }
  }
  ccStats.failures++;
  return null;
}

async function crawls(): Promise<string[]> {
  const cache = join(DISCOVERY_DIR, "cc-collinfo.json");
  let info = readJson<{ id: string }[]>(cache, []);
  if (!info.length) {
    const t = await get(`${INDEX}/collinfo.json`);
    info = t ? (JSON.parse(t) as { id: string }[]) : [];
    writeJson(cache, info);
  }
  return info.slice(0, nCrawls).map((c) => c.id);
}

type Out = Record<string, { slug: string; eu?: boolean; hits: number; ok: number; last: string }>;

/** CDX API mode: paginated index-server queries (slow when the shared server is busy). */
async function viaApi(ats: DAts, crawl: string, q: string, matchType: string): Promise<{ texts: string[]; pages: number } | null> {
  const base = `${INDEX}/${crawl}-index?url=${encodeURIComponent(q)}&matchType=${matchType}&fl=url,status,timestamp&output=json${FILTERS[ats] ? `&filter=${encodeURIComponent(FILTERS[ats]!)}` : ""}`;
  const tag = `${crawl}_${q.replace(/[^a-z0-9]+/gi, "_")}`;
  const pagesFile = join(RAW_DIR, `${tag}.pages`);
  let pages: number;
  if (existsSync(pagesFile)) pages = Number(readFileSync(pagesFile, "utf8"));
  else {
    const t = await get(`${base}&showNumPages=true`);
    if (t === null) {
      log(`  ${ats} ${crawl} ${q}: page count failed, skipping`);
      return null;
    }
    try {
      pages = t === "" ? 0 : Number((JSON.parse(t) as { pages: number }).pages);
    } catch {
      log(`  ${ats} ${crawl} ${q}: bad page-count response, skipping`);
      return null;
    }
    writeFileSync(pagesFile, String(pages));
  }
  const texts: string[] = [];
  for (let p = 0; p < pages; p++) {
    const f = join(RAW_DIR, `${tag}.p${p}.jsonl`);
    if (existsSync(f)) {
      texts.push(readFileSync(f, "utf8"));
      continue;
    }
    const text = await get(`${base}&page=${p}`);
    if (text === null) {
      log(`  ${ats} ${crawl} ${q} page ${p}/${pages} failed`);
      continue;
    }
    writeFileSync(f, text);
    ccStats.pages++;
    texts.push(text);
  }
  return { texts, pages };
}

// ── cluster mode ─────────────────────────────────────────────────────────────
// The index server answers a page query by reading one "block" of the crawl's
// sorted CDX files. cluster.idx (≈100 MB per crawl) maps SURT keys to those blocks,
// so the same blocks can be range-read straight from data.commoncrawl.org, which is
// what Common Crawl recommends for bulk lookups when the index server is overloaded.
const DATA = "https://data.commoncrawl.org";
const clusterCache = new Map<string, { keys: string[]; locs: string[] }>();

async function getBuf(url: string, range?: string): Promise<Buffer | null> {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt > 0) {
      ccStats.backoffs++;
      await sleep(Math.min(5000 * 2 ** (attempt - 1), 120_000));
    }
    ccStats.requests++;
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, ...(range ? { Range: `bytes=${range}` } : {}) }, signal: AbortSignal.timeout(600_000) });
      const buf = Buffer.from(await res.arrayBuffer());
      if (res.ok) return buf;
      log(`  cc HTTP ${res.status} ${url}${range ? ` [${range}]` : ""}`);
      if (res.status === 404 || res.status === 403) return null;
    } catch (e) {
      log(`  cc error ${(e as Error).name}: ${(e as Error).message} ${url}`);
    }
  }
  ccStats.failures++;
  return null;
}

async function cluster(crawl: string) {
  let c = clusterCache.get(crawl);
  if (c) return c;
  const f = join(DISCOVERY_DIR, "cc-cluster", `${crawl}.cluster.idx`);
  if (!existsSync(f)) {
    log(`  downloading ${crawl} cluster.idx`);
    const buf = await getBuf(`${DATA}/cc-index/collections/${crawl}/indexes/cluster.idx`);
    if (!buf) throw new Error(`cluster.idx for ${crawl} unavailable`);
    mkdirSync(join(DISCOVERY_DIR, "cc-cluster"), { recursive: true });
    writeFileSync(f, buf);
  }
  const keys: string[] = [];
  const locs: string[] = [];
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    keys.push(line.slice(0, line.indexOf(" ")));
    locs.push(line.slice(tab + 1));
  }
  c = { keys, locs };
  clusterCache.set(crawl, c);
  return c;
}

/** SURT form of a query: "jobs.lever.co/" -> "co,lever,jobs)/", domain "icims.com" -> "com,icims". */
function surt(q: string, matchType: string): string[] {
  const slash = q.indexOf("/");
  const host = (slash < 0 ? q : q.slice(0, slash)).toLowerCase().replace(/^www\./, "");
  const rev = host.split(".").reverse().join(",");
  if (matchType === "domain") return [`${rev})`, `${rev},`];
  return [`${rev})${slash < 0 ? "/" : q.slice(slash).toLowerCase()}`];
}

async function viaCluster(crawl: string, q: string, matchType: string): Promise<{ texts: string[]; pages: number } | null> {
  const { keys, locs } = await cluster(crawl);
  const texts: string[] = [];
  let pages = 0;
  for (const prefix of surt(q, matchType)) {
    // first block that may contain the prefix: last key < prefix
    let lo = 0;
    let hi = keys.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (keys[mid] < prefix) lo = mid + 1;
      else hi = mid;
    }
    let i = Math.max(0, lo - 1);
    const tag = `${crawl}_${prefix.replace(/[^a-z0-9]+/gi, "_")}`;
    for (; i < keys.length && (i < lo || keys[i].startsWith(prefix)); i++) {
      pages++;
      const f = join(RAW_DIR, `${tag}.b${i}.jsonl`);
      if (existsSync(f)) {
        texts.push(readFileSync(f, "utf8"));
        continue;
      }
      const [file, off, len] = locs[i].split("\t");
      const buf = await getBuf(`${DATA}/cc-index/collections/${crawl}/indexes/${file}`, `${off}-${Number(off) + Number(len) - 1}`);
      await sleep(PAUSE);
      if (!buf) {
        log(`  ${crawl} ${q} block ${i} failed`);
        continue;
      }
      const rows: string[] = [];
      for (const line of gunzipSync(buf).toString("utf8").split("\n")) {
        if (!line.startsWith(prefix)) continue;
        const j = line.indexOf("{");
        if (j < 0) continue;
        try {
          const o = JSON.parse(line.slice(j)) as { url: string; status?: string };
          rows.push(JSON.stringify({ url: o.url, status: o.status ?? "", timestamp: line.split(" ")[1] ?? "" }));
        } catch {
          /* skip malformed row */
        }
      }
      const text = rows.join("\n");
      writeFileSync(f, text);
      ccStats.pages++;
      texts.push(text);
    }
  }
  return { texts, pages };
}

async function main() {
  mkdirSync(RAW_DIR, { recursive: true });
  const ids = await crawls();
  log(`discover-cc: crawls ${ids.join(", ")}; ats ${atsList.join(",")}`);
  for (const ats of atsList) {
    const out: Out = {};
    const t0 = Date.now();
    let urls = 0;
    for (const crawl of ids) {
      for (const [q, matchType] of QUERIES[ats]) {
        const res = VIA === "api" ? await viaApi(ats, crawl, q, matchType) : await viaCluster(crawl, q, matchType);
        if (!res) continue;
        const { texts, pages } = res;
        for (const text of texts) {
          for (const line of text.split("\n")) {
            if (!line.startsWith("{")) continue;
            let url: string;
            let status = "";
            let ts = "";
            try {
              const row = JSON.parse(line) as { url: string; status?: string; timestamp?: string };
              url = row.url;
              status = row.status ?? "";
              ts = row.timestamp ?? "";
            } catch {
              continue;
            }
            urls++;
            const b = extractBoard(url);
            if (!b || b.ats !== ats) continue;
            const k = boardKey(b.ats, b.slug, b.eu);
            const prev = out[k];
            const ok = status === "200" ? 1 : 0;
            if (prev) {
              prev.hits++;
              prev.ok += ok;
              if (ts > prev.last) prev.last = ts;
            } else out[k] = { slug: b.slug, ...(b.eu !== undefined ? { eu: b.eu } : {}), hits: 1, ok, last: ts };
          }
        }
        log(`  ${ats} ${crawl} ${q}: ${pages} pages, ${Object.keys(out).length} boards so far`);
      }
    }
    writeJson(join(OUT_DIR, `${ats}.json`), out);
    log(`discover-cc ${ats}: ${urls} urls -> ${Object.keys(out).length} candidate boards in ${Math.round((Date.now() - t0) / 1000)}s (requests so far ${ccStats.requests})`);
  }
  log(`discover-cc done: ${JSON.stringify(ccStats)}`);
}

main().catch((e) => {
  log(`discover-cc FAILED: ${(e as Error).stack ?? e}`);
  process.exit(1);
});
