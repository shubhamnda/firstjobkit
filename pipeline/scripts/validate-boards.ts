/**
 * Validate candidate ATS boards and (re)write pipeline/companies/<ats>.json.
 *
 *   pnpm tsx pipeline/scripts/validate-boards.ts [--ats greenhouse,lever] [--max-age-days 7]
 *        [--recheck-existing] [--refresh-names] [--rate 10] [--limit N] [--write-only] [--dry-run]
 *
 * Candidates = current seed file ∪ discover-repos output ∪ discover-cc output
 * (pipeline/.cache/discovery/{repos,cc}/<ats>.json). Each candidate gets ONE cheap
 * request to the board's public endpoint (a few ATSs need a second one to tell an
 * empty board from a missing one, or to get a display name). Existing seed entries
 * that the last crawl saw alive (pipeline/.cache/health.json) are trusted and not
 * re-probed unless --recheck-existing is given.
 *
 * Politeness: ≤ 10 requests/s overall (token bucket), ≤ 6 in flight per host
 * (Workable 3 and ≥ 350 ms apart, Recruitee 2 per subdomain), 20 s timeout,
 * back-off on 429 / 5xx honouring Retry-After, a per-ATS circuit breaker that pauses
 * after repeated 429s. Results are cached in pipeline/.cache/discovery/validated/,
 * so the script resumes where it stopped.
 *
 * Seed rules: live boards are written (new and existing); existing boards that
 * return a definite "not found" are removed; existing boards whose probe failed
 * (timeout, 5xx, blocked) are kept; new boards are only added when confirmed live.
 */
import { join } from "node:path";
import {
  ALL_ATS,
  DEFAULT_ATS,
  EXCLUDED_ATS,
  DISCOVERY_DIR,
  CACHE_DIR,
  COMPANIES_DIR,
  boardKey,
  cleanName,
  decodeEntities,
  humanize,
  isNonProdHost,
  log,
  readJson,
  readSeed,
  writeSeed,
  sleep,
  writeJson,
  type DAts,
  type SeedEntry,
} from "./discovery-lib";

const UA = "FirstJobKitBot/1.0 (+https://firstjobkit.site)";
const args = process.argv.slice(2);
const arg = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = (k: string) => args.includes(`--${k}`);
const atsList = (arg("ats")?.split(",") ?? DEFAULT_ATS).filter((a) => !EXCLUDED_ATS.includes(a as DAts)) as DAts[];
const MAX_AGE_MS = Number(arg("max-age-days") ?? 7) * 86_400_000;
const RECHECK_EXISTING = flag("recheck-existing");
/** Also probe trusted existing boards whose name is just the slug, to get a real display name. */
const REFRESH_NAMES = flag("refresh-names");
const NAME_FROM_PROBE = new Set<DAts>(["greenhouse", "ashby", "workable", "recruitee"]);
const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
const slugLikeName = (e: SeedEntry) => norm(e.name) === norm(e.slug);
const DRY = flag("dry-run");
/** Rewrite seed files from cached probe results only (no network). */
const WRITE_ONLY = flag("write-only");
const RATE = Number(arg("rate") ?? 10); // requests per second, overall
/** Probe at most N candidates per ATS this run (highest-evidence first); the rest wait for the next run. */
const LIMIT = Number(arg("limit") ?? Infinity);

// ── HTTP ──────────────────────────────────────────────────────────────────────
export const stats = { requests: 0, retries: 0, rateLimited: 0, timeouts: 0, bytes: 0, blocked: 0 };

