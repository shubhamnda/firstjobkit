/** Polite HTTP client: global + per-host concurrency limits, timeouts, retries with backoff. */

export const USER_AGENT = "FirstJobKitBot/1.0 (+https://firstjobkit.site)";
const TIMEOUT_MS = 15_000;
const RETRIES = 3;

class Semaphore {
  private active = 0;
  private queue: (() => void)[] = [];
  constructor(private readonly max: number) {}
  async acquire(): Promise<void> {
    if (this.active < this.max) {
      this.active++;
      return;
    }
    await new Promise<void>((resolve) => this.queue.push(resolve));
    this.active++;
  }
  release(): void {
    this.active--;
    const next = this.queue.shift();
    if (next) next();
  }
}

const GLOBAL = new Semaphore(Number(process.env.CRAWL_CONCURRENCY ?? 16));
const HOST_LIMIT: Record<string, number> = {
  "apply.workable.com": 3,
  "api.smartrecruiters.com": 6,
  // added with the Workday / Personio / … fetchers (keys are hosts or host groups, see hostKey)
  "app.jazz.co": 3,
  "jobs.jobvite.com": 3,
  "www.comeet.com": 2,
  "ats.rippling.com": 4,
  "api.rippling.com": 4,
  "himalayas.app": 1,
  "remotive.com": 1,
  "remoteok.com": 1,
  "jobicy.com": 2,
  "www.arbeitnow.com": 1,
};
/** Hosts that share infrastructure are limited together: every Workday tenant on wd5 counts against "wd5.myworkdayjobs.com". */
const GROUP_LIMIT: [RegExp, (m: RegExpMatchArray) => string, number][] = [
  [/^[^.]+\.(wd\d+)\.myworkdayjobs\.com$/i, (m) => `${m[1].toLowerCase()}.myworkdayjobs.com`, 4],
  [/\.oraclecloud\.com$/i, () => "oraclecloud.com", 6],
  [/\.bamboohr\.com$/i, () => "bamboohr.com", 4],
  [/\.breezy\.hr$/i, () => "breezy.hr", 4],
  [/\.pinpointhq\.com$/i, () => "pinpointhq.com", 4],
  [/\.teamtailor\.com$/i, () => "teamtailor.com", 4],
  [/\.jobs\.personio\.(de|com)$/i, () => "jobs.personio", 4],
];
const groupLimit = new Map<string, number>();
/** Concurrency / pacing key for a host: its group (see GROUP_LIMIT) or the host itself. */
export function hostKey(host: string): string {
  for (const [re, key, limit] of GROUP_LIMIT) {
    const m = host.match(re);
    if (m) {
      const k = key(m);
      groupLimit.set(k, limit);
      return k;
    }
  }
  return host;
}
const hosts = new Map<string, Semaphore>();
function hostSem(host: string): Semaphore {
  const k = hostKey(host);
  let s = hosts.get(k);
  if (!s) {
    s = new Semaphore(HOST_LIMIT[k] ?? groupLimit.get(k) ?? (host.endsWith(".recruitee.com") ? 2 : 8));
    hosts.set(k, s);
  }
  return s;
}

/** Minimum spacing between requests to rate-limited hosts (Workable returns 429 above ~3 req/s). */
const HOST_INTERVAL_MS: Record<string, number> = {
  "apply.workable.com": 350,
  // feeds ask for light use (Workday clusters get 250 ms, see pace())
  "himalayas.app": 1100,
  "remotive.com": 2000,
  "remoteok.com": 2000,
  "www.arbeitnow.com": 1000,
  "jobicy.com": 500,
  "www.comeet.com": 500,
};
const nextSlot = new Map<string, number>();
async function pace(host: string): Promise<void> {
  const k = hostKey(host);
  // Workday clusters serve a bot challenge to clients that go fast
  const gap = HOST_INTERVAL_MS[k] ?? (/\.myworkdayjobs\.com$/.test(k) ? 250 : 0);
  if (!gap) return;
  const now = Date.now();
  const at = Math.max(now, nextSlot.get(k) ?? 0);
  nextSlot.set(k, at + gap);
  if (at > now) await sleep(at - now);
}

export const stats = { requests: 0, retries: 0, rateLimited: 0, timeouts: 0, bytes: 0, challenged: 0 };

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface FetchOpts {
  method?: "GET" | "POST";
  body?: unknown;
  /** override the default retry count (3) */
  retries?: number;
  /** Accept header (default application/json) */
  accept?: string;
  /**
   * Give up at once (HttpError 429, message "bot challenge") when the server answers with a
   * Cloudflare / "Security Check" page: retrying a challenge only adds load. Default false.
   */
  failFastOnChallenge?: boolean;
}

const CHALLENGE_RE = /cf_chl_|challenge-platform|<title>(Just a moment|Security Check|Attention Required)/i;

/** GET/POST JSON. Throws HttpError (status 0 = network/timeout). 404/410 are not retried. */
export async function fetchJson<T = unknown>(url: string, opts: FetchOpts = {}): Promise<T> {
  return request(url, opts, true) as Promise<T>;
}

