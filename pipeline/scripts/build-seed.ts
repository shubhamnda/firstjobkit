/**
 * Builds pipeline/companies/<ats>.json from permissively-licensed open-source
 * datasets. Clone the source repos shallowly into a scratch folder first
 * (see pipeline/README.md), then run:
 *
 *   pnpm tsx pipeline/scripts/build-seed.ts /path/to/repos
 *
 * Every source is listed in CREDITS.md with its licence. Only company names and
 * public ATS board slugs are taken from each source.
 */
import { readFileSync, existsSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ATS_LIST, parseAtsUrl, findAtsUrls, type Ats, type Board } from "../lib/ats-url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(HERE, "..", "companies");
const REPOS = process.argv[2];
if (!REPOS || !existsSync(REPOS)) {
  console.error("usage: tsx pipeline/scripts/build-seed.ts <repos-dir>");
  process.exit(1);
}

interface Entry {
  name: string;
  slug: string;
  eu?: boolean;
}
const companies = new Map<Ats, Map<string, Entry>>();
for (const a of ATS_LIST) companies.set(a, new Map());
const perSource: Record<string, Record<string, number>> = {};

function humanize(slug: string): string {
  return slug
    .replace(/[-_.]+/g, " ")
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .trim();
}

function add(source: string, b: Board | null, name?: string | null) {
  if (!b) return;
  const map = companies.get(b.ats)!;
  const key = (b.eu ? "eu:" : "") + b.slug.toLowerCase();
  const nm = (name || "").replace(/\s+/g, " ").trim();
  const prev = map.get(key);
  perSource[source] ??= {};
  perSource[source][b.ats] = (perSource[source][b.ats] ?? 0) + 1;
  if (prev) {
    // upgrade a slug-derived name to a real one
    if (nm && prev.name === humanize(prev.slug)) prev.name = nm;
    return;
  }
  map.set(key, { name: nm || humanize(b.slug), slug: b.slug, ...(b.eu ? { eu: true } : {}) });
}