class Sem {
  private active = 0;
  private q: (() => void)[] = [];
  constructor(private max: number) {}
  async acquire() {
    if (this.active < this.max) {
      this.active++;
      return;
    }
    await new Promise<void>((r) => this.q.push(r));
    this.active++;
  }
  release() {
    this.active--;
    this.q.shift()?.();
  }
}
const hostSems = new Map<string, Sem>();
function hostSem(host: string) {
  let s = hostSems.get(host);
  if (!s) {
    s = new Sem(host === "apply.workable.com" ? 3 : host.endsWith(".recruitee.com") ? 2 : 6);
    hostSems.set(host, s);
  }
  return s;
}
const HOST_GAP: Record<string, number> = { "apply.workable.com": 350 };
const hostNext = new Map<string, number>();
let bucketNext = 0;
async function takeToken(host: string) {
  // global token bucket: one request every 1000/RATE ms
  const now = Date.now();
  const at = Math.max(now, bucketNext);
  bucketNext = at + 1000 / RATE;
  const gap = HOST_GAP[host];
  let wait = at - now;
  if (gap) {
    const hAt = Math.max(at, hostNext.get(host) ?? 0);
    hostNext.set(host, hAt + gap);
    wait = hAt - now;
  }
  if (wait > 0) await sleep(wait);
}
/** Per-host-group pause after a burst of 429s (circuit breaker). */
const pausedUntil = new Map<string, number>();
const consec429 = new Map<string, number>();
const group = (host: string) => host.split(".").slice(-2).join(".");

interface Res {
  status: number; // 0 = network error / timeout
  text: string;
  location: string;
  finalUrl: string;
  error?: string;
}
async function req(url: string, opts: { method?: string; body?: unknown; follow?: boolean; accept?: string; maxRetries?: number } = {}): Promise<Res> {
  const host = new URL(url).host;
  const g = group(host);
  const sem = hostSem(host);
  let last: Res = { status: 0, text: "", location: "", finalUrl: url, error: "no attempt" };
  const maxRetries = opts.maxRetries ?? 3;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const p = pausedUntil.get(g) ?? 0;
    if (p > Date.now()) await sleep(p - Date.now());
    if (attempt > 0) {
      stats.retries++;
      const ra = last.status === 429 ? Number(last.location) : 0; // retry-after stashed in location
      await sleep(Math.max(ra > 0 ? Math.min(ra, 60) * 1000 : 0, last.status === 429 ? 5000 * attempt : 1000 * 2 ** attempt) + Math.random() * 500);
    }
    await sem.acquire();
    await takeToken(host);
    try {
      stats.requests++;
      const res = await fetch(url, {
        method: opts.method ?? "GET",
        headers: {
          "User-Agent": UA,
          Accept: opts.accept ?? "application/json, text/html;q=0.9, */*;q=0.5",
          ...(opts.body ? { "Content-Type": "application/json" } : {}),
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        redirect: opts.follow === false ? "manual" : "follow",
        signal: AbortSignal.timeout(20_000),
      });
      const text = await res.text();
      stats.bytes += text.length;
      last = { status: res.status, text, location: res.headers.get("location") ?? "", finalUrl: res.url || url };
      if (res.status === 429) {
        stats.rateLimited++;
        last.location = res.headers.get("retry-after") ?? "";
        const n = (consec429.get(g) ?? 0) + 1;
        consec429.set(g, n);
        if (n >= 5) {
          const pause = Math.min(30_000 * (n - 4), 300_000);
          pausedUntil.set(g, Date.now() + pause);
          log(`  429 x${n} on ${g}: pausing ${pause / 1000}s`);
        }
        continue;
      }
      consec429.set(g, 0);
      if (res.status >= 500 && res.status !== 501) continue;
      return last;
    } catch (e) {
      const name = (e as Error)?.name;
      if (name === "TimeoutError" || name === "AbortError") stats.timeouts++;
      last = { status: 0, text: "", location: "", finalUrl: url, error: `${name}: ${(e as Error)?.message}` };
      // DNS failure = host does not exist: definite, no retry
      const cause = String((e as { cause?: { code?: string } }).cause?.code ?? "");
      if (cause === "ENOTFOUND") return { ...last, status: -404 };
    } finally {
      sem.release();
    }
  }
  return last;
}

