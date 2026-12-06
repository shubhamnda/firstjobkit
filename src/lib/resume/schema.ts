/**
 * The resume data model, shared by the resume builder and any tool that reads a resume.
 * It follows JSON Resume (https://jsonresume.org/schema, v1.0.0) so files move between FirstJobKit,
 * Reactive Resume, RenderCV converters and other JSON Resume tools. Inside the app every entry carries
 * an `id` (for stable React keys); `toJsonResume` strips it again.
 * Dates are JSON Resume dates: "YYYY", "YYYY-MM" or "YYYY-MM-DD". An empty end date means "present".
 */

export interface Profile {
  id: string;
  network: string;
  username: string;
  url: string;
}

export interface Basics {
  name: string;
  /** a one-line headline, e.g. "Computer science student" */
  label: string;
  email: string;
  phone: string;
  /** personal website or portfolio */
  url: string;
  summary: string;
  location: { city: string; region: string; countryCode: string };
  profiles: Profile[];
}

export interface Education {
  id: string;
  institution: string;
  area: string;
  studyType: string;
  /** not in JSON Resume v1 for education, but allowed as an extra property */
  location: string;
  startDate: string;
  endDate: string;
  score: string;
  courses: string[];
}

export interface Work {
  id: string;
  name: string;
  position: string;
  location: string;
  url: string;
  startDate: string;
  endDate: string;
  summary: string;
  highlights: string[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  url: string;
  keywords: string[];
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface Skill {
  id: string;
  name: string;
  level: string;
  keywords: string[];
}

export interface Award {
  id: string;
  title: string;
  awarder: string;
  date: string;
  summary: string;
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url: string;
}

export interface Volunteer {
  id: string;
  organization: string;
  position: string;
  url: string;
  startDate: string;
  endDate: string;
  summary: string;
  highlights: string[];
}

export interface Language {
  id: string;
  language: string;
  fluency: string;
}

export interface Resume {
  basics: Basics;
  education: Education[];
  work: Work[];
  projects: Project[];
  skills: Skill[];
  awards: Award[];
  certificates: Certificate[];
  volunteer: Volunteer[];
  languages: Language[];
  /** JSON Resume sections this app does not edit (publications, interests, references, ...): kept for export */
  extra: Record<string, unknown>;
}

/** The orderable sections (the summary always sits under the header). */
export type SectionKey = "education" | "work" | "projects" | "skills" | "awards" | "certificates" | "volunteer" | "languages";
export type EntryOf<K extends SectionKey> = Resume[K][number];

export const SECTION_KEYS: SectionKey[] = ["education", "work", "projects", "skills", "awards", "certificates", "volunteer", "languages"];

/** Default headings: plain, standard words an applicant tracking system recognises. */
export const DEFAULT_TITLES: Record<SectionKey, string> = {
  education: "Education",
  work: "Experience",
  projects: "Projects",
  skills: "Skills",
  awards: "Achievements",
  certificates: "Certifications",
  volunteer: "Leadership and volunteering",
  languages: "Languages",
};

/** A student's strongest material first: education, then experience and projects, then skills. */
export const FRESHER_ORDER: SectionKey[] = ["education", "work", "projects", "skills", "awards", "certificates", "volunteer", "languages"];

export type TemplateId = "classic" | "compact" | "modern";
export type PaperSize = "A4" | "LETTER";
export type FontChoice = "sans" | "serif";

export interface ResumeSettings {
  template: TemplateId;
  paper: PaperSize;
  font: FontChoice;
  order: SectionKey[];
  titles: Partial<Record<SectionKey, string>>;
  region: string;
}

export const DEFAULT_SETTINGS: ResumeSettings = {
  template: "classic",
  paper: "A4",
  font: "sans",
  order: FRESHER_ORDER,
  titles: {},
  region: "global",
};

/* ------------------------------------------------------------------ ids and empty values */

export function newId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().slice(0, 12);
  } catch {
    /* insecure context: fall through */
  }
  return Math.random().toString(36).slice(2, 14);
}