/** GET/POST returning the body as text (XML feeds, HTML pages). Same limits, retries and errors as fetchJson. */
export async function fetchText(url: string, opts: FetchOpts = {}): Promise<string> {
  return request(url, { accept: "application/xml, text/xml, application/rss+xml, text/html;q=0.9, */*;q=0.8", ...opts }, false) as Promise<string>;
}

async function request(url: string, opts: FetchOpts, json: boolean): Promise<unknown> {
  const host = new URL(url).host;
  const hs = hostSem(host);
  let lastErr: HttpError = new HttpError(0, "unknown");
  let retryAfterMs = 0;
  const maxRetries = opts.retries ?? RETRIES;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      // back off *without* holding a concurrency slot
      stats.retries++;
      if (lastErr.status === 429) stats.rateLimited++;
      const wait = Math.max(retryAfterMs, lastErr.status === 429 ? 4000 * attempt : 800 * 2 ** attempt);
      retryAfterMs = 0;
      await sleep(wait + Math.random() * 400);
    }
    await hs.acquire();
    await pace(host);
    await GLOBAL.acquire();
    try {
      stats.requests++;
      const res = await fetch(url, {
        method: opts.method ?? "GET",
        headers: {
          "User-Agent": USER_AGENT,
          Accept: opts.accept ?? "application/json",
          ...(opts.body ? { "Content-Type": "application/json" } : {}),
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: "follow",
      });
      const text = await res.text();
      stats.bytes += text.length;
      if (!res.ok) {
        if (opts.failFastOnChallenge && (res.status === 429 || res.status === 403 || res.status === 503) && CHALLENGE_RE.test(text.slice(0, 20000))) {
          stats.challenged++;
          lastErr = new HttpError(429, "bot challenge");
          throw lastErr;
        }
        lastErr = new HttpError(res.status, `HTTP ${res.status}`);
        if (res.status === 429) {
          const ra = Number(res.headers.get("retry-after"));
          if (Number.isFinite(ra) && ra > 0) retryAfterMs = Math.min(ra, 30) * 1000;
        }
        if (res.status === 404 || res.status === 410 || res.status === 401 || res.status === 403 || res.status === 400) throw lastErr;
        continue;
      }
      if (!json) return text;
      try {
        return JSON.parse(text);
      } catch {
        lastErr = new HttpError(-1, "invalid JSON");
        throw lastErr;
      }
    } catch (e) {
      if (e instanceof HttpError) {
        if (e.status === -1 || [400, 401, 403, 404, 410].includes(e.status)) throw e;
        if (e.message === "bot challenge") throw e;
        lastErr = e;
      } else {
        const timeout = (e as Error)?.name === "TimeoutError" || (e as Error)?.name === "AbortError";
        if (timeout) stats.timeouts++;
        lastErr = new HttpError(0, timeout ? "timeout" : String((e as Error)?.message ?? e));
      }
    } finally {
      GLOBAL.release();
      hs.release();
    }
  }
  throw lastErr;
}

/** Run `fn` over items with at most `n` in flight. */
export async function pool<T>(items: T[], n: number, fn: (item: T, i: number) => Promise<void>): Promise<void> {
  let next = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

// ── robots.txt ──────────────────────────────────────────────────────────────
type Rule = { allow: boolean; path: string };
const robotsCache = new Map<string, Promise<Rule[]>>();

/** Parse robots.txt into the rules that apply to us (group "FirstJobKitBot" if present, else "*"). */
export function parseRobots(txt: string, agent = "firstjobkitbot"): Rule[] {
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let cur: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
      }
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (field === "allow" || field === "disallow") {
      lastWasAgent = false;
      if (cur && value) cur.rules.push({ allow: field === "allow", path: value });
    } else lastWasAgent = false;
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== "*" && agent.includes(a)));
  const use = mine.length ? mine : groups.filter((g) => g.agents.includes("*"));
  return use.flatMap((g) => g.rules);
}

function ruleMatches(path: string, rule: string): boolean {
  const anchored = rule.endsWith("$");
  const body = (anchored ? rule.slice(0, -1) : rule).replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`).test(path);
}

/** Longest-match robots.txt decision for one path (Allow wins ties, as in RFC 9309). */
export function robotsAllows(rules: Rule[], path: string): boolean {
  let best: Rule | null = null;
  for (const r of rules) {
    if (!ruleMatches(path, r.path)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
  }
  return !best || best.allow;
}

/** Is `url` allowed for our crawler by its host's robots.txt? Fetched once per host; a missing or unreadable file allows. */
export async function robotsAllowed(url: string): Promise<boolean> {
  const u = new URL(url);
  let p = robotsCache.get(u.host);
  if (!p) {
    p = fetchText(`${u.protocol}//${u.host}/robots.txt`, { retries: 1, accept: "text/plain, */*" })
      .then((t) => (/<html/i.test(t.slice(0, 500)) ? [] : parseRobots(t)))
      .catch(() => [] as Rule[]);
    robotsCache.set(u.host, p);
  }
  return robotsAllows(await p, u.pathname + u.search);
}