const title = (html: string): string => {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decodeEntities(m[1]).replace(/\s+/g, " ").trim() : "";
};
const ogSite = (html: string): string => {
  const m = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)/i) ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i);
  return m ? decodeEntities(m[1]).trim() : "";
};
const ogTitle = (html: string): string => {
  const m = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i);
  return m ? decodeEntities(m[1]).trim() : "";
};
const json = <T>(t: string): T | null => {
  try {
    return JSON.parse(t) as T;
  } catch {
    return null;
  }
};
const isCfChallenge = (r: Res) => (r.status === 403 || r.status === 429 || r.status === 503) && /_cf_chl_opt|challenge-platform|cf-chl/i.test(r.text);
const hostOf = (u: string) => {
  try {
    return new URL(u).host.toLowerCase();
  } catch {
    return "";
  }
};

// ── probes ───────────────────────────────────────────────────────────────────
type Status = "live" | "dead" | "unknown" | "blocked";
interface Result {
  status: Status;
  code: string;
  name?: string;
  jobs?: number;
  slug?: string; // canonical slug if it differs (e.g. Oracle site number)
  eu?: boolean;
  checkedAt?: string;
}
interface Cand {
  slug: string;
  eu?: boolean;
  name?: string;
  sources: string[];
  existing?: SeedEntry;
  ccOk?: number;
  ccHits?: number;
}
const enc = encodeURIComponent;
const code = (r: Res) => String(r.status === -404 ? "dns" : r.status || r.error || "err");
/** Generic classification for HTML-ish endpoints. */
function classify(r: Res, deadIf: (r: Res) => boolean): Status {
  if (r.status === -404) return "dead";
  if (isCfChallenge(r)) return "blocked";
  if (deadIf(r)) return "dead";
  if (r.status >= 200 && r.status < 300) return "live";
  if (r.status === 404 || r.status === 410) return "dead";
  return "unknown";
}

