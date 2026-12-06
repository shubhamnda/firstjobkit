/** Application tracker data model. Plain data, safe to JSON-encode and to store in localStorage. */

export const STAGES = [
  { id: "saved", name: "Saved", short: "Saved" },
  { id: "applied", name: "Applied", short: "Applied" },
  { id: "assessment", name: "Online test / Assessment", short: "Assessment" },
  { id: "interviewing", name: "Interviewing", short: "Interviewing" },
  { id: "offer", name: "Offer", short: "Offer" },
  { id: "rejected", name: "Rejected", short: "Rejected" },
  { id: "withdrawn", name: "Withdrawn", short: "Withdrawn" },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

export const SOURCES = [
  { id: "job-board", name: "Job board" },
  { id: "referral", name: "Referral" },
  { id: "career-page", name: "Career page" },
  { id: "campus", name: "Campus / college" },
  { id: "other", name: "Other" },
] as const;

export type SourceId = (typeof SOURCES)[number]["id"];

export interface StageEvent {
  stage: StageId;
  /** YYYY-MM-DD */
  date: string;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  location: string;
  url: string;
  stage: StageId;
  /** YYYY-MM-DD or "" */
  dateApplied: string;
  source: SourceId | "";
  /** free text so any currency and period works: "£32,000", "₹40,000 / month" */
  salary: string;
  contact: string;
  nextStep: string;
  /** YYYY-MM-DD or "" */
  nextStepDue: string;
  notes: string;
  resumeVersion: string;
  tags: string[];
  /** every stage this application has been in, oldest first; used for honest stats */
  history: StageEvent[];
  /** ISO date-time */
  createdAt: string;
  /** ISO date-time */
  updatedAt: string;
  /** true for the "Try an example" rows, so they can be removed in one go */
  example?: boolean;
}

export const stageName = (id: StageId | string) => STAGES.find((s) => s.id === id)?.name ?? id;
export const sourceName = (id: SourceId | string) => SOURCES.find((s) => s.id === id)?.name ?? "";

export function isStageId(v: unknown): v is StageId {
  return typeof v === "string" && STAGES.some((s) => s.id === v);
}

/** Accepts an id ("career-page"), a name ("Career page") or loose text ("career page", "campus"). */
export function toSourceId(v: unknown): SourceId | "" {
  if (typeof v !== "string") return "";
  const k = v.trim().toLowerCase();
  if (!k) return "";
  const hit = SOURCES.find((s) => s.id === k || s.name.toLowerCase() === k || s.id.replace("-", " ") === k);
  if (hit) return hit.id;
  if (k.includes("refer")) return "referral";
  if (k.includes("campus") || k.includes("college") || k.includes("university")) return "campus";
  if (k.includes("career") || k.includes("company site") || k.includes("website")) return "career-page";
  if (k.includes("board") || k.includes("linkedin") || k.includes("indeed")) return "job-board";
  return "other";
}

/** Accepts an id ("assessment") or a name ("Online test / Assessment") in any case. */
export function toStageId(v: unknown): StageId | null {
  if (typeof v !== "string") return null;
  const k = v.trim().toLowerCase();
  const hit = STAGES.find((s) => s.id === k || s.name.toLowerCase() === k || s.short.toLowerCase() === k);
  if (hit) return hit.id;
  if (k.includes("test") || k.includes("assess")) return "assessment";
  if (k.includes("interview")) return "interviewing";
  return null;
}
