/** suggest.json: search-box suggestions, shared by the pipeline (writes) and the site (reads). */
export type SuggestKind = "t" | "s" | "c" | "l";

export interface SuggestFile {
  version: 1;
  /** job titles, skills, companies, places: [label, jobs], most jobs first */
  t: [string, number][];
  s: [string, number][];
  c: [string, number][];
  l: [string, number][];
  /** keywords shown as chips when the box is empty */
  popular: string[];
}

export const SUGGEST_KIND_LABEL: Record<SuggestKind, string> = { t: "Job title", s: "Skill", c: "Company", l: "Place" };