export function emptyResume(): Resume {
  return {
    basics: {
      name: "",
      label: "",
      email: "",
      phone: "",
      url: "",
      summary: "",
      location: { city: "", region: "", countryCode: "" },
      profiles: [
        { id: "p-linkedin", network: "LinkedIn", username: "", url: "" },
        { id: "p-github", network: "GitHub", username: "", url: "" },
      ],
    },
    education: [],
    work: [],
    projects: [],
    skills: [],
    awards: [],
    certificates: [],
    volunteer: [],
    languages: [],
    extra: {},
  };
}

export function emptyEntry<K extends SectionKey>(key: K): EntryOf<K> {
  const id = newId();
  const entries: { [S in SectionKey]: EntryOf<S> } = {
    education: { id, institution: "", area: "", studyType: "", location: "", startDate: "", endDate: "", score: "", courses: [] },
    work: { id, name: "", position: "", location: "", url: "", startDate: "", endDate: "", summary: "", highlights: [""] },
    projects: { id, name: "", description: "", url: "", keywords: [], startDate: "", endDate: "", highlights: [""] },
    skills: { id, name: "", level: "", keywords: [] },
    awards: { id, title: "", awarder: "", date: "", summary: "" },
    certificates: { id, name: "", issuer: "", date: "", url: "" },
    volunteer: { id, organization: "", position: "", url: "", startDate: "", endDate: "", summary: "", highlights: [""] },
    languages: { id, language: "", fluency: "" },
  };
  return entries[key] as EntryOf<K>;
}

/* ------------------------------------------------------------------ import (JSON Resume -> app) */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => (isObj(x) ? str(x.name ?? x.title ?? "") : str(x))).filter((s) => s.trim() !== "") : [];
const objList = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);

/** Accepts dates like "2024", "2024-06", "2024-06-01", "2024-06-01T00:00:00Z"; keeps "YYYY-MM" at most. */
export function normaliseDate(v: unknown): string {
  const s = str(v).trim();
  const m = s.match(/^(\d{4})(?:-(\d{1,2}))?/);
  if (!m) return "";
  if (!m[2]) return m[1];
  const month = Math.min(12, Math.max(1, Number(m[2])));
  return `${m[1]}-${String(month).padStart(2, "0")}`;
}

const KNOWN_TOP = new Set(["$schema", "basics", "education", "work", "projects", "skills", "awards", "certificates", "volunteer", "languages", "meta"]);

/**
 * Read a JSON Resume document (or this app's own export) into the app model.
 * Throws an Error with a readable message when the input is not a resume.
 */