function p(...parts: string[]) {
  return join(REPOS, ...parts);
}
function read(path: string): string | null {
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

/** Minimal RFC-4180 CSV parser. */
function parseCsv(text: string): Record<string, string>[] {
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
  const [head, ...rest] = rows;
  return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

/** YAML-ish line scanner: associates ATS URLs / slug keys with the nearest preceding name. */
function scanYamlish(source: string, text: string, slugKeys: Partial<Record<string, Ats>> = {}) {
  let name: string | null = null;
  for (const line of text.split("\n")) {
    if (/^\s*#/.test(line)) continue;
    const nm = line.match(/^\s*-?\s*(?:name|company|displayName)\s*:\s*["']?(.+?)["']?\s*$/);
    if (nm) name = nm[1];
    for (const b of findAtsUrls(line)) add(source, b, name);
    const kv = line.match(/^\s*-?\s*([A-Za-z_]+)\s*:\s*["']?([A-Za-z0-9_.-]+)["']?\s*$/);
    if (kv && slugKeys[kv[1]]) add(source, parseAtsUrlOrSlug(slugKeys[kv[1]]!, kv[2]), name);
  }
}

function parseAtsUrlOrSlug(ats: Ats, slug: string): Board | null {
  if (/^https?:/.test(slug)) return parseAtsUrl(slug);
  return /^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/.test(slug) ? { ats, slug } : null;
}

// ── 1. kalil0321/ats-scrapers (MIT code, CC0 dataset) ───────────────────────
{
  const src = "kalil0321/ats-scrapers";
  for (const ats of ATS_LIST) {
    const text = read(p("kalil0321_ats-scrapers", "ats-companies", `${ats}.csv`));
    if (!text) continue;
    for (const r of parseCsv(text)) {
      const b = parseAtsUrl(r.url || "") ?? parseAtsUrlOrSlug(ats, r.slug || "");
      if (b && b.ats === ats) add(src, b, r.name);
    }
  }
}

// ── 2. amikai/openings-mcp (MIT) ────────────────────────────────────────────
{
  const src = "amikai/openings-mcp";
  const keys: Partial<Record<Ats, string>> = {
    greenhouse: "board_token",
    lever: "site",
    ashby: "board",
    smartrecruiters: "company_identifier",
    workable: "account",
    recruitee: "slug",
  };
  for (const ats of ATS_LIST) {
    const key = keys[ats];
    const text = key ? read(p("amikai_openings-mcp", "internal", "provider", ats, "companies.yaml")) : null;
    if (!key || !text) continue;
    scanYamlish(src, text, { [key]: ats });
  }
}

// ── 3. colophon-group/jobseek (MIT) ─────────────────────────────────────────
{
  const src = "colophon-group/jobseek";
  const names = new Map<string, string>();
  const ctext = read(p("colophon-group_jobseek", "apps", "crawler", "data", "companies.csv"));
  if (ctext) for (const r of parseCsv(ctext)) names.set(r.slug, r.name);
  const btext = read(p("colophon-group_jobseek", "apps", "crawler", "data", "boards.csv"));
  if (btext)
    for (const r of parseCsv(btext)) {
      const t = r.monitor_type as Ats;
      if (!ATS_LIST.includes(t)) continue;
      let cfg: Record<string, unknown> = {};
      try {
        cfg = JSON.parse(r.monitor_config || "{}");
      } catch {
        /* ignore */
      }
      const token = String(cfg.token ?? cfg.slug ?? "");
      const fromUrl = parseAtsUrl(r.board_url || "");
      const b = fromUrl && fromUrl.ats === t ? fromUrl : token ? parseAtsUrlOrSlug(t, token) : null;
      add(src, b, names.get(r.company_slug));
    }
}

// ── 4. Riley-Dorrington/job-board-aggregator (MIT) ──────────────────────────
{
  const src = "Riley-Dorrington/job-board-aggregator";
  for (const ats of ["greenhouse", "lever", "ashby"] as Ats[]) {
    const text = read(p("Riley-Dorrington_job-board-aggregator", "data", `${ats}_companies.json`));
    if (!text) continue;
    const arr = JSON.parse(text) as unknown[];
    for (const s of arr) if (typeof s === "string") add(src, parseAtsUrlOrSlug(ats, s), null);
  }
}

// ── 5. outscal/OpenJobs (MIT) ───────────────────────────────────────────────
{
  const src = "outscal/OpenJobs";
  const text = read(p("outscal_OpenJobs", "data", "companies_v2.json"));
  if (text) {
    const arr = JSON.parse(text) as { name?: string; ats_links?: string[]; list_urls?: string[] }[];
    for (const c of arr) for (const u of [...(c.ats_links ?? []), ...(c.list_urls ?? [])]) add(src, parseAtsUrl(u), c.name);
  }
  const portals = read(p("outscal_OpenJobs", "templates", "portals.example.yml"));
  if (portals) scanYamlish(src, portals);
}

// ── 6. career-ops-hq/career-ops (MIT) ───────────────────────────────────────
{
  const text = read(p("career-ops-hq_career-ops", "templates", "portals.example.yml"));
  if (text) scanYamlish("career-ops-hq/career-ops", text);
}

// ── 7. ever-co/ever-jobs (MIT) ──────────────────────────────────────────────
{
  const src = "ever-co/ever-jobs";
  const dir = p("ever-co_ever-jobs", "scripts", "seeds");
  if (existsSync(dir))
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const arr = JSON.parse(readFileSync(join(dir, f), "utf8")) as unknown;
      if (!Array.isArray(arr)) continue;
      for (const item of arr as Record<string, unknown>[]) {
        const name = (item.displayName ?? item.name ?? item.company) as string | undefined;
        const boards = item.boards as { backend?: string; slug?: string }[] | undefined;
        for (const b of boards ?? [])
          if (b.backend && ATS_LIST.includes(b.backend as Ats) && b.slug) add(src, parseAtsUrlOrSlug(b.backend as Ats, b.slug), name);
        for (const b of findAtsUrls(JSON.stringify(item))) add(src, b, name);
      }
    }
}

// ── 8. namaserajesh/ai-job-search-india (MIT) ───────────────────────────────
{
  const dir = p("namaserajesh_ai-job-search-india", "india-pack", "lists");
  if (existsSync(dir))
    for (const f of readdirSync(dir).filter((x) => x.startsWith("companies")))
      scanYamlish("namaserajesh/ai-job-search-india", readFileSync(join(dir, f), "utf8"));
}

// ── 9. Ehtesham289/india-ats-matcher (MIT) — scan sources for board URLs ────
{
  const dir = p("Ehtesham289_india-ats-matcher", "src");
  const walk = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  if (existsSync(dir)) for (const f of walk(dir)) scanYamlish("Ehtesham289/india-ats-matcher", readFileSync(f, "utf8"));
}

// ── write ───────────────────────────────────────────────────────────────────
let total = 0;
for (const ats of ATS_LIST) {
  const list = [...companies.get(ats)!.values()].sort((a, b) => a.slug.toLowerCase().localeCompare(b.slug.toLowerCase()));
  // Never clobber a seed file this builder has no data for (the new ATSs are built by
  // discover-repos / discover-cc / validate-boards; see companies/FORMAT.md).
  if (!list.length) continue;
  total += list.length;
  const body = "[\n" + list.map((e) => JSON.stringify(e)).join(",\n") + "\n]\n";
  writeFileSync(join(OUT_DIR, `${ats}.json`), body);
  console.log(`${ats.padEnd(16)} ${list.length}`);
}
writeFileSync(
  join(OUT_DIR, "_sources.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), totalUnique: total, mentionsPerSource: perSource }, null, 2) + "\n",
);
console.log(`total unique boards: ${total}`);
console.log(JSON.stringify(perSource, null, 1));