const PROBES: Record<DAts, (c: Cand) => Promise<Result>> = {
  async greenhouse(c) {
    const r = await req(`https://boards-api.greenhouse.io/v1/boards/${enc(c.slug)}`);
    const st = classify(r, () => false);
    return { status: st, code: code(r), name: st === "live" ? cleanName(json<{ name?: string }>(r.text)?.name) : undefined };
  },
  async lever(c) {
    const tryHost = async (eu: boolean) => req(`https://${eu ? "api.eu.lever.co" : "api.lever.co"}/v0/postings/${enc(c.slug)}?mode=json&limit=1`);
    let r = await tryHost(!!c.eu);
    let eu = !!c.eu;
    if (r.status === 404) {
      const r2 = await tryHost(!eu);
      if (r2.status === 200) {
        r = r2;
        eu = !eu;
      }
    }
    const st = classify(r, () => false);
    return { status: st, code: code(r), ...(st === "live" && eu ? { eu: true } : {}) };
  },
  async ashby(c) {
    const r = await req(`https://jobs.ashbyhq.com/${enc(c.slug)}`, { accept: "text/html" });
    const st = classify(r, () => false);
    return { status: st, code: code(r), name: st === "live" ? cleanName(title(r.text)) : undefined };
  },
  async smartrecruiters(c) {
    const r = await req(`https://api.smartrecruiters.com/v1/companies/${enc(c.slug)}/postings?limit=1`);
    if (r.status !== 200) return { status: classify(r, () => false), code: code(r) };
    const d = json<{ totalFound?: number; content?: { company?: { name?: string } }[] }>(r.text);
    if (d && (d.totalFound ?? 0) > 0) return { status: "live", code: "200", jobs: d.totalFound, name: cleanName(d.content?.[0]?.company?.name) };
    // The API answers 200/empty for any id: the public page tells missing from empty.
    const p = await req(`https://jobs.smartrecruiters.com/${enc(c.slug)}`, { follow: false, accept: "text/html" });
    const loc = p.location;
    if (p.status >= 300 && p.status < 400) {
      if (/careers\.smartrecruiters\.com\/[^/?#]+/i.test(loc)) return { status: "live", code: "200-empty", jobs: 0 };
      return { status: "dead", code: `redirect:${loc.slice(0, 60)}` };
    }
    if (p.status === 200) return { status: "live", code: "200-empty", jobs: 0, name: cleanName(title(p.text)) };
    return { status: classify(p, () => false), code: code(p) };
  },
  async workable(c) {
    const r = await req(`https://apply.workable.com/api/v1/widget/accounts/${enc(c.slug)}`);
    const st = classify(r, () => false);
    const d = st === "live" ? json<{ name?: string; jobs?: unknown[] }>(r.text) : null;
    return { status: st, code: code(r), name: cleanName(d?.name), jobs: d?.jobs?.length };
  },
  async recruitee(c) {
    const r = await req(`https://${c.slug.toLowerCase()}.recruitee.com/api/offers/`);
    const st = classify(r, () => false);
    const d = st === "live" ? json<{ offers?: { company_name?: string }[] }>(r.text) : null;
    return { status: st, code: code(r), name: cleanName(d?.offers?.[0]?.company_name), jobs: d?.offers?.length };
  },
  async workday(c) {
    const m = c.slug.match(/^([^.]+)\.(wd\d+)\/(.+)$/);
    if (!m) return { status: "dead", code: "bad-slug" };
    const r = await req(`https://${m[1]}.${m[2]}.myworkdayjobs.com/wday/cxs/${m[1]}/${m[3]}/jobs`, {
      method: "POST",
      body: { limit: 1, offset: 0, searchText: "", appliedFacets: {} },
      maxRetries: 1,
    });
    if (isCfChallenge(r)) {
      stats.blocked++;
      return { status: "blocked", code: `cf-${r.status}` };
    }
    const st = classify(r, (x) => x.status === 422 || x.status === 400);
    const d = st === "live" ? json<{ total?: number; jobPostings?: { externalPath?: string }[] }>(r.text) : null;
    let name: string | undefined;
    const ep = d?.jobPostings?.[0]?.externalPath;
    if (d && ep && !c.name) {
      // no display name from any dataset: read it from one posting's hiringOrganization
      const p = await req(`https://${m[1]}.${m[2]}.myworkdayjobs.com/wday/cxs/${m[1]}/${m[3]}${ep}`, { maxRetries: 1 });
      const org = json<{ hiringOrganization?: { name?: string } }>(p.text)?.hiringOrganization?.name;
      if (org) name = cleanName(org.replace(/^\d+\s+/, "").replace(/^[A-Z0-9_]{2,6}\s+(?=[A-Z][a-z])/, ""));
    }
    return { status: st === "live" && !d ? "unknown" : st, code: code(r), jobs: d?.total, name };
  },
  async icims(c) {
    const r = await req(`https://${c.slug}.icims.com/jobs/search?ss=1&in_iframe=1`, { accept: "text/html" });
    const st = classify(r, (x) => /^gone:/i.test(title(x.text)) || !hostOf(x.finalUrl).endsWith(".icims.com"));
    return { status: st, code: code(r), name: st === "live" ? cleanName(title(r.text)) : undefined };
  },
  async personio(c) {
    const get = (tld: string) => req(`https://${c.slug}.jobs.personio.${tld}/`, { accept: "text/html" });
    let tld = c.eu === false ? "com" : "de";
    let r = await get(tld);
    if (r.status === 404 || r.status === -404) {
      const other = tld === "de" ? "com" : "de";
      const r2 = await get(other);
      if (r2.status === 200) {
        r = r2;
        tld = other;
      }
    }
    const st = classify(r, (x) => !hostOf(x.finalUrl).includes(".jobs.personio."));
    return { status: st, code: code(r), name: st === "live" ? cleanName(ogSite(r.text) || title(r.text)) : undefined, ...(st === "live" && tld === "com" ? { eu: false } : {}) };
  },
  async teamtailor(c) {
    const r = await req(`https://${c.slug}/jobs`, { accept: "text/html" });
    const st = classify(r, (x) => hostOf(x.finalUrl) === "www.teamtailor.com" || hostOf(x.finalUrl) === "teamtailor.com");
    const isTT = st !== "live" || /teamtailor/i.test(r.text.slice(0, 20000));
    return { status: isTT ? st : "dead", code: isTT ? code(r) : "not-teamtailor", name: st === "live" ? cleanName(ogSite(r.text) || title(r.text)) : undefined };
  },
  async bamboohr(c) {
    const r = await req(`https://${c.slug}.bamboohr.com/careers/company-info`, { follow: false });
    if (r.status >= 300 && r.status < 400) return { status: "dead", code: `redirect:${r.location.slice(0, 60)}` };
    const st = classify(r, () => false);
    const d = st === "live" ? json<{ result?: { name?: string } }>(r.text) : null;
    if (st === "live" && !d?.result) return { status: "dead", code: "no-company-info" };
    return { status: st, code: code(r), name: cleanName(d?.result?.name) };
  },
  async breezy(c) {
    const r = await req(`https://${c.slug}.breezy.hr/`, { accept: "text/html" });
    const st = classify(r, (x) => !hostOf(x.finalUrl).endsWith(".breezy.hr") || /not found/i.test(title(x.text)));
    return { status: st, code: code(r), name: st === "live" ? cleanName(title(r.text)) : undefined };
  },
  async jazzhr(c) {
    const r = await req(`https://${c.slug}.applytojob.com/apply`, { follow: false, accept: "text/html" });
    if (r.status >= 300 && r.status < 400) return { status: hostOf(new URL(r.location, `https://${c.slug}.applytojob.com/`).href).endsWith(".applytojob.com") ? "unknown" : "dead", code: `redirect:${r.location.slice(0, 60)}` };
    // deactivated accounts still answer 200 with the title "JazzHR - Inactive"
    const st = classify(r, (x) => /^\s*jazzhr\s*-\s*inactive/i.test(title(x.text)));
    return { status: st, code: code(r), name: st === "live" ? cleanName(title(r.text)) : undefined };
  },
  async jobvite(c) {
    let r = await req(`https://jobs.jobvite.com/${enc(c.slug)}/jobs`, { follow: false, accept: "text/html" });
    for (let hop = 0; hop < 3 && r.status >= 300 && r.status < 400; hop++) {
      const next = new URL(r.location, "https://jobs.jobvite.com/").href;
      if (hostOf(next) !== "jobs.jobvite.com") return { status: "dead", code: `redirect:${r.location.slice(0, 60)}` };
      r = await req(next, { follow: false, accept: "text/html" });
    }
    const st = classify(r, () => false);
    return { status: st, code: code(r), name: st === "live" ? cleanName(title(r.text)) : undefined };
  },
  async pinpoint(c) {
    const r = await req(`https://${c.slug}.pinpointhq.com/`, { accept: "text/html" });
    const st = classify(r, (x) => !hostOf(x.finalUrl).endsWith(".pinpointhq.com"));
    return { status: st, code: code(r), name: st === "live" ? cleanName(title(r.text)) : undefined };
  },
  async rippling(c) {
    const r = await req(`https://api.rippling.com/platform/api/ats/v1/board/${enc(c.slug)}/jobs`);
    const st = classify(r, () => false);
    const d = st === "live" ? json<unknown[]>(r.text) : null;
    let name: string | undefined;
    if (st === "live" && !c.name && !c.existing) {
      const p = await req(`https://ats.rippling.com/${enc(c.slug)}/jobs`, { accept: "text/html" });
      if (p.status === 200) name = cleanName(title(p.text));
    }
    return { status: st, code: code(r), jobs: Array.isArray(d) ? d.length : undefined, name };
  },
  async oracle(c) {
    const [host, site] = c.slug.split("|");
    const r = await req(`https://${host}/hcmUI/CandidateExperience/en/sites/${enc(site)}`, { accept: "text/html" });
    let st = classify(r, () => false);
    const num = r.finalUrl.match(/\/sites\/([A-Za-z0-9_-]+)/)?.[1] ?? r.text.match(/siteNumber=([A-Za-z0-9_-]+)/)?.[1];
    if (st === "live" && !/hcmUI\/CandidateExperience/i.test(r.finalUrl)) st = "dead";
    if (st === "live" && !num) st = "unknown";
    const canon = num && /^CX_\d+$/i.test(num) ? num : (r.text.match(/siteNumber=(CX_\d+)/)?.[1] ?? num);
    return { status: st, code: code(r), name: st === "live" ? cleanName(title(r.text)) : undefined, slug: st === "live" && canon ? `${host}|${canon}` : undefined };
  },
  async successfactors(c) {
    const [host, company] = c.slug.split("|");
    const r = await req(`https://${host}/career?company=${enc(company)}&career_ns=job_listing_summary`, { accept: "text/html" });
    const st = classify(r, (x) => /error occurred while processing your request/i.test(x.text) || x.text.length < 10_000);
    return { status: st, code: code(r) };
  },
  async comeet(c) {
    const r = await req(`https://www.comeet.com/jobs/${c.slug}`, { follow: false, accept: "text/html" });
    if (r.status >= 300 && r.status < 400) return { status: /comeet\.com\/jobs\//i.test(r.location) ? "unknown" : "dead", code: `redirect:${r.location.slice(0, 60)}` };
    const st = classify(r, () => false);
    return { status: st, code: code(r), name: st === "live" ? cleanName(ogTitle(r.text)) : undefined };
  },
};

// ── candidates & output ─────────────────────────────────────────────────────
type RepoRec = { slug: string; eu?: boolean; name?: string; sources: string[] };
type CcRec = { slug: string; eu?: boolean; hits: number; ok?: number; last?: string };
interface Health {
  dead: number;
  lastStatus: string;
}
const health = readJson<Record<string, Health>>(join(CACHE_DIR, "health.json"), {});

function candidates(ats: DAts): Map<string, Cand> {
  const out = new Map<string, Cand>();
  const put = (slug: string, eu: boolean | undefined, src: string, name?: string, existing?: SeedEntry) => {
    const k = boardKey(ats, slug, eu);
    let c = out.get(k);
    if (!c) {
      c = { slug, ...(eu !== undefined ? { eu } : {}), sources: [] };
      out.set(k, c);
    }
    if (!c.sources.includes(src)) c.sources.push(src);
    if (name && !c.name) c.name = name;
    if (existing) c.existing = existing;
    return c;
  };
  for (const e of readSeed(ats)) put(e.slug, ats === "personio" ? e.eu : e.eu || undefined, "existing", undefined, e);
  for (const r of Object.values(readJson<Record<string, RepoRec>>(join(DISCOVERY_DIR, "repos", `${ats}.json`), {}))) {
    for (const s of r.sources) put(r.slug, r.eu, s, r.name);
  }
  for (const r of Object.values(readJson<Record<string, CcRec>>(join(DISCOVERY_DIR, "cc", `${ats}.json`), {}))) {
    const c = put(r.slug, r.eu, "Common Crawl");
    c.ccHits = (c.ccHits ?? 0) + r.hits;
    c.ccOk = (c.ccOk ?? 0) + (r.ok ?? 0);
  }
  return out;
}

function bestName(ats: DAts, c: Cand, r: Result | undefined): string {
  const slug = r?.slug ?? c.slug;
  const fallback = ats === "oracle" || ats === "successfactors" ? humanize(slug.split("|")[0].split(".")[0]) : ats === "comeet" ? humanize(slug.split("/")[0]) : ats === "workday" ? humanize(slug.split(".")[0]) : humanize(slug);
  const existing = c.existing?.name && c.existing.name !== humanize(c.existing.slug) && !(r?.name && slugLikeName(c.existing)) ? cleanName(c.existing.name) : "";
  const repo = cleanName(c.name) || (c.name ?? "").trim();
  return (cleanName(r?.name) || existing || repo || fallback).slice(0, 100);
}

async function runAts(ats: DAts) {
  const t0 = Date.now();
  const req0 = stats.requests;
  const cands = candidates(ats);
  const cacheFile = join(DISCOVERY_DIR, "validated", `${ats}.json`);
  const cache = readJson<Record<string, Result>>(cacheFile, {});
  const todo: [string, Cand][] = [];
  let trusted = 0;
  for (const [k, c] of cands) {
    const prev = cache[k];
    if (prev?.checkedAt && Date.now() - Date.parse(prev.checkedAt) < MAX_AGE_MS && prev.status !== "unknown" && !(REFRESH_NAMES && prev.status === "live" && !prev.name && c.existing && slugLikeName(c.existing) && NAME_FROM_PROBE.has(ats))) continue;
    const h = health[`${ats}:${c.slug}`];
    const wantName = REFRESH_NAMES && NAME_FROM_PROBE.has(ats) && !!c.existing && slugLikeName(c.existing) && !(prev?.name);
    if (c.existing && !RECHECK_EXISTING && !wantName && h && h.lastStatus === "ok") {
      trusted++;
      continue;
    }
    if (!WRITE_ONLY) todo.push([k, c]);
  }
  const existingN = [...cands.values()].filter((c) => c.existing).length;
  log(`validate ${ats}: ${cands.size} candidates (${existingN} existing, ${trusted} trusted from last crawl), ${todo.length} to probe`);

  let done = 0;
  let blockedStreak = 0;
  let aborted = false;
  const counts: Record<string, number> = {};
  const save = () => writeJson(cacheFile, cache, false);
  // existing boards first (so dead ones are pruned even if we stop early), then by evidence
  todo.sort((a, b) => Number(!!b[1].existing) - Number(!!a[1].existing) || (b[1].ccOk ?? 0) + b[1].sources.length - ((a[1].ccOk ?? 0) + a[1].sources.length));
  if (todo.length > LIMIT) {
    log(`  ${ats}: probing the ${LIMIT} highest-evidence candidates of ${todo.length} (--limit)`);
    todo.length = LIMIT;
  }
  let next = 0;
  const workers = Array.from({ length: 24 }, async () => {
    while (next < todo.length && !aborted) {
      const [k, c] = todo[next++];
      let r: Result;
      try {
        r = await PROBES[ats](c);
      } catch (e) {
        r = { status: "unknown", code: `exception:${(e as Error).message.slice(0, 60)}` };
      }
      r.checkedAt = new Date().toISOString();
      cache[k] = r;
      counts[r.status] = (counts[r.status] ?? 0) + 1;
      if (r.status === "blocked") {
        if (++blockedStreak >= 25 && !aborted) {
          aborted = true;
          log(`validate ${ats}: endpoint is refusing us (bot challenge on ${blockedStreak} consecutive probes); stopping probes for this ATS`);
        }
      } else blockedStreak = 0;
      if (++done % 500 === 0) {
        save();
        log(`  ${ats}: ${done}/${todo.length} probed ${JSON.stringify(counts)} (${stats.requests} requests total, ${stats.rateLimited} 429s)`);
      }
    }
  });
  await Promise.all(workers);
  save();

  // build the seed file
  const before = readSeed(ats);
  const outMap = new Map<string, SeedEntry>();
  const perSource: Record<string, number> = {};
  let removed = 0;
  let unverified = 0;
  const unprobeable = aborted || (counts.blocked ?? 0) > done / 2;
  let added = 0;
  let kept = 0;
  for (const [k, c] of cands) {
    const r = cache[k];
    const live = r?.status === "live";
    const dead = r?.status === "dead";
    let include = false;
    if (c.existing) {
      include = !dead;
      if (dead) removed++;
    } else if (live) include = true;
    else if (unprobeable && (!r || r.status === "blocked")) {
      // The endpoint refuses automated requests: fall back to independent evidence of
      // liveness (a status-200 Common Crawl capture, or a listing in a maintained dataset).
      include = (c.ccOk ?? 0) > 0 || c.sources.some((s) => s !== "Common Crawl" && s !== "existing");
      if (include) unverified++;
    }
    if (include && (ats === "oracle" || ats === "workday") && isNonProdHost(c.slug.split(/[|/]/)[0])) include = false;
    if (!include) continue;
    const slug = r?.slug ?? c.slug;
    const eu = r?.eu !== undefined ? r.eu : ats === "personio" ? c.eu : c.eu || undefined;
    const key = boardKey(ats, slug, eu);
    if (outMap.has(key)) continue;
    outMap.set(key, { name: bestName(ats, c, r), slug, ...(eu !== undefined && (ats === "lever" ? eu : true) ? { eu } : {}) });
    if (c.existing) kept++;
    else added++;
    for (const s of c.sources) if (s !== "existing") perSource[s] = (perSource[s] ?? 0) + 1;
  }
  const list = [...outMap.values()].sort((a, b) => a.slug.localeCompare(b.slug, "en", { sensitivity: "base" }));
  if (!DRY && (list.length || before.length)) writeSeed(ats, list);
  const summary = {
    ats,
    candidates: cands.size,
    probed: done,
    results: counts,
    before: before.length,
    after: list.length,
    keptExisting: kept,
    removedDead: removed,
    added,
    perSource,
    requests: stats.requests - req0,
    seconds: Math.round((Date.now() - t0) / 1000),
    aborted,
    unverifiedAdded: unverified,
  };
  const all = readJson<Record<string, unknown>>(join(DISCOVERY_DIR, "summary.json"), {});
  all[ats] = { ...summary, finishedAt: new Date().toISOString() };
  writeJson(join(DISCOVERY_DIR, "summary.json"), all);
  if (!DRY) writeSources();
  log(`validate ${ats} DONE: ${before.length} -> ${list.length} (+${added} new${unverified ? `, ${unverified} of them unverified (endpoint blocked)` : ""}, -${removed} dead) ${JSON.stringify(counts)} in ${summary.seconds}s, ${summary.requests} requests${DRY ? " [dry-run]" : ""}`);
}

/** Refresh pipeline/companies/_sources.json: board counts per ATS and per source. */
function writeSources() {
  const file = join(COMPANIES_DIR, "_sources.json");
  const prev = readJson<Record<string, unknown>>(file, {});
  const summary = readJson<Record<string, { after: number; perSource: Record<string, number>; unverifiedAdded?: number }>>(join(DISCOVERY_DIR, "summary.json"), {});
  const licences = readJson<{ licences?: Record<string, string> }>(join(DISCOVERY_DIR, "repos", "_counts.json"), {}).licences ?? {};
  const boardsPerAts: Record<string, number> = {};
  let total = 0;
  for (const a of ALL_ATS) {
    const n = readSeed(a).length;
    if (n) boardsPerAts[a] = n;
    total += n;
  }
  const perSource: Record<string, Record<string, number>> = {};
  for (const [a, s] of Object.entries(summary)) if (!EXCLUDED_ATS.includes(a as DAts)) for (const [src, n] of Object.entries(s.perSource ?? {})) (perSource[src] ??= {})[a] = n;
  writeJson(file, {
    generatedAt: new Date().toISOString(),
    totalUnique: total,
    boardsPerAts,
    // initial seed build (pipeline/scripts/build-seed.ts), kept for provenance
    mentionsPerSource: prev.mentionsPerSource ?? {},
    // discovery + validation (discover-repos.ts, discover-cc.ts, validate-boards.ts):
    // boards in the current seed files that each source listed
    discovery: {
      licences: { ...licences, "Common Crawl": "Common Crawl Terms of Use (public web data, URL index only)" },
      boardsPerSource: perSource,
      unverifiedBoards: Object.fromEntries(Object.entries(summary).filter(([a, s]) => s.unverifiedAdded && !EXCLUDED_ATS.includes(a as DAts)).map(([a, s]) => [a, s.unverifiedAdded])),
    },
  });
}

async function main() {
  log(`validate-boards: ${atsList.join(",")} (rate ${RATE}/s, seeds in ${COMPANIES_DIR})`);
  for (const ats of atsList) {
    if (!PROBES[ats]) {
      log(`validate: unknown ATS ${ats}`);
      continue;
    }
    await runAts(ats);
  }
  log(`validate-boards done: ${JSON.stringify(stats)}`);
}
main().catch((e) => {
  log(`validate-boards FAILED: ${(e as Error).stack ?? e}`);
  process.exit(1);
});
