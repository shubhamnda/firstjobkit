/**
 * Application tracker storage.
 *
 * The tracker keeps an array of `Application` (see ./types) as JSON in localStorage under
 * "firstjobkit:tracker:v1" (the tracker page reads it with useLocalStorage("tracker:v1", [])).
 *
 * Other pages (the job search) can add a job without the tracker page being mounted:
 *
 *   import { addToTracker } from "@/lib/tools/tracker/store";
 *
 *   addToTracker(job: {
 *     company: string;            // required
 *     role: string;               // required (the job title)
 *     url?: string;               // link to the posting
 *     location?: string;          // "Berlin, Germany", "Remote (EU)"
 *     source?: SourceId | string; // default "career-page"; also accepts "career page", "Job board", ...
 *     stage?: StageId;            // default "saved"
 *     notes?: string;
 *     tags?: string[];
 *   }): AddToTrackerResult
 *
 *   AddToTrackerResult =
 *     | { status: "added"; id: string }      // stored, stage "saved"
 *     | { status: "duplicate"; id: string }  // same company + role already tracked; nothing written
 *     | { status: "invalid" }                // company or role missing
 *     | { status: "unavailable" }            // localStorage blocked or full (private mode, quota)
 *
 *   isInTracker(company, role): boolean       // for a "Saved" state on a job card
 *
 * Call these from event handlers or effects only (they touch window.localStorage).
 * After a successful add, a "firstjobkit:tracker-change" event is dispatched on window.
 */
import { isISODate, todayISO } from "./dates";
import {
  type Application,
  type SourceId,
  type StageId,
  isStageId,
  toSourceId,
  toStageId,
} from "./types";

/** key for useLocalStorage (which adds the "firstjobkit:" prefix) */
export const TRACKER_KEY = "tracker:v1";
/** the full localStorage key */
export const TRACKER_STORAGE_KEY = `firstjobkit:${TRACKER_KEY}`;
export const TRACKER_CHANGE_EVENT = "firstjobkit:tracker-change";

export interface TrackerJobInput {
  company: string;
  role: string;
  url?: string;
  location?: string;
  source?: SourceId | string;
  stage?: StageId;
  notes?: string;
  tags?: string[];
}

export type AddToTrackerResult =
  | { status: "added"; id: string }
  | { status: "duplicate"; id: string }
  | { status: "invalid" }
  | { status: "unavailable" };

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** A complete application from a partial one, with timestamps and a first history entry. */
export function createApplication(p: Partial<Application> & { company: string; role: string }, today = todayISO()): Application {
  const now = new Date().toISOString();
  const stage: StageId = p.stage && isStageId(p.stage) ? p.stage : "saved";
  const dateApplied = p.dateApplied ?? (stage !== "saved" ? today : "");
  return {
    id: p.id || newId(),
    company: p.company.trim(),
    role: p.role.trim(),
    location: (p.location ?? "").trim(),
    url: cleanUrl(p.url ?? ""),
    stage,
    dateApplied,
    source: p.source ?? "",
    salary: p.salary ?? "",
    contact: p.contact ?? "",
    nextStep: p.nextStep ?? "",
    nextStepDue: p.nextStepDue ?? "",
    notes: p.notes ?? "",
    resumeVersion: p.resumeVersion ?? "",
    tags: p.tags ?? [],
    history: p.history && p.history.length ? p.history : [{ stage, date: dateApplied || today }],
    createdAt: p.createdAt || now,
    updatedAt: p.updatedAt || now,
    ...(p.example ? { example: true } : {}),
  };
}

/** Move to a new stage, recording it in the history and filling the applied date on first apply. */
export function moveStage(app: Application, stage: StageId, today = todayISO()): Application {
  if (app.stage === stage) return app;
  const dateApplied = !app.dateApplied && stage !== "saved" ? today : app.dateApplied;
  return {
    ...app,
    stage,
    dateApplied,
    history: [...app.history, { stage, date: today }],
    updatedAt: new Date().toISOString(),
  };
}

/** Accept http(s) links only; add https:// to a bare domain. Anything else is dropped. */
export function cleanUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
}

/** Two applications are the same job when company and role match, ignoring case, spaces and punctuation. */
export function duplicateKey(company: string, role: string): string {
  const n = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\b(inc|ltd|llc|gmbh|pvt|private|limited|plc|co)\b\.?/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return `${n(company)}|${n(role)}`;
}

