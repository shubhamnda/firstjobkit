/**
 * Mine company → ATS-board lists out of permissively licensed open-source repos
 * (MIT / Apache-2.0 / BSD / ISC / CC0 only). Clone each repo shallowly into one
 * folder first (`git clone --depth 1 https://github.com/OWNER/REPO <dir>/OWNER_REPO`),
 * check its licence with `gh repo view OWNER/REPO --json licenseInfo`, list it in
 * SOURCES below, then run:
 *
 *   pnpm tsx pipeline/scripts/discover-repos.ts /path/to/repos
 *
 * Only company names and public board identifiers are taken. Output:
 * pipeline/.cache/discovery/repos/<ats>.json  ({ key: { slug, eu?, name?, sources } })
 * and pipeline/.cache/discovery/repos/_counts.json (mentions per source per ATS).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { ALL_ATS, DISCOVERY_DIR, boardKey, extractBoard, findBoards, log, writeJson, type DAts, type Found } from "./discovery-lib";

/** Repos whose licence was verified permissive (Dec 2026). Directory name = OWNER_REPO. */
export const SOURCES: Record<string, string> = {
  "kalil0321/ats-scrapers": "MIT (code), CC0-1.0 (dataset)",
  "amikai/openings-mcp": "MIT",
  "Riley-Dorrington/job-board-aggregator": "MIT",
  "veresk06/open-ats-feed": "MIT",
  "colophon-group/jobseek": "MIT",
  "outscal/OpenJobs": "MIT",
  "career-ops-hq/career-ops": "MIT",
  "ever-co/ever-jobs": "MIT",
  "namaserajesh/ai-job-search-india": "MIT",
  "EmanuelNader/Engineering-Internship-Job-Board-Bot": "MIT",
  "vanshb03/Summer2027-Internships": "MIT",
  "dportik/Biotech-Job-Search-Engine": "MIT",
  "Shreyas1432/job-search-pipeline": "MIT",
  "EA-1-AU/PerTern": "MIT",
  "eeshsaxena/outreach-emails": "MIT",
};

const REPOS = process.argv[2];
if (!REPOS || !existsSync(REPOS)) {
  console.error("usage: tsx pipeline/scripts/discover-repos.ts <repos-dir>");
  process.exit(1);
}

type Rec = { slug: string; eu?: boolean; name?: string; sources: string[] };
const out = new Map<DAts, Map<string, Rec>>(ALL_ATS.map((a) => [a, new Map()]));
const counts: Record<string, Partial<Record<DAts, number>>> = {};

