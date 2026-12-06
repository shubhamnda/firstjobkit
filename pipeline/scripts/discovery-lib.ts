/**
 * Shared helpers for the board-discovery tooling (discover-cc.ts, discover-repos.ts,
 * validate-boards.ts): the ATS list, URL → board-slug extraction for every ATS in
 * pipeline/companies/FORMAT.md, seed-file I/O and a progress log.
 *
 * Kept self-contained (no imports from pipeline/lib) so the crawler's own ATS list
 * can evolve independently.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(HERE, "..", "..");
export const COMPANIES_DIR = join(HERE, "..", "companies");
export const CACHE_DIR = join(HERE, "..", ".cache");
export const DISCOVERY_DIR = join(CACHE_DIR, "discovery");
export const LOG_FILE = join(CACHE_DIR, "discovery.log");

export const ALL_ATS = [
  "workday",
  "greenhouse",
  "lever",
  "ashby",
  "smartrecruiters",
  "icims",
  "personio",
  "teamtailor",
  "bamboohr",
  "breezy",
  "jazzhr",
  "jobvite",
  "pinpoint",
  "rippling",
  "oracle",
  "successfactors",
  "comeet",
  "workable",
  "recruitee",
] as const;
export type DAts = (typeof ALL_ATS)[number];
/**
 * ATSs we can extract slugs for but must not seed: their robots.txt disallows crawling
 * (decision by the sources engineer, Dec 2026). Skipped by default by every script, and
 * never written to pipeline/companies/.
 */
export const EXCLUDED_ATS: readonly DAts[] = ["icims", "successfactors"];
export const DEFAULT_ATS: DAts[] = ALL_ATS.filter((a) => !EXCLUDED_ATS.includes(a));

export interface SeedEntry {
  name: string;
  slug: string;
  eu?: boolean;
}
export interface Found {
  ats: DAts;
  slug: string;
  eu?: boolean;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function log(msg: string): void {
  const line = `${new Date().toISOString()} ${msg}`;
  console.log(line);
  mkdirSync(CACHE_DIR, { recursive: true });
  appendFileSync(LOG_FILE, line + "\n");
}

export function readJson<T>(path: string, fallback: T): T {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch {
    return fallback;
  }
}
export function writeJson(path: string, data: unknown, pretty = true): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, pretty ? 2 : 0) + "\n");
}

export function seedPath(ats: string): string {
  return join(COMPANIES_DIR, `${ats}.json`);
}
/** Write a seed file in the repo's compact style: one entry per line. */
export function writeSeed(ats: string, list: SeedEntry[]): void {
  mkdirSync(COMPANIES_DIR, { recursive: true });
  writeFileSync(seedPath(ats), "[\n" + list.map((e) => JSON.stringify(e)).join(",\n") + "\n]\n");
}
export function readSeed(ats: string): SeedEntry[] {
  return readJson<SeedEntry[]>(seedPath(ats), []);
}

/** Identity key of a board within its ATS (case-insensitive except where the ATS is case-sensitive). */
export function boardKey(ats: DAts, slug: string, eu?: boolean): string {
  const caseSensitive = ats === "comeet" || ats === "oracle" || ats === "successfactors" || ats === "workday";
  const s = caseSensitive ? slug : slug.toLowerCase();
  if (ats === "lever") return (eu ? "eu:" : "") + s;
  if (ats === "personio") return (eu === false ? "com:" : "") + s;
  if (ats === "workday") return s.toLowerCase(); // tenant/site are case-insensitive on Workday
  return s;
}

export function humanize(slug: string): string {
  return slug
    .replace(/\.(?:wd\d+|teamtailor\.com|jobs\.personio\.(?:de|com))$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_.]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .trim();
}