export function fromJsonResume(input: unknown): { resume: Resume; settings: Partial<ResumeSettings> } {
  if (!isObj(input)) throw new Error("This file is not a JSON Resume: it should be one JSON object.");
  const hasAny = ["basics", "work", "education", "projects", "skills"].some((k) => k in input);
  if (!hasAny) throw new Error("No resume sections found. Expected keys such as basics, work or education.");

  const b = isObj(input.basics) ? input.basics : {};
  const loc = isObj(b.location) ? b.location : {};
  const resume: Resume = {
    basics: {
      name: str(b.name),
      label: str(b.label),
      email: str(b.email),
      phone: str(b.phone),
      url: str(b.url ?? b.website),
      summary: str(b.summary),
      location: { city: str(loc.city), region: str(loc.region), countryCode: str(loc.countryCode) },
      profiles: objList(b.profiles).map((p) => ({ id: newId(), network: str(p.network), username: str(p.username), url: str(p.url) })),
    },
    education: objList(input.education).map((e) => ({
      id: newId(),
      institution: str(e.institution),
      area: str(e.area),
      studyType: str(e.studyType),
      location: str(e.location),
      startDate: normaliseDate(e.startDate),
      endDate: normaliseDate(e.endDate),
      score: str(e.score ?? e.gpa),
      courses: strList(e.courses),
    })),
    work: objList(input.work).map((w) => ({
      id: newId(),
      name: str(w.name ?? w.company),
      position: str(w.position),
      location: str(w.location),
      url: str(w.url ?? w.website),
      startDate: normaliseDate(w.startDate),
      endDate: normaliseDate(w.endDate),
      summary: str(w.summary ?? w.description),
      highlights: strList(w.highlights),
    })),
    projects: objList(input.projects).map((p) => ({
      id: newId(),
      name: str(p.name),
      description: str(p.description),
      url: str(p.url),
      keywords: strList(p.keywords),
      startDate: normaliseDate(p.startDate),
      endDate: normaliseDate(p.endDate),
      highlights: strList(p.highlights),
    })),
    skills: objList(input.skills).map((s) => ({ id: newId(), name: str(s.name), level: str(s.level), keywords: strList(s.keywords) })),
    awards: objList(input.awards).map((a) => ({ id: newId(), title: str(a.title), awarder: str(a.awarder), date: normaliseDate(a.date), summary: str(a.summary) })),
    certificates: objList(input.certificates).map((c) => ({ id: newId(), name: str(c.name), issuer: str(c.issuer), date: normaliseDate(c.date), url: str(c.url) })),
    volunteer: objList(input.volunteer).map((v) => ({
      id: newId(),
      organization: str(v.organization),
      position: str(v.position),
      url: str(v.url),
      startDate: normaliseDate(v.startDate),
      endDate: normaliseDate(v.endDate),
      summary: str(v.summary),
      highlights: strList(v.highlights),
    })),
    languages: objList(input.languages).map((l) => ({ id: newId(), language: str(l.language), fluency: str(l.fluency) })),
    extra: {},
  };
  for (const [k, v] of Object.entries(input)) if (!KNOWN_TOP.has(k)) resume.extra[k] = v;

  // our own settings ride along in meta.firstjobkit; other tools ignore them
  const settings: Partial<ResumeSettings> = {};
  const meta = isObj(input.meta) ? input.meta : {};
  const fr = isObj(meta.firstjobkit) ? meta.firstjobkit : null;
  if (fr) {
    if (fr.template === "classic" || fr.template === "compact" || fr.template === "modern") settings.template = fr.template;
    if (fr.paper === "A4" || fr.paper === "LETTER") settings.paper = fr.paper;
    if (fr.font === "sans" || fr.font === "serif") settings.font = fr.font;
    if (Array.isArray(fr.order)) settings.order = normaliseOrder(fr.order);
    if (isObj(fr.titles)) {
      const titles: Partial<Record<SectionKey, string>> = {};
      for (const k of SECTION_KEYS) if (typeof fr.titles[k] === "string") titles[k] = fr.titles[k] as string;
      settings.titles = titles;
    }
  }
  return { resume, settings };
}

/** Keep only known keys, once each, and append any that are missing. */
export function normaliseOrder(order: unknown[]): SectionKey[] {
  const seen = new Set<SectionKey>();
  for (const k of order) if (typeof k === "string" && (SECTION_KEYS as string[]).includes(k)) seen.add(k as SectionKey);
  for (const k of FRESHER_ORDER) seen.add(k);
  return [...seen];
}

/* ------------------------------------------------------------------ export (app -> JSON Resume) */

const clean = (s: string) => s.trim();
const cleanList = (l: string[]) => l.map(clean).filter(Boolean);
/** Drop empty strings and empty arrays so the exported file stays tidy. */
function prune<T extends Obj>(o: T): Partial<T> {
  const out: Obj = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === "" || v == null) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (isObj(v) && Object.keys(v).length === 0) continue;
    out[k] = v;
  }
  return out as Partial<T>;
}