function add(source: string, b: Found | null, name?: string | null) {
  if (!b) return;
  const k = boardKey(b.ats, b.slug, b.eu);
  const map = out.get(b.ats)!;
  const nm = (name ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  const prev = map.get(k);
  if (prev) {
    if (!prev.sources.includes(source)) {
      prev.sources.push(source);
      counts[source][b.ats] = (counts[source][b.ats] ?? 0) + 1;
    }
    if (!prev.name && nm) prev.name = nm;
    return;
  }
  counts[source][b.ats] = (counts[source][b.ats] ?? 0) + 1;
  map.set(k, { slug: b.slug, ...(b.eu !== undefined ? { eu: b.eu } : {}), ...(nm ? { name: nm } : {}), sources: [source] });
}

/** Turn a bare slug for a known ATS into a board via its canonical URL. */
function slugToBoard(ats: string, raw: string): Found | null {
  const s = String(raw).trim();
  if (!s || /\s/.test(s) && ats !== "ashby") return null;
  if (/^https?:\/\//i.test(s)) return extractBoard(s);
  const e = encodeURIComponent;
  switch (ats) {
    case "greenhouse":
      return extractBoard(`https://boards.greenhouse.io/${e(s)}`);
    case "lever":
      return extractBoard(`https://jobs.lever.co/${e(s)}`);
    case "ashby":
      return extractBoard(`https://jobs.ashbyhq.com/${e(s)}`);
    case "workable":
      return extractBoard(`https://apply.workable.com/${e(s)}`);
    case "smartrecruiters":
      return extractBoard(`https://jobs.smartrecruiters.com/${e(s)}`);
    case "recruitee":
      return extractBoard(`https://${s}.recruitee.com/`);
    case "breezy":
      return extractBoard(`https://${s}.breezy.hr/`);
    case "teamtailor":
      return s.includes(".") ? { ats: "teamtailor", slug: s.toLowerCase() } : extractBoard(`https://${s}.teamtailor.com/`);
    case "bamboohr":
      return extractBoard(`https://${s}.bamboohr.com/careers`);
    case "personio":
      return extractBoard(`https://${s}.jobs.personio.de/`);
    case "jazzhr":
      return extractBoard(`https://${s}.applytojob.com/`);
    case "pinpoint":
      return extractBoard(`https://${s}.pinpointhq.com/`);
    case "rippling":
      return extractBoard(`https://ats.rippling.com/${e(s)}/jobs`);
    case "jobvite":
      return extractBoard(`https://jobs.jobvite.com/${e(s)}`);
    case "icims":
      if (s.endsWith(".icims.com")) return extractBoard(`https://${s}/`);
      if (/^-/.test(s)) return null;
      return extractBoard(`https://careers-${s}.icims.com/`);
    case "workday": {
      const m = s.match(/^([a-z0-9_-]+)\|(wd\d+)\|([A-Za-z0-9_.-]+)$/i);
      return m ? extractBoard(`https://${m[1].toLowerCase()}.${m[2].toLowerCase()}.myworkdayjobs.com/${m[3]}`) : null;
    }
  }
  return null;
}

const ATS_ALIASES: Record<string, string> = { jazz: "jazzhr", "jazz-hr": "jazzhr", breezyhr: "breezy", bamboo: "bamboohr", sap: "successfactors" };
function atsFromName(n: string): string | null {
  const s = n.toLowerCase().replace(/_companies|_company_ids|\.(json|csv|ya?ml)$/g, "");
  const a = ATS_ALIASES[s] ?? s;
  return (ALL_ATS as readonly string[]).includes(a) ? a : null;
}

const NAME_KEYS = ["company_name", "companyName", "company", "name", "display_name", "displayName", "organization", "employer"];

// ── record builders ─────────────────────────────────────────────────────────
function fromRecord(source: string, provider: string | null, rec: Record<string, unknown>) {
  const name = NAME_KEYS.map((k) => rec[k]).find((v) => typeof v === "string" && v.trim()) as string | undefined;
  let hit = false;
  for (const v of Object.values(rec)) {
    if (typeof v !== "string") continue;
    for (const b of findBoards(v)) {
      add(source, b, name);
      hit = true;
    }
  }
  if (hit || !provider) return;
  const g = (k: string) => (typeof rec[k] === "string" ? (rec[k] as string).trim() : "");
  let b: Found | null = null;
  if (provider === "workday" && g("tenant") && g("site")) {
    const inst = g("instance") || g("wd") || g("datacenter");
    if (/^wd\d+$/i.test(inst)) b = extractBoard(`https://${g("tenant").toLowerCase()}.${inst.toLowerCase()}.myworkdayjobs.com/${g("site")}`);
  } else if (provider === "oracle" && g("host")) {
    const site = g("site_number") || g("siteNumber") || g("site");
    if (/\.oraclecloud\.com$/i.test(g("host")) && /^[A-Za-z0-9_-]{1,40}$/.test(site)) b = { ats: "oracle", slug: `${g("host").toLowerCase()}|${site}` };
  } else if (provider === "successfactors" && g("host") && g("company")) {
    b = extractBoard(`https://${g("host")}/career?company=${encodeURIComponent(g("company"))}`);
  } else if (provider === "icims" && g("host")) {
    b = extractBoard(`https://${g("host")}/`);
  } else if (provider === "teamtailor" && g("host")) {
    b = slugToBoard("teamtailor", g("host"));
  } else if (provider === "personio" && (g("host") || g("slug"))) {
    b = g("host") ? extractBoard(`https://${g("host")}/`) : slugToBoard("personio", g("slug"));
  } else {
    const slug = g("board_slug") || g("slug") || g("token") || g("board_token") || g("site") || g("subdomain") || g("company_id") || g("host");
    if (slug) b = slugToBoard(provider, slug);
  }
  add(source, b, name);
}

/** Minimal RFC-4180 CSV parser. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else q = false;
      } else field += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function scanCsv(source: string, provider: string | null, text: string, names: Map<string, string>) {
  const [head, ...rows] = parseCsv(text);
  if (!head) return;
  for (const r of rows) {
    if (r.length < 2) continue;
    const rec: Record<string, unknown> = Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""]));
    // colophon-group/jobseek: names live in companies.csv, keyed by company_slug
    if (!NAME_KEYS.some((k) => rec[k]) && typeof rec.company_slug === "string" && names.has(rec.company_slug)) rec.name = names.get(rec.company_slug);
    const prov = provider ?? (typeof rec.provider === "string" ? atsFromName(rec.provider) : null) ?? (typeof rec.ats === "string" ? atsFromName(rec.ats) : null);
    fromRecord(source, prov, rec);
  }
}

function walkJson(source: string, provider: string | null, v: unknown, depth = 0) {
  if (depth > 12 || v === null) return;
  if (Array.isArray(v)) {
    for (const x of v) {
      if (typeof x === "string") {
        const bs = findBoards(x);
        if (bs.length) bs.forEach((b) => add(source, b));
        else if (provider) add(source, slugToBoard(provider, x));
      } else walkJson(source, provider, x, depth + 1);
    }
    return;
  }
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (NAME_KEYS.some((k) => typeof o[k] === "string") || Object.values(o).some((x) => typeof x === "string" && /https?:\/\//.test(x))) {
      fromRecord(source, provider, o);
    }
    for (const [k, x] of Object.entries(o)) {
      if (typeof x === "object" && x !== null) walkJson(source, atsFromName(k) ?? provider, x, depth + 1);
    }
  }
}

/** YAML list scanner: groups `- key: value` blocks into records. */
function scanYaml(source: string, provider: string | null, text: string) {
  let rec: Record<string, string> | null = null;
  const flush = () => {
    if (rec) fromRecord(source, provider, rec);
    rec = null;
  };
  for (const line of text.split("\n")) {
    if (/^\s*#/.test(line) || !line.trim()) continue;
    const m = line.match(/^(\s*)(-\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*?)\s*$/);
    if (!m) {
      for (const b of findBoards(line)) add(source, b);
      continue;
    }
    if (m[2]) flush();
    rec ??= {};
    const val = m[4].replace(/^["']|["']$/g, "").replace(/\s+#.*$/, "");
    if (val) rec[m[3]] = val;
  }
  flush();
}

function* files(dir: string): Generator<string> {
  for (const f of readdirSync(dir)) {
    if (f === ".git" || f === "node_modules" || f === "salary" || f === "trends") continue;
    const p = join(dir, f);
    const st = statSync(p);
    if (st.isDirectory()) yield* files(p);
    else if (/\.(csv|tsv|json|jsonl|ya?ml)$/i.test(f) && st.size < 40_000_000 && !/^(package(-lock)?|tsconfig|locations|composer)\.json$/i.test(f)) yield p;
  }
}

for (const [repo, licence] of Object.entries(SOURCES)) {
  const dir = join(REPOS, repo.replace("/", "_"));
  if (!existsSync(dir)) {
    log(`discover-repos: ${repo} not cloned, skipped`);
    continue;
  }
  counts[repo] = {};
  // colophon-group/jobseek company names
  const names = new Map<string, string>();
  const comp = join(dir, "apps/crawler/data/companies.csv");
  if (existsSync(comp)) {
    const [head, ...rows] = parseCsv(readFileSync(comp, "utf8"));
    const si = head.indexOf("slug");
    const ni = head.indexOf("name");
    if (si >= 0 && ni >= 0) for (const r of rows) if (r[si] && r[ni]) names.set(r[si], r[ni]);
  }
  for (const f of files(dir)) {
    const rel = relative(dir, f);
    const provider = atsFromName(basename(f)) ?? atsFromName(basename(dirname(f)));
    const text = readFileSync(f, "utf8");
    if (!provider && !/(myworkday|greenhouse|lever\.co|ashbyhq|smartrecruiters|workable|recruitee|icims|personio|teamtailor|bamboohr|breezy|applytojob|jobvite|pinpointhq|rippling|oraclecloud|successfactors|comeet)/i.test(text)) continue;
    try {
      if (/\.csv$/i.test(f)) scanCsv(repo, provider, text, names);
      else if (/\.ya?ml$/i.test(f)) scanYaml(repo, provider, text);
      else if (/\.jsonl$/i.test(f)) {
        for (const l of text.split("\n")) if (l.trim().startsWith("{")) walkJson(repo, provider, JSON.parse(l));
      } else if (/\.json$/i.test(f)) walkJson(repo, provider, JSON.parse(text));
      else for (const b of findBoards(text)) add(repo, b);
    } catch (e) {
      log(`discover-repos: ${repo}/${rel}: ${(e as Error).message}`);
    }
  }
  log(`discover-repos: ${repo} (${licence}) ${JSON.stringify(counts[repo])}`);
}

for (const [ats, map] of out) writeJson(join(DISCOVERY_DIR, "repos", `${ats}.json`), Object.fromEntries(map));
writeJson(join(DISCOVERY_DIR, "repos", "_counts.json"), { generatedAt: new Date().toISOString(), licences: SOURCES, counts });
log(`discover-repos done: ${[...out].map(([a, m]) => `${a}=${m.size}`).join(" ")}`);
