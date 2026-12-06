/**
 * Turns a Resume into a simple document model (header, summary, sections of items) that every
 * output shares: the on-screen preview, the PDF, the print view and the plain-text copy. One model
 * means the PDF reads exactly like the preview, in the same order.
 */
import { DEFAULT_TITLES, type Resume, type ResumeSettings, type SectionKey } from "./schema";

export interface DocItem {
  /** bold first line, e.g. a job title or school */
  title: string;
  /** right side of the first line, e.g. dates */
  titleRight: string;
  /** second line, e.g. company or degree */
  sub: string;
  /** right side of the second line, e.g. location */
  subRight: string;
  /** a plain paragraph under the lines */
  text: string;
  bullets: string[];
}

/** one-line items such as "Programming: Python, SQL" */
export interface DocLine {
  label: string;
  text: string;
}

export interface DocSection {
  key: SectionKey;
  title: string;
  items: DocItem[];
  lines: DocLine[];
}

export interface ResumeDoc {
  name: string;
  label: string;
  contact: string[];
  summary: string;
  sections: DocSection[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2024-06" -> "Jun 2024", "2024" -> "2024" */
export function formatDate(d: string): string {
  const m = d.match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return "";
  if (!m[2]) return m[1];
  const mi = Number(m[2]) - 1;
  return mi >= 0 && mi < 12 ? `${MONTHS[mi]} ${m[1]}` : m[1];
}

function isFuture(d: string, now: Date): boolean {
  const m = d.match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = m[2] ? Number(m[2]) - 1 : 11;
  return y > now.getFullYear() || (y === now.getFullYear() && mo > now.getMonth());
}

/** "Jun 2024 – Aug 2024", "Jun 2024 – Present"; for education a future end reads "Expected May 2026". */
export function formatRange(start: string, end: string, opts: { education?: boolean; now?: Date } = {}): string {
  const s = formatDate(start);
  const e = formatDate(end);
  const now = opts.now ?? new Date();
  if (opts.education) {
    if (e && isFuture(end, now)) return s ? `${s} – Expected ${e}` : `Expected ${e}`;
    if (s && e) return `${s} – ${e}`;
    return e || s;
  }
  if (s && e) return s === e ? s : `${s} – ${e}`;
  if (s) return `${s} – Present`;
  return e;
}

/** "https://www.linkedin.com/in/alex/" -> "linkedin.com/in/alex" */
export function displayUrl(u: string): string {
  return u.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
}

/** Make a link usable as a href (adds https:// when missing). */
export function hrefFor(u: string): string {
  const t = u.trim();
  if (!t) return "";
  if (/^mailto:|^tel:|^https?:\/\//i.test(t)) return t;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return `mailto:${t}`;
  return `https://${t}`;
}

const t = (s: string) => s.trim();
const nonEmpty = (l: string[]) => l.map(t).filter(Boolean);
const joinNonEmpty = (parts: string[], sep: string) => parts.map(t).filter(Boolean).join(sep);

export function contactParts(r: Resume): string[] {
  const b = r.basics;
  const place = joinNonEmpty([b.location.city, b.location.region], ", ");
  const links = b.profiles.map((p) => (p.url.trim() ? displayUrl(p.url) : p.username.trim() && p.network.trim() ? `${p.network.trim()}: ${p.username.trim()}` : ""));
  return nonEmpty([place, b.email, b.phone, ...links, b.url ? displayUrl(b.url) : ""]);
}

export function sectionTitle(key: SectionKey, settings: Pick<ResumeSettings, "titles">): string {
  return settings.titles[key]?.trim() || DEFAULT_TITLES[key];
}

const emptyItem = (): DocItem => ({ title: "", titleRight: "", sub: "", subRight: "", text: "", bullets: [] });
const hasContent = (i: DocItem) => Boolean(i.title || i.sub || i.text || i.bullets.length);

export function buildDoc(r: Resume, settings: Pick<ResumeSettings, "order" | "titles">, now = new Date()): ResumeDoc {
  const sections: DocSection[] = [];
  for (const key of settings.order) {
    const s: DocSection = { key, title: sectionTitle(key, settings), items: [], lines: [] };
    switch (key) {
      case "education":
        for (const e of r.education) {
          const degree = joinNonEmpty([e.studyType, e.area], " in ");
          s.items.push({
            ...emptyItem(),
            title: t(e.institution),
            titleRight: formatRange(e.startDate, e.endDate, { education: true, now }),
            sub: joinNonEmpty([degree, e.score], ", "),
            subRight: t(e.location),
            text: nonEmpty(e.courses).length ? `Relevant coursework: ${nonEmpty(e.courses).join(", ")}` : "",
          });
        }
        break;
      case "work":
        for (const w of r.work)
          s.items.push({
            ...emptyItem(),
            title: t(w.position) || t(w.name),
            titleRight: formatRange(w.startDate, w.endDate, { now }),
            sub: t(w.position) ? t(w.name) : "",
            subRight: t(w.location),
            text: t(w.summary),
            bullets: nonEmpty(w.highlights),
          });
        break;
      case "projects":
        for (const p of r.projects)
          s.items.push({
            ...emptyItem(),
            title: t(p.name),
            titleRight: formatRange(p.startDate, p.endDate, { now }),
            sub: nonEmpty(p.keywords).join(", "),
            subRight: p.url ? displayUrl(p.url) : "",
            text: t(p.description),
            bullets: nonEmpty(p.highlights),
          });
        break;
      case "volunteer":
        for (const v of r.volunteer)
          s.items.push({
            ...emptyItem(),
            title: t(v.position) || t(v.organization),
            titleRight: formatRange(v.startDate, v.endDate, { now }),
            sub: t(v.position) ? t(v.organization) : "",
            subRight: v.url ? displayUrl(v.url) : "",
            text: t(v.summary),
            bullets: nonEmpty(v.highlights),
          });
        break;
      case "awards":
        for (const a of r.awards)
          s.items.push({ ...emptyItem(), title: t(a.title), titleRight: a.date ? formatDate(a.date) : "", sub: t(a.awarder), text: t(a.summary) });
        break;
      case "certificates":
        for (const c of r.certificates)
          s.items.push({ ...emptyItem(), title: t(c.name), titleRight: c.date ? formatDate(c.date) : "", sub: t(c.issuer), subRight: c.url ? displayUrl(c.url) : "" });
        break;
      case "skills":
        for (const k of r.skills) {
          const list = nonEmpty(k.keywords).join(", ");
          const label = t(k.name);
          if (label || list) s.lines.push({ label: label && list ? label : "", text: list || joinNonEmpty([label, k.level], " – ") });
        }
        break;
      case "languages": {
        const langs = r.languages.map((l) => (t(l.language) ? (t(l.fluency) ? `${t(l.language)} (${t(l.fluency)})` : t(l.language)) : "")).filter(Boolean);
        if (langs.length) s.lines.push({ label: "", text: langs.join(", ") });
        break;
      }
    }
    s.items = s.items.filter(hasContent);
    if (s.items.length || s.lines.length) sections.push(s);
  }
  return { name: t(r.basics.name), label: t(r.basics.label), contact: contactParts(r), summary: t(r.basics.summary), sections };
}

/** The resume as plain text: what an applicant tracking system should read, in the same order. */
export function docToPlainText(doc: ResumeDoc): string {
  const out: string[] = [];
  if (doc.name) out.push(doc.name);
  if (doc.label) out.push(doc.label);
  if (doc.contact.length) out.push(doc.contact.join(" | "));
  if (doc.summary) out.push("", "SUMMARY", doc.summary);
  for (const s of doc.sections) {
    out.push("", s.title.toUpperCase());
    for (const i of s.items) {
      out.push(joinNonEmpty([i.title, i.titleRight], " | "));
      const sub = joinNonEmpty([i.sub, i.subRight], " | ");
      if (sub) out.push(sub);
      if (i.text) out.push(i.text);
      for (const b of i.bullets) out.push(`- ${b}`);
    }
    for (const l of s.lines) out.push(l.label ? `${l.label}: ${l.text}` : l.text);
  }
  return out.join("\n").trim() + "\n";
}
