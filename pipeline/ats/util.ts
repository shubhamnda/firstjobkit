/** Small helpers shared by the ATS fetchers and the public feeds. */
import type { WorkMode } from "../../src/lib/jobs/schema";
import { fold } from "../lib/text";

export type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const enc = encodeURIComponent;
export const str = (v: unknown): string => (typeof v === "string" ? v : v === null || v === undefined ? "" : String(v));
export const arr = (v: unknown): J[] => (Array.isArray(v) ? (v as J[]) : []);

/** Unique, non-empty strings in first-seen order. */
export function uniq(xs: (string | null | undefined)[]): string[] {
  const out: string[] = [];
  for (const x of xs) if (x && !out.some((o) => o.toLowerCase() === x.toLowerCase())) out.push(x);
  return out;
}

/** "Acme GmbH & Co. KG" -> "acme-gmbh-co-kg" (feeds use this as companySlug). */
export function slugify(s: string): string {
  return fold(s)
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "unknown";
}

/**
 * "Posted Today" / "Posted Yesterday" / "Posted 3 Days Ago" / "Posted 30+ Days Ago" (Workday) -> YYYY-MM-DD.
 * "30+" becomes 31 days so the posting still counts as older than 30 days.
 */
export function postedAgo(s: string | null | undefined, now: Date = new Date()): string | null {
  if (!s) return null;
  const t = s.toLowerCase();
  let days: number | null = null;
  if (/\btoday\b|\bjust posted\b|\bhours? ago\b|\bminutes? ago\b/.test(t)) days = 0;
  else if (/\byesterday\b/.test(t)) days = 1;
  else {
    const m = t.match(/(\d+)\s*(\+)?\s*(day|week|month)s?\s+ago/);
    if (m) days = Number(m[1]) * (m[3] === "week" ? 7 : m[3] === "month" ? 30 : 1) + (m[2] ? 1 : 0);
  }
  if (days === null) return null;
  return new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10);
}

/** REMOTE / ON_SITE / HYBRID style codes (Rippling, Oracle) and free text -> WorkMode. */
export function modeOf(v: unknown): WorkMode | null {
  const s = str(v).toLowerCase().replace(/[_-]+/g, " ");
  if (!s) return null;
  if (/remote|telecommut|work from home|fully/.test(s)) return "remote";
  if (/hybrid|flexible/.test(s)) return "hybrid";
  if (/on ?site|office|in person/.test(s)) return "onsite";
  return null;
}

/**
 * Extract a JSON array/object literal that follows `marker` in an HTML page
 * (e.g. `COMPANY_POSITIONS_DATA = [...]`). Bracket-matches with string awareness.
 */
export function jsonAfter<T = unknown>(html: string, marker: string | RegExp): T | null {
  const m = typeof marker === "string" ? { index: html.indexOf(marker), len: marker.length } : (() => {
    const r = html.match(marker);
    return r ? { index: r.index ?? -1, len: r[0].length } : { index: -1, len: 0 };
  })();
  if (m.index < 0) return null;
  let i = m.index + m.len;
  while (i < html.length && html[i] !== "[" && html[i] !== "{") {
    if (!/[\s=:]/.test(html[i])) return null;
    i++;
  }
  const open = html[i];
  const close = open === "[" ? "]" : "}";
  let depth = 0;
  let inStr: string | null = null;
  for (let j = i; j < html.length; j++) {
    const ch = html[j];
    if (inStr) {
      if (ch === "\\") j++;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") {
      depth--;
      if (depth === 0) {
        if (ch !== close) return null;
        try {
          return JSON.parse(html.slice(i, j + 1)) as T;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

/** The schema.org JobPosting object embedded in a posting page (JSON-LD), if any. */
export function jobPostingLd(html: string): J | null {
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let d: unknown;
    try {
      d = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    const items = Array.isArray(d) ? d : (d as J)?.["@graph"] ? (d as J)["@graph"] : [d];
    for (const it of items as J[]) if (it && /JobPosting/.test(str(it["@type"]))) return it;
  }
  return null;
}
