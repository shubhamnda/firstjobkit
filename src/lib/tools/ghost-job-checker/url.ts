/**
 * Job links: normalise a pasted URL, read the posting id of the common applicant tracking systems
 * (Greenhouse, Lever, Ashby, SmartRecruiters, Workable and the job feeds), and guess search words
 * (company and title) from the link so the job can be looked up in the index.
 */
import { tokenize } from "@/lib/jobs/index-format";

/** Query parameters that only track where a click came from. */
const TRACKING = /^(utm_.*|gh_src|lever-source|lever-origin|source|src|ref|referrer|trk|trackingid|tracking_id|cid|campaign|medium|fbclid|gclid|mc_.*|_hs.*|hsa_.*|iis|iisn|codes)$/i;

/** Parse a pasted link; accepts one without "https://". null when it is not a web address. */
export function parseUrl(input: string): URL | null {
  const s = input.trim().replace(/^<|>$/g, "");
  if (!s || /\s/.test(s)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    if (!/^https?:$/.test(u.protocol)) return null;
    if (!u.hostname.includes(".")) return null;
    return u;
  } catch {
    return null;
  }
}

/**
 * A comparable form of a job link: lowercase, no scheme, no "www.", no tracking parameters, no "#…",
 * no trailing "/" or "/apply". null when it is not a link.
 * "https://www.Example.com/jobs/123/?utm_source=x" -> "example.com/jobs/123"
 */
export function normalizeUrl(input: string): string | null {
  const u = parseUrl(input);
  if (!u) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  let path = decodeSafe(u.pathname).toLowerCase().replace(/\/+/g, "/");
  path = path.replace(/\/(apply|application|apply-now)\/?$/, "").replace(/\/$/, "");
  const params = [...u.searchParams.entries()]
    .filter(([k]) => !TRACKING.test(k))
    .map(([k, v]) => [k.toLowerCase(), v.toLowerCase()] as const)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
  const qs = params.map(([k, v]) => `${k}=${v}`).join("&");
  return `${host}${path}${qs ? `?${qs}` : ""}`;
}

function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/** The second-level name of a host: "careers.acme.co.uk" -> "acme". */
export function hostLabel(host: string): string {
  const parts = host.toLowerCase().replace(/^www\./, "").split(".");
  if (parts.length < 2) return parts[0] ?? "";
  const tld2 = parts.length >= 3 && /^(co|com|org|net|ac|gov|edu)$/.test(parts[parts.length - 2]);
  return parts[parts.length - (tld2 ? 3 : 2)];
}

/**
 * The posting ids a link carries, as "<system>:<id>" keys. Two links with a key in common point to the
 * same posting even when their hosts differ (a company page with ?gh_jid=… and the Greenhouse board).
 */
export function postingKeys(input: string): string[] {
  const u = parseUrl(input);
  if (!u) return [];
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const segs = u.pathname.split("/").filter(Boolean).map(decodeSafe);
  const keys: string[] = [];
  const param = (name: string) => {
    for (const [k, v] of u.searchParams) if (k.toLowerCase() === name) return v;
    return null;
  };

  const ghJid = param("gh_jid");
  if (ghJid && /^\d+$/.test(ghJid)) keys.push(`gh:${ghJid}`);
  if (host.endsWith("greenhouse.io")) {
    const i = segs.indexOf("jobs");
    if (i >= 0 && segs[i + 1] && /^\d+$/.test(segs[i + 1])) keys.push(`gh:${segs[i + 1]}`);
    const token = param("token");
    if (token && /^\d+$/.test(token)) keys.push(`gh:${token}`);
  }
  if (host.endsWith("lever.co")) {
    const id = segs.find((s) => UUID.test(s));
    if (id) keys.push(`lever:${id.toLowerCase()}`);
  }
  if (host.endsWith("ashbyhq.com")) {
    const id = segs.find((s) => UUID.test(s));
    if (id) keys.push(`ashby:${id.toLowerCase()}`);
  }
  if (host.endsWith("smartrecruiters.com")) {
    const m = segs.map((s) => /^(\d{9,})(?:-|$)/.exec(s)).find(Boolean);
    if (m) keys.push(`sr:${m[1]}`);
  }
  if (host.endsWith("workable.com")) {
    const i = segs.indexOf("j");
    if (i >= 0 && segs[i + 1]) keys.push(`wk:${segs[i + 1].toUpperCase()}`);
  }
  if (host.endsWith("jobicy.com")) {
    const m = /^(\d+)-/.exec(segs[segs.length - 1] ?? "");
    if (m) keys.push(`jobicy:${m[1]}`);
  }
  if (host.endsWith("remoteok.com") || host.endsWith("remotive.com") || host.includes("arbeitnow.")) {
    const m = /-(\d{4,})$/.exec(segs[segs.length - 1] ?? "");
    if (m) keys.push(`${hostLabel(host)}:${m[1]}`);
  }
  // any other careers site: a UUID in the link is a posting id
  if (!keys.length) {
    const id = UUID.exec(u.pathname + u.search);
    if (id) keys.push(`id:${id[0].toLowerCase()}`);
  }
  return [...new Set(keys)];
}