/** Clean a display name from an API field or <title>. Returns "" if it looks generic. */
export function cleanName(raw: string | null | undefined): string {
  if (!raw) return "";
  let s = decodeEntities(String(raw)).replace(/\s+/g, " ").trim();
  // strip common career-page boilerplate
  s = s
    .replace(/^(?:jobs|careers|career opportunities|current openings|job openings|open positions|vacancies)\s*(?:at|@|[-–—|:])\s*/i, "")
    .replace(/\s*(?:[-–—|:•·]\s*)?(?:careers?(?: page| site| portal| center| centre)?|jobs|job board|job openings|current openings|open positions|vacancies|recruitment|karriere|stellenangebote|werken bij)\s*$/i, "")
    .replace(/\s*[-–—|:]\s*(?:powered by .*|teamtailor|breezy hr|bamboohr|jazzhr|pinpoint|personio|icims|jobvite|rippling|comeet)\s*$/i, "")
    .replace(/^(?:careers?|jobs|openings|job opportunities|career opportunities|job listings|job openings|current openings|open positions|open roles|vacancies|join us)\s+(?:at|@|with)\s+/i, "")
    .replace(/\s*[-–—|:]\s*(?:career page|careers? site|job board|jobs page)\s*$/i, "")
    .replace(/\s+(?:jobs|careers)\s*$/i, "")
    .replace(/^(?:jobs|careers)\s*[-–—|:]\s*/i, "")
    .trim();
  // "Jobs at Zendesk Inc | Zendesk Inc Careers" -> "Zendesk Inc"
  const parts = s.split(/\s+[|–—]\s+/);
  if (parts.length > 1) s = parts[0].trim();
  // localized "Jobs at …" prefixes (Personio, Teamtailor, Recruitee boards are often DE/NL/Nordic/FR);
  // applied twice because some titles repeat it ("Jobs bei Jobs bei Acme")
  for (let i = 0; i < 2; i++) {
    s = s
      .replace(/^(?:jobs|karriere|stellenangebote|offene stellen|aktuelle stellenangebote|vacatures|werken|lediga jobb|jobb|ledige stillinger|työpaikat|offres d'emploi|carrières|emplois|empleos|ofertas de empleo|lavora con noi|postes|nos offres|trabajos|empleo|banen|vacatures|stellen|jobbmöjligheter|avoimet työpaikat)\s*(?:\s(?:bei|beim|bij|hos|chez|en|at|in|i|à|a)\s|@|[-–—:|]\s)\s*(?:(?:den|der|dem|die|het|de)\s+)?/i, "")
      .replace(/^(?:jobs|karriere|stellenangebote|vacatures|lediga jobb|offres d'emploi|trabajos|banen|empleo)(?:\s+(?:bei|bij|hos|chez|at|en))?\s*$/i, "")
      .trim();
  }
  if (s.length < 2 || s.length > 90) return "";
  if (/^(?:careers?|jobs?|home|search|job search|welcome|error|not found|404|page not found|just a moment\.*|attention required.*|access denied|log ?in|sign ?in|untitled|workday|icims|oracle|bamboohr|breezy hr|default portal|join our team|jazzhr|pinpoint|rippling|teamtailor|personio|candidate experience.*|job listings?)$/i.test(s)) return "";
  return s;
}

/** Test / staging / demo pods of hosted ATSs (e.g. Oracle "acme-dev12.fa…", "fa-xxxx-test.fa…"). */
export function isNonProdHost(host: string): boolean {
  return /(?:^|[-.])(?:dev|test|tst|uat|stg|stage|staging|sit|qa|preprod|pprd|trn|train|training|demo|sandbox|impl)\d*(?:[-.]|$)/i.test(host.split(".")[0]);
}

export function decodeEntities(s: string): string {
  return s
    .replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\(['"\/])/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&#0*39;|&apos;|&#x27;/gi, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

// ── URL → board ───────────────────────────────────────────────────────────────

const RESERVED_PATH = new Set([
  "", "api", "v0", "v1", "v2", "v3", "embed", "j", "jobs", "job", "www", "app", "apply", "careers", "career",
  "static", "assets", "help", "support", "login", "signup", "blog", "about", "o", "en", "posting-api",
  "job-board", "companies", "search", "slug", "acme", "example", "your-company", "company", "robots.txt",
  "favicon.ico", "sitemap.xml", "sitemap", "_next", "cdn-cgi", "public", "privacy", "terms", "legal",
  "oneclick-ui", "sr-jobs", "manifest.json", "index.html", "wp-content", "js", "css", "images", "img", "fonts",
]);
const RESERVED_SUB = new Set([
  "", "www", "app", "api", "apis", "help", "support", "status", "docs", "doc", "developer", "developers", "dev",
  "blog", "cdn", "assets", "static", "img", "images", "mail", "email", "marketing", "partners", "partner",
  "login", "auth", "sso", "admin", "go", "info", "community", "careers", "career", "jobs", "demo", "test",
  "staging", "sandbox", "marketplace", "academy", "learn", "resources", "news", "press", "media", "files",
  "attachments", "uploads", "track", "click", "links", "link", "email-tracking", "webinar", "events", "shop",
  "store", "portal", "my", "account", "accounts", "signup", "secure", "m", "mobile", "beta", "preview",
  "integrations", "integration", "hire", "public", "scripts", "embed", "widget", "widgets", "feeds", "feed",
  "translate", "ats", "hr", "content", "example", "acme", "yourcompany", "company", "your-company", "mycompany",
]);

const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/;
const LOCALE_RE = /^[a-z]{2}(?:[-_][A-Za-z]{2,4})?$/;

function dec(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
function pathSlug(seg: string | undefined, allowSpace = false): string | null {
  if (!seg) return null;
  const s = dec(seg).trim();
  if (RESERVED_PATH.has(s.toLowerCase())) return null;
  if (allowSpace ? !/^[A-Za-z0-9][A-Za-z0-9 _.&'-]{0,80}$/.test(s) : !SLUG_RE.test(s)) return null;
  if (/\.(?:js|css|png|jpe?g|gif|svg|ico|xml|txt|json|php|aspx?)$/i.test(s)) return null;
  return s;
}
function subSlug(label: string | undefined): string | null {
  if (!label) return null;
  const s = label.toLowerCase();
  if (RESERVED_SUB.has(s)) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s)) return null;
  return s;
}

/** Extract the board this URL belongs to, per FORMAT.md. Returns null for non-board URLs. */
export function extractBoard(raw: string): Found | null {
  let u: URL;
  try {
    u = new URL(raw.trim().replace(/^(?!https?:)/i, "https://"));
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  const segs = u.pathname.split("/").filter(Boolean);
  const label = host.split(".")[0];
  let m: RegExpMatchArray | null;

  // Workday
  if ((m = host.match(/^([a-z0-9][a-z0-9_-]*)\.(wd\d+)\.myworkdayjobs\.com$/))) {
    let i = 0;
    while (i < segs.length && LOCALE_RE.test(segs[i]) && segs.length > i + 1) i++;
    const site = segs[i];
    if (!site || /^(?:wday|robots\.txt|favicon\.ico|sitemap\.xml|job|details)$/i.test(site)) return null;
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,100}$/.test(site)) return null;
    return { ats: "workday", slug: `${m[1]}.${m[2]}/${site}` };
  }
  if ((m = host.match(/^(wd\d+)\.myworkdaysite\.com$/))) {
    // wd5.myworkdaysite.com/[locale/]recruiting/{tenant}/{site}
    const r = segs.findIndex((s) => s.toLowerCase() === "recruiting");
    if (r < 0 || !segs[r + 1] || !segs[r + 2]) return null;
    const tenant = segs[r + 1].toLowerCase();
    const site = segs[r + 2];
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(tenant) || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,100}$/.test(site)) return null;
    return { ats: "workday", slug: `${tenant}.${m[1]}/${site}` };
  }

  // Greenhouse
  if (/^(?:boards|job-boards)(?:\.eu)?\.greenhouse\.io$/.test(host) || host === "boards-api.greenhouse.io" || host === "api.greenhouse.io") {
    const forParam = u.searchParams.get("for");
    if (forParam && /embed/.test(u.pathname)) {
      const s = pathSlug(forParam);
      return s ? { ats: "greenhouse", slug: s.toLowerCase() } : null;
    }
    let seg: string | undefined = segs[0];
    if (host === "boards-api.greenhouse.io" || host === "api.greenhouse.io") seg = segs[0] === "v1" && segs[1] === "boards" ? segs[2] : undefined;
    const s = pathSlug(seg);
    return s ? { ats: "greenhouse", slug: s.toLowerCase() } : null;
  }

  // Lever
  if ((m = host.match(/^jobs\.(eu\.)?lever\.co$/))) {
    const s = pathSlug(segs[0]);
    return s ? { ats: "lever", slug: s.toLowerCase(), ...(m[1] ? { eu: true } : {}) } : null;
  }
  if ((m = host.match(/^api\.(eu\.)?lever\.co$/)) && segs[0] === "v0" && segs[1] === "postings") {
    const s = pathSlug(segs[2]);
    return s ? { ats: "lever", slug: s.toLowerCase(), ...(m[1] ? { eu: true } : {}) } : null;
  }

  // Ashby
  if (host === "jobs.ashbyhq.com") {
    const s = pathSlug(segs[0], true);
    return s ? { ats: "ashby", slug: s } : null;
  }
  if (host === "api.ashbyhq.com" && segs[0] === "posting-api" && segs[1] === "job-board") {
    const s = pathSlug(segs[2], true);
    return s ? { ats: "ashby", slug: s } : null;
  }

  // SmartRecruiters
  if (host === "jobs.smartrecruiters.com" || host === "careers.smartrecruiters.com") {
    const s = pathSlug(segs[0]);
    return s && !/^(?:ni|sr|oneclick|static|careers-portal)$/i.test(s) ? { ats: "smartrecruiters", slug: s } : null;
  }
  if (host === "api.smartrecruiters.com" && segs[0] === "v1" && segs[1] === "companies") {
    const s = pathSlug(segs[2]);
    return s ? { ats: "smartrecruiters", slug: s } : null;
  }

  // Workable
  if (host === "apply.workable.com") {
    if (segs[0] === "api") {
      const i = segs.indexOf("accounts");
      const s = i >= 0 ? pathSlug(segs[i + 1]) : null;
      return s ? { ats: "workable", slug: s.toLowerCase() } : null;
    }
    const s = pathSlug(segs[0]);
    return s ? { ats: "workable", slug: s.toLowerCase() } : null;
  }

  // Recruitee
  if ((m = host.match(/^([a-z0-9-]+)\.recruitee\.com$/))) {
    const s = subSlug(m[1]);
    return s ? { ats: "recruitee", slug: s } : null;
  }

  // iCIMS: careers-acme.icims.com, jobs-acme.icims.com, uscareers-acme.icims.com …
  if ((m = host.match(/^([a-z0-9-]+)\.icims\.com$/))) {
    const s = subSlug(m[1]);
    if (!s || /^(?:www\d*|login\d*|cdn\d*|api\d*|developer|community|careers|jobs|go|info|ir|investors|cloud|status|trust|security|privacy|learning|university|partners|marketplace|support|help|ats|apps|app|sso|idp|images)$/.test(s)) return null;
    if (!s.includes("-")) return null; // portal hosts are always "<prefix>-<customer>"
    return { ats: "icims", slug: s };
  }

  // Personio
  if ((m = host.match(/^([a-z0-9-]+)\.jobs\.personio\.(de|com)$/))) {
    const s = subSlug(m[1]);
    return s ? { ats: "personio", slug: s, ...(m[2] === "com" ? { eu: false } : {}) } : null;
  }

  // Teamtailor (slug = career-site host)
  if ((m = host.match(/^([a-z0-9-]+)\.teamtailor\.com$/))) {
    const s = subSlug(m[1]);
    if (!s || /^(?:app|api|career|scripts|assets|images|support|partner|tt|link|e|status|ats|community)$/.test(s)) return null;
    return { ats: "teamtailor", slug: `${s}.teamtailor.com` };
  }
  if ((m = host.match(/^([a-z0-9-]+)\.na\.teamtailor\.com$/))) {
    const s = subSlug(m[1]);
    return s ? { ats: "teamtailor", slug: `${s}.na.teamtailor.com` } : null;
  }

  // BambooHR (only career pages)
  if ((m = host.match(/^([a-z0-9-]+)\.bamboohr\.com$/))) {
    if (!/^(?:careers|jobs)$/i.test(segs[0] ?? "")) return null;
    const s = subSlug(m[1]);
    if (!s || /^(?:marketplace|partners|resources|documentation|status)$/.test(s)) return null;
    return { ats: "bamboohr", slug: s };
  }

  // Breezy
  if ((m = host.match(/^([a-z0-9-]+)\.breezy\.hr$/))) {
    const s = subSlug(m[1]);
    if (!s || /^(?:attachments|marketing|assets-cdn|gallery|developer)$/.test(s)) return null;
    return { ats: "breezy", slug: s };
  }

  // JazzHR
  if ((m = host.match(/^([a-z0-9-]+)\.applytojob\.com$/))) {
    const s = subSlug(m[1]);
    return s ? { ats: "jazzhr", slug: s } : null;
  }

  // Jobvite
  if (host === "jobs.jobvite.com" || host === "careers.jobvite.com") {
    const seg = segs[0]?.toLowerCase() === "careers" ? segs[1] : segs[0];
    const s = pathSlug(seg);
    return s && !/^(?:jobs|job|careers|search|static|common|__data)$/i.test(s) ? { ats: "jobvite", slug: s.toLowerCase() } : null;
  }

  // Pinpoint
  if ((m = host.match(/^([a-z0-9-]+)\.pinpointhq\.com$/))) {
    const s = subSlug(m[1]);
    return s ? { ats: "pinpoint", slug: s } : null;
  }

  // Rippling
  if (host === "ats.rippling.com") {
    let i = 0;
    while (i < segs.length && LOCALE_RE.test(segs[i]) && segs.length > i + 1) i++;
    const s = pathSlug(segs[i]);
    return s && !/^(?:api|_next|static|embed)$/i.test(s) ? { ats: "rippling", slug: s.toLowerCase() } : null;
  }

  // Oracle Recruiting Cloud: {host}/hcmUI/CandidateExperience/{lang}/sites/{site}
  if (host.endsWith(".oraclecloud.com")) {
    const i = segs.findIndex((s) => s.toLowerCase() === "sites");
    if (!/\/hcmUI\/CandidateExperience\//i.test(u.pathname) || i < 0) return null;
    const site = segs[i + 1];
    if (!site || !/^[A-Za-z0-9_-]{1,40}$/.test(site) || isNonProdHost(host)) return null;
    return { ats: "oracle", slug: `${host}|${site}` };
  }

  // SAP SuccessFactors: {host}/career?company={company}
  if (/(?:^|\.)successfactors\.(?:com|eu)$/.test(host) || /\.sapsf\.(?:com|eu|cn)$/.test(host)) {
    const company = u.searchParams.get("company") ?? u.searchParams.get("Company");
    if (!company || !/^[A-Za-z0-9_-]{2,60}$/.test(company)) return null;
    if (!/career/i.test(u.pathname) && !/^career/i.test(label)) return null;
    return { ats: "successfactors", slug: `${host}|${company}` };
  }

  // Comeet: www.comeet.com/jobs/{company}/{uid}
  if (host === "www.comeet.com" || host === "comeet.com" || host === "www.comeet.co" || host === "comeet.co") {
    if (segs[0] !== "jobs" || !segs[1] || !segs[2]) return null;
    const company = dec(segs[1]).toLowerCase();
    const uid = segs[2].toUpperCase();
    if (!/^[a-z0-9][a-z0-9_.-]{0,80}$/.test(company) || !/^[0-9A-F]{2}\.[0-9A-F]{3,4}$/.test(uid)) return null;
    return { ats: "comeet", slug: `${company}/${uid}` };
  }
  return null;
}

/** Pull every URL-looking token out of a blob of text and extract boards. */
export function findBoards(text: string): Found[] {
  const out: Found[] = [];
  const re =
    /https?:\/\/[A-Za-z0-9.-]*(?:myworkdayjobs\.com|myworkdaysite\.com|greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|workable\.com|recruitee\.com|icims\.com|personio\.(?:de|com)|teamtailor\.com|bamboohr\.com|breezy\.hr|applytojob\.com|jobvite\.com|pinpointhq\.com|rippling\.com|oraclecloud\.com|successfactors\.(?:com|eu)|sapsf\.(?:com|eu)|comeet\.com?)[^\s"'<>)\]},|`\\]*/gi;
  for (const m of text.matchAll(re)) {
    const b = extractBoard(m[0]);
    if (b) out.push(b);
  }
  return out;
}