export function findDuplicate(apps: Application[], company: string, role: string, exceptId?: string): Application | undefined {
  if (!company.trim() || !role.trim()) return undefined;
  const k = duplicateKey(company, role);
  return apps.find((a) => a.id !== exceptId && duplicateKey(a.company, a.role) === k);
}

const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.slice(0, max) : typeof v === "number" ? String(v) : "");

/**
 * Turn anything (a stored row, an imported JSON object) into a valid Application, or null when it
 * has no company and no role. Unknown fields are dropped; bad values fall back to safe defaults.
 */
export function normalizeApplication(raw: unknown): Application | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const company = str(r.company, 200).trim();
  const role = str(r.role, 200).trim();
  if (!company && !role) return null;
  const stage = toStageId(r.stage) ?? "saved";
  const tags = Array.isArray(r.tags)
    ? r.tags.map((t) => str(t, 40).trim()).filter(Boolean)
    : typeof r.tags === "string"
      ? splitTags(r.tags)
      : [];
  const history = Array.isArray(r.history)
    ? r.history
        .map((h) => {
          if (!h || typeof h !== "object") return null;
          const e = h as Record<string, unknown>;
          const s = toStageId(e.stage);
          return s && isISODate(e.date) ? { stage: s, date: e.date } : null;
        })
        .filter((h): h is { stage: StageId; date: string } => h !== null)
    : [];
  const date = (v: unknown) => (isISODate(v) ? v : "");
  const iso = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : "");
  const dateApplied = date(r.dateApplied);
  const created = iso(r.createdAt) || new Date().toISOString();
  if (!history.length) history.push({ stage, date: dateApplied || created.slice(0, 10) });
  else if (history[history.length - 1].stage !== stage) history.push({ stage, date: created.slice(0, 10) });
  return {
    id: str(r.id, 80).trim() || newId(),
    company: company || "Unknown company",
    role: role || "Unknown role",
    location: str(r.location, 200),
    url: cleanUrl(str(r.url, 2000)),
    stage,
    dateApplied,
    source: toSourceId(r.source),
    salary: str(r.salary, 120),
    contact: str(r.contact, 200),
    nextStep: str(r.nextStep, 300),
    nextStepDue: date(r.nextStepDue),
    notes: str(r.notes, 5000),
    resumeVersion: str(r.resumeVersion, 120),
    tags,
    history,
    createdAt: created,
    updatedAt: iso(r.updatedAt) || created,
    ...(r.example === true ? { example: true } : {}),
  };
}

export function splitTags(s: string): string[] {
  const seen = new Set<string>();
  return s
    .split(/[,;|]/)
    .map((t) => t.trim().slice(0, 40))
    .filter((t) => {
      const k = t.toLowerCase();
      if (!t || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

/** Read the stored list. Returns [] when empty, unreadable or outside the browser. */
export function readTracker(): Application[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TRACKER_STORAGE_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.map(normalizeApplication).filter((a): a is Application => a !== null);
  } catch {
    return [];
  }
}

function writeTracker(apps: Application[]): boolean {
  try {
    window.localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(apps));
    return true;
  } catch {
    return false;
  }
}

export function isInTracker(company: string, role: string): boolean {
  return !!findDuplicate(readTracker(), company, role);
}

export function addToTracker(job: TrackerJobInput): AddToTrackerResult {
  if (typeof window === "undefined") return { status: "unavailable" };
  const company = (job.company ?? "").trim();
  const role = (job.role ?? "").trim();
  if (!company || !role) return { status: "invalid" };
  const apps = readTracker();
  const dup = findDuplicate(apps, company, role);
  if (dup) return { status: "duplicate", id: dup.id };
  const app = createApplication({
    company,
    role,
    url: job.url,
    location: job.location,
    source: toSourceId(job.source ?? "career-page") || "career-page",
    stage: job.stage && isStageId(job.stage) ? job.stage : "saved",
    notes: job.notes,
    tags: job.tags ? job.tags.map((t) => t.trim()).filter(Boolean) : [],
  });
  if (!writeTracker([...apps, app])) return { status: "unavailable" };
  try {
    window.dispatchEvent(new CustomEvent(TRACKER_CHANGE_EVENT, { detail: { id: app.id } }));
  } catch {
    /* old browsers without CustomEvent: the data is stored anyway */
  }
  return { status: "added", id: app.id };
}

export { todayISO };