/** True when two links point to the same posting: the same normalised link or a posting id in common. */
export function sameJobUrl(a: string, b: string): boolean {
  const na = normalizeUrl(a);
  const nb = normalizeUrl(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ka = postingKeys(a);
  if (!ka.length) return false;
  const kb = new Set(postingKeys(b));
  return ka.some((k) => kb.has(k));
}

export interface UrlHints {
  /** words that may name the company ("redbull" -> ["red", "bull"]) */
  company: string;
  /** words of the job title found in the link */
  title: string;
}

/** Hosts whose first path segment is the company's board name. */
const BOARD_HOSTS = /(^|\.)(greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|workable\.com)$/;
const GENERIC_LABELS = new Set(["careers", "career", "jobs", "job", "apply", "boards", "job-boards", "recruiting", "talent", "work", "hire", "join"]);

/** Split "RedBull" / "red-bull" / "red_bull" into words. */
function words(s: string): string {
  return s
    .replace(/\.(com|io|co|ai|net|org|app|dev|de|fr|nl|uk|in|eu)$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_+.]+/g, " ")
    .trim();
}

/** A title slug from a link segment: "744000165337229-student-marketeer-dunwoody" -> "student marketeer dunwoody". */
function slugTitle(seg: string): string {
  if (UUID.test(seg) || /^\d+$/.test(seg)) return "";
  const t = seg
    .replace(/\.(html?|aspx?|php)$/i, "")
    .replace(/^\d+[-_]/, "")
    .replace(/[-_]\d+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  // a slug has at least one word that is not a common path word
  return tokenize(t).some((w) => w.length >= 3 && !PATH_WORDS.has(w)) ? t : "";
}

/** Path words that are not part of a job title. */
const PATH_WORDS = new Set(
  "careers career jobs job apply application position positions opening openings vacancy vacancies details detail view search posting postings requisition req en us gb uk de fr index home page listing".split(" "),
);

/** Company and title words guessed from a job link, to search the index with. */
export function urlHints(input: string): UrlHints {
  const u = parseUrl(input);
  if (!u) return { company: "", title: "" };
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const segs = u.pathname.split("/").filter(Boolean).map(decodeSafe);
  let company = "";
  let title = "";

  if (BOARD_HOSTS.test(host)) {
    const skip = new Set(["embed", "j", "o", "jobs", "job_app"]);
    const first = segs.find((s) => !skip.has(s.toLowerCase()) && !UUID.test(s) && !/^\d+$/.test(s));
    company = first ? words(first) : "";
    if (host.endsWith("greenhouse.io") && !company) company = words(u.searchParams.get("for") ?? "");
    if (host.endsWith("smartrecruiters.com")) title = slugTitle(segs[1] ?? "");
    if (host.endsWith("workable.com") && segs[0] === "j") company = "";
  } else {
    const companies = segs.indexOf("companies");
    if (companies >= 0 && segs[companies + 1]) company = words(segs[companies + 1]);
    if (!company) {
      const sub = host.split(".")[0];
      const label = hostLabel(host);
      // "acme.recruitee.com", "acme.teamtailor.com": the company is the subdomain
      if (/^(recruitee|teamtailor|bamboohr|breezy|jazzhr|personio|pinpointhq|rippling|comeet|myworkdayjobs|icims)$/.test(label) && sub !== label) company = words(sub.replace(/^(careers|jobs)-/, ""));
      else if (!/^(jobicy|remoteok|remotive|himalayas|arbeitnow)$/.test(label) && !GENERIC_LABELS.has(label)) company = words(label);
    }
    const last = [...segs].reverse().find((s) => slugTitle(s));
    title = last ? slugTitle(last) : "";
    if (/^(remoteok|remotive)$/.test(hostLabel(host))) title = title.replace(/^remote /i, "");
  }
  return { company: tokenize(company).join(" "), title: tokenize(title).slice(0, 6).join(" ") };
}
