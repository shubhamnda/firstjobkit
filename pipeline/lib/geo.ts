/** Location parsing: free-text locations + structured country hints -> countries, regions, work mode. */
import type { Region, WorkMode } from "../../src/lib/jobs/schema";
import { fold } from "./text";
import {
  CA_PROVINCES,
  CITY_COUNTRY,
  COUNTRY_BY_NAME,
  COUNTRIES,
  REGION_OF,
  REGION_WORDS,
  SUBDIVISIONS,
  US_STATES,
} from "./geo-data";

function key(s: string): string {
  return fold(s)
    .replace(/[.'’`]/g, "")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function rekey<V>(m: Map<string, V> | Record<string, V>): Map<string, V> {
  const out = new Map<string, V>();
  const entries = m instanceof Map ? [...m.entries()] : Object.entries(m);
  for (const [k, v] of entries) {
    const kk = key(k);
    if (kk && !out.has(kk)) out.set(kk, v);
  }
  return out;
}

const COUNTRY = rekey(COUNTRY_BY_NAME);
const CITY = rekey(CITY_COUNTRY);
const SUBDIV = rekey(SUBDIVISIONS);
const STATE_NAME = new Map<string, string>(); // name -> "US" | "CA"
for (const n of Object.values(US_STATES)) STATE_NAME.set(key(n), "US");
for (const n of Object.values(CA_PROVINCES)) STATE_NAME.set(key(n), "CA");
STATE_NAME.set("washington dc", "US");
STATE_NAME.set("quebec", "CA");
const ISO2 = new Set(Object.keys(COUNTRIES));
const MAX_NGRAM = 4;

const REMOTE_RE =
  /\b(remote|remotely|work from home|wfh|home[- ]?based|home office|homeoffice|telecommut\w*|virtual|distributed|anywhere|teletravail|teletrabajo|remoto|remota|trabajo remoto|mobiles arbeiten|fully remote|100% remote)\b/;
const HYBRID_RE = /\b(hybrid|hybride|hibrido|hibrida|ibrido|flexible working|flex)\b/;
const ONSITE_RE = /\b(on-?site|in[- ]office|in person|in-person|office based|office-based|presencial|vor ort)\b/;

export interface LocationResult {
  countries: string[];
  regions: Region[];
  remote: boolean;
  hybrid: boolean;
  onsite: boolean;
}

interface Hit {
  tier: number;
  cc: string;
}

/** Resolve a two-letter upper-case token ("CA", "NY", "DE", "ON"). */
function twoLetter(tok: string): string | null {
  const t = tok.toLowerCase();
  if (t === "uk") return "GB";
  if (US_STATES[t] && t !== "de" && t !== "in" && t !== "nl") return "US";
  if (CA_PROVINCES[t] && t !== "nl" && t !== "sk" && t !== "pe") return "CA";
  if (ISO2.has(tok)) return tok;
  return null;
}

function lookupPart(partRaw: string): Hit | null {
  const raw = partRaw.trim();
  if (!raw) return null;
  if (/^[A-Z]{2}$/.test(raw)) {
    const cc = twoLetter(raw);
    if (cc) return { tier: US_STATES[raw.toLowerCase()] || CA_PROVINCES[raw.toLowerCase()] ? 2 : 1, cc };
  }
  if (/^[A-Z]{3}$/.test(raw)) {
    const k3 = raw.toLowerCase();
    if (k3 === "usa") return { tier: 1, cc: "US" };
    if (k3 === "uae") return { tier: 1, cc: "AE" };
    if (k3 === "ksa") return { tier: 1, cc: "SA" };
    if (k3 === "nyc") return { tier: 4, cc: "US" };
  }
  let k = key(raw)
    .replace(/^(remote|hybrid|onsite|on site|office|hq|headquarters|based in|based|in|greater|metro|metropolitan|area|region|city of)\s+/g, "")
    .replace(/\s+(remote|hybrid|onsite|on site|office|hq|headquarters|area|metro area|metropolitan area|region|only|based|city|province|state|county|district|campus)$/g, "")
    .trim();
  k = k.replace(/^(remote|hybrid)\s+/, "").replace(/\s+(remote|hybrid|area)$/, "");
  if (!k) return null;
  const c = COUNTRY.get(k);
  if (c && k.length > 2) return { tier: 1, cc: c };
  if (c && (k === "us" || k === "uk" || k === "gb")) return { tier: 1, cc: c };
  const st = STATE_NAME.get(k);
  if (st) return { tier: 2, cc: st };
  const sd = SUBDIV.get(k);
  if (sd) return { tier: 3, cc: sd };
  const city = CITY.get(k);
  if (city) return { tier: 4, cc: city };
  return null;
}

function ngramScan(text: string, rawText: string): Hit[] {
  const words = key(text).split(/[^a-z0-9&]+/).filter(Boolean);
  const hits: Hit[] = [];
  for (let n = MAX_NGRAM; n >= 1; n--) {
    for (let i = 0; i + n <= words.length; i++) {
      const g = words.slice(i, i + n).join(" ");
      if (g.length < 3) continue;
      const c = COUNTRY.get(g);
      if (c) {
        hits.push({ tier: 1, cc: c });
        continue;
      }
      const st = STATE_NAME.get(g);
      if (st && g.length > 4) {
        hits.push({ tier: 2, cc: st });
        continue;
      }
      const sd = SUBDIV.get(g);
      if (sd && g.length > 3) {
        hits.push({ tier: 3, cc: sd });
        continue;
      }
      const city = CITY.get(g);
      if (city && g.length > 3) hits.push({ tier: 4, cc: city });
    }
  }
  // standalone upper-case "US"/"UK" tokens
  for (const m of rawText.matchAll(/\b(US|UK|USA|UAE)\b/g)) hits.push({ tier: 1, cc: m[1] === "UK" ? "GB" : m[1] === "UAE" ? "AE" : "US" });
  return hits;
}

/** Parse one location string. */
export function parseLocation(raw: string): LocationResult {
  const f = fold(raw);
  const remote = REMOTE_RE.test(f);
  const hybrid = HYBRID_RE.test(f);
  const onsite = ONSITE_RE.test(f);
  const regions = new Set<Region>();
  const extraCountries: string[] = [];
  for (const [re, rs, ccs] of REGION_WORDS) {
    if (re.test(f)) {
      for (const r of rs) regions.add(r);
      extraCountries.push(...ccs);
    }
  }

  const parts = raw.split(/[,;|/()•·\n]+|\s+[-–—]\s+|\s+or\s+|\s+and\s+|\s*&\s*/);
  let hits: Hit[] = [];
  const deferred: string[] = [];
  for (const p of parts) {
    const tp = p.trim();
    if (/^[A-Z]{2}$/.test(tp)) {
      deferred.push(tp);
      continue;
    }
    const h = lookupPart(p);
    if (h) hits.push(h);
  }
  for (const tok of deferred) {
    const low = tok.toLowerCase();
    const isState = !!US_STATES[low];
    const isProv = !!CA_PROVINCES[low];
    const isIso = ISO2.has(tok) || tok === "UK";
    const cities = hits.filter((h) => h.tier >= 3).map((h) => h.cc);
    if (isState && isIso) {
      if (cities.includes(tok)) hits.push({ tier: 1, cc: tok });
      else if (cities.includes("US")) hits.push({ tier: 2, cc: "US" });
      else if (low === "ca" && cities.includes("CA")) hits.push({ tier: 2, cc: "CA" });
      else if (low === "in") {
        // "Clarksville, IN" and "Nappanee, IN, United States" are Indiana: Indian postings name a
        // city, a state or "India". Only a bare "IN" with nothing else, or one beside India, stays India.
        const indian = hits.some((h) => h.cc === "IN");
        const others = parts.filter((p) => p.trim() && p.trim() !== tok && !REMOTE_RE.test(fold(p))).length;
        hits.push(indian || others === 0 ? { tier: 1, cc: "IN" } : { tier: 2, cc: "US" });
      } else if (low === "de" || low === "nl") hits.push({ tier: 1, cc: tok });
      else hits.push({ tier: 2, cc: "US" });
    } else if (isProv && isIso) {
      if (cities.includes("CA") && !cities.includes(tok)) hits.push({ tier: 2, cc: "CA" });
      else hits.push({ tier: 1, cc: tok });
    } else {
      const h = lookupPart(tok);
      if (h) hits.push(h);
    }
  }
  if (!hits.length) hits = ngramScan(f, raw);

  let countries: string[] = [];
  if (hits.length) {
    // Georgia (US state) vs Georgia (country)
    if (hits.some((h) => h.cc === "GE") && hits.some((h) => h.tier === 2 && h.cc === "US") && /\bgeorgia\b/.test(f))
      hits = hits.filter((h) => !(h.tier === 2 && h.cc === "US"));
    const best = Math.min(...hits.map((h) => h.tier));
    // Keep all top-tier countries; also keep lower-tier hits that don't conflict (multi-location strings).
    const top = new Set(hits.filter((h) => h.tier === best).map((h) => h.cc));
    countries = [...top];
    if (top.size === 1 && parts.length > 3) {
      // "London, Berlin, Paris" style lists: include other cities' countries
      for (const h of hits) if (h.tier === 4 && !top.has(h.cc) && best === 4) countries.push(h.cc);
    }
  }
  for (const c of extraCountries) if (!countries.includes(c)) countries.push(c);
  // Region keywords like "Europe" shouldn't drag in countries; countries already map to regions.
  return { countries, regions: [...regions], remote, hybrid, onsite };
}

export interface ParsedLocations {
  countries: string[];
  regions: Region[];
  remote: boolean;
  hybrid: boolean;
}

/** Combine several location strings (+ structured ISO2 / country-name hints). */
export function parseLocations(locs: string[], countryHints: string[] = []): ParsedLocations {
  const countries: string[] = [];
  const extraRegions = new Set<Region>();
  let remoteAny = false;
  let allRemote = locs.length > 0;
  let hybrid = false;
  const add = (c: string) => {
    if (c && ISO2.has(c) && !countries.includes(c)) countries.push(c);
  };
  for (const h of countryHints) {
    if (!h) continue;
    const t = h.trim();
    if (/^[A-Za-z]{2}$/.test(t)) add(t.toUpperCase() === "UK" ? "GB" : t.toUpperCase());
    else {
      const c = COUNTRY.get(key(t));
      if (c) add(c);
    }
  }
  for (const l of locs) {
    if (!l) continue;
    const r = parseLocation(l);
    r.countries.forEach(add);
    r.regions.forEach((x) => extraRegions.add(x));
    if (r.remote) remoteAny = true;
    else allRemote = false;
    if (r.hybrid) hybrid = true;
  }
  const regions = new Set<Region>();
  for (const c of countries) {
    const rg = REGION_OF[c];
    if (rg) regions.add(rg);
  }
  const remote = remoteAny;
  if (remote && !countries.length) {
    if (extraRegions.size) extraRegions.forEach((r) => regions.add(r));
    else regions.add("remote_global");
  } else if (!countries.length) {
    extraRegions.forEach((r) => regions.add(r));
  }
  if (regions.has("remote_global") && regions.size > 1) regions.delete("remote_global");
  void allRemote;
  return { countries: countries.slice(0, 12), regions: [...regions], remote, hybrid };
}

export function workMode(p: { remote: boolean; hybrid: boolean }, structured?: WorkMode | null): WorkMode {
  if (structured) return structured;
  if (p.hybrid) return "hybrid";
  if (p.remote) return "remote";
  return "onsite";
}

/** Map a free-form workplace string from an ATS to WorkMode. */
export function structuredMode(v: unknown): WorkMode | null {
  if (typeof v !== "string") return null;
  const s = v.toLowerCase();
  if (/remote/.test(s)) return "remote";
  if (/hybrid/.test(s)) return "hybrid";
  if (/on-?site|office|in.?person/.test(s)) return "onsite";
  return null;
}

/**
 * Re-check a job parsed by an older crawl: "Clarksville, IN" used to be read as India. When the shown
 * location now parses as the US and not India, swap India for the US in its countries and regions.
 * Lets a deploy that reuses the last crawl pick up the fix without crawling again.
 */
export function correctIndiana<T extends { l: string; co: string[]; r: Region[] }>(job: T): T {
  if (!job.co.includes("IN") || !/,\s*IN\b/.test(job.l)) return job;
  const now = parseLocation(job.l).countries;
  if (now.includes("IN") || !now.includes("US")) return job;
  const co = job.co.filter((c) => c !== "IN");
  if (!co.includes("US")) co.push("US");
  const keep = new Set(co.map((c) => REGION_OF[c]).filter(Boolean));
  const r = job.r.filter((x) => x !== REGION_OF.IN || keep.has(x));
  if (REGION_OF.US && !r.includes(REGION_OF.US)) r.push(REGION_OF.US);
  return { ...job, co, r };
}