export function toJsonResume(r: Resume, settings?: ResumeSettings): Obj {
  const b = r.basics;
  const doc: Obj = {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: prune({
      name: clean(b.name),
      label: clean(b.label),
      email: clean(b.email),
      phone: clean(b.phone),
      url: clean(b.url),
      summary: clean(b.summary),
      location: prune({ city: clean(b.location.city), region: clean(b.location.region), countryCode: clean(b.location.countryCode) }),
      profiles: b.profiles.filter((p) => p.url.trim() || p.username.trim()).map((p) => prune({ network: clean(p.network), username: clean(p.username), url: clean(p.url) })),
    }),
    education: r.education.map((e) =>
      prune({ institution: clean(e.institution), area: clean(e.area), studyType: clean(e.studyType), location: clean(e.location), startDate: normaliseDate(e.startDate), endDate: normaliseDate(e.endDate), score: clean(e.score), courses: cleanList(e.courses) }),
    ),
    work: r.work.map((w) =>
      prune({ name: clean(w.name), position: clean(w.position), location: clean(w.location), url: clean(w.url), startDate: normaliseDate(w.startDate), endDate: normaliseDate(w.endDate), summary: clean(w.summary), highlights: cleanList(w.highlights) }),
    ),
    projects: r.projects.map((p) =>
      prune({ name: clean(p.name), description: clean(p.description), url: clean(p.url), keywords: cleanList(p.keywords), startDate: normaliseDate(p.startDate), endDate: normaliseDate(p.endDate), highlights: cleanList(p.highlights) }),
    ),
    skills: r.skills.map((s) => prune({ name: clean(s.name), level: clean(s.level), keywords: cleanList(s.keywords) })),
    awards: r.awards.map((a) => prune({ title: clean(a.title), awarder: clean(a.awarder), date: normaliseDate(a.date), summary: clean(a.summary) })),
    certificates: r.certificates.map((c) => prune({ name: clean(c.name), issuer: clean(c.issuer), date: normaliseDate(c.date), url: clean(c.url) })),
    volunteer: r.volunteer.map((v) =>
      prune({ organization: clean(v.organization), position: clean(v.position), url: clean(v.url), startDate: normaliseDate(v.startDate), endDate: normaliseDate(v.endDate), summary: clean(v.summary), highlights: cleanList(v.highlights) }),
    ),
    languages: r.languages.map((l) => prune({ language: clean(l.language), fluency: clean(l.fluency) })),
    ...r.extra,
  };
  const meta: Obj = { version: "v1.0.0", lastModified: new Date().toISOString().slice(0, 19) };
  if (settings) meta.firstjobkit = { template: settings.template, paper: settings.paper, font: settings.font, order: settings.order, titles: settings.titles };
  doc.meta = meta;
  return doc;
}

/** Repair data loaded from localStorage (older versions, hand edits) into the current shape. */
export function repairResume(v: unknown): Resume {
  if (!isObj(v) || !isObj(v.basics)) return emptyResume();
  try {
    const { resume } = fromJsonResume(v);
    // keep stored ids where present, so open editors do not jump
    const keepIds = <T extends { id: string }>(next: T[], prev: unknown): T[] => {
      const p = objList(prev);
      return next.map((e, i) => (typeof p[i]?.id === "string" ? { ...e, id: p[i].id as string } : e));
    };
    for (const k of SECTION_KEYS) (resume[k] as { id: string }[]) = keepIds(resume[k] as { id: string }[], v[k]);
    resume.basics.profiles = keepIds(resume.basics.profiles, (v.basics as Obj).profiles);
    resume.extra = isObj(v.extra) ? v.extra : {};
    // stored highlights may contain an empty last row the user is typing in: keep them as they were
    for (const k of ["work", "projects", "volunteer"] as const) {
      const prev = objList(v[k]);
      resume[k].forEach((e, i) => {
        if (Array.isArray(prev[i]?.highlights)) e.highlights = (prev[i].highlights as unknown[]).map(str);
      });
    }
    return resume;
  } catch {
    return emptyResume();
  }
}

export function repairSettings(v: unknown): ResumeSettings {
  if (!isObj(v)) return DEFAULT_SETTINGS;
  const s = { ...DEFAULT_SETTINGS };
  if (v.template === "classic" || v.template === "compact" || v.template === "modern") s.template = v.template;
  if (v.paper === "A4" || v.paper === "LETTER") s.paper = v.paper;
  if (v.font === "sans" || v.font === "serif") s.font = v.font;
  if (Array.isArray(v.order)) s.order = normaliseOrder(v.order);
  if (isObj(v.titles)) {
    const titles: Partial<Record<SectionKey, string>> = {};
    for (const k of SECTION_KEYS) if (typeof v.titles[k] === "string") titles[k] = v.titles[k] as string;
    s.titles = titles;
  }
  if (typeof v.region === "string") s.region = v.region;
  return s;
}
