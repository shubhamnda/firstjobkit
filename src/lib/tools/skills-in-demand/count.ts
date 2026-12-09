/**
 * Skills in demand: counts the skill tags (CompactJob.k, up to 8 per post) over a sample of the newest
 * matching jobs from the site's job index, and ranks them by how many posts list each one.
 */
import { EARLY_LEVELS, type Category, type CompactJob, type Level, type Region } from "@/lib/jobs/schema";
import { EMPTY_FILTERS, filtersToParams, type JobFilters } from "@/lib/jobs/filter";

/** "any" level, every early-career level together, or one level. */
export type LevelChoice = "any" | "early" | Level;

export interface SkillsInput {
  category: Category | "";
  level: LevelChoice;
  region: Region | "";
  keyword: string;
}

export const DEFAULT_INPUT: SkillsInput = { category: "software", level: "any", region: "", keyword: "" };
export const EXAMPLE_INPUT: SkillsInput = { category: "data", level: "early", region: "", keyword: "" };

/** Most jobs read for one count, and how many skills to list. */
export const SAMPLE_MAX = 1000;
export const TOP_SKILLS = 30;

/** The job-search filters for an input (the same filters the /jobs page uses). */
export function inputFilters(input: SkillsInput): JobFilters {
  return {
    ...EMPTY_FILTERS,
    q: input.keyword.trim(),
    ca: input.category ? [input.category] : [],
    lv: input.level === "any" ? [] : input.level === "early" ? [...EARLY_LEVELS] : [input.level],
    r: input.region ? [input.region] : [],
  };
}

/** The engine query for an input: the keyword as exact words, so "react" doesn't also match "reactive". */
export function inputQuery(input: SkillsInput): string {
  const q = input.keyword.trim();
  return q ? `${q} ` : "";
}

export interface SkillCount {
  /** the tag as stored in the index (lowercase) */
  skill: string;
  label: string;
  /** sampled posts that list it */
  jobs: number;
  /** jobs / sample, 0 to 1 */
  share: number;
}

export interface SkillsResult {
  /** posts counted */
  sample: number;
  /** posts that list at least one skill tag */
  withSkills: number;
  /** every skill found, most listed first */
  skills: SkillCount[];
  /** distinct skills found */
  distinct: number;
}

/** Count how many posts list each skill (a tag repeated in one post counts once). */
export function countSkills(jobs: CompactJob[]): SkillsResult {
  const counts = new Map<string, number>();
  let withSkills = 0;
  for (const j of jobs) {
    const tags = new Set((j.k ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean));
    if (tags.size) withSkills++;
    for (const t of tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const sample = jobs.length;
  const skills = [...counts.entries()]
    .map(([skill, n]) => ({ skill, label: skillLabel(skill), jobs: n, share: sample ? n / sample : 0 }))
    .sort((a, b) => b.jobs - a.jobs || a.label.localeCompare(b.label, "en"));
  return { sample, withSkills, skills, distinct: skills.length };
}

/** "34%", "<1%" for a share above zero that rounds to 0, "0%" for none. */
export function formatShare(share: number): string {
  if (!(share > 0)) return "0%";
  const pct = Math.round(share * 100);
  return pct === 0 ? "<1%" : `${pct}%`;
}

/** Skill tags that read as acronyms or have a fixed spelling. */
const SPELLING: Record<string, string> = {
  sql: "SQL", aws: "AWS", gcp: "GCP", llm: "LLM", crm: "CRM", sap: "SAP", seo: "SEO", sem: "SEM", api: "API",
  apis: "APIs", rest: "REST", graphql: "GraphQL", css: "CSS", html: "HTML", ui: "UI", ux: "UX", "ui/ux": "UI/UX",
  ios: "iOS", javascript: "JavaScript", typescript: "TypeScript", nodejs: "Node.js", "node.js": "Node.js",
  "react native": "React Native", "power bi": "Power BI", powerbi: "Power BI", nlp: "NLP", etl: "ETL", erp: "ERP",
  hubspot: "HubSpot", github: "GitHub", gitlab: "GitLab", postgresql: "PostgreSQL", mysql: "MySQL", mongodb: "MongoDB",
  nosql: "NoSQL", pytorch: "PyTorch", tensorflow: "TensorFlow", "scikit-learn": "scikit-learn", numpy: "NumPy",
  ci: "CI", "ci/cd": "CI/CD", devops: "DevOps", mlops: "MLOps", kpi: "KPI", b2b: "B2B", b2c: "B2C", saas: "SaaS",
  qa: "QA", gaap: "GAAP", ifrs: "IFRS", cad: "CAD", plc: "PLC", hr: "HR", hris: "HRIS", ats: "ATS", vba: "VBA",
  dbt: "dbt", ppc: "PPC", gis: "GIS", iot: "IoT", ai: "AI", ml: "ML", "c++": "C++", "c#": "C#", ".net": ".NET",
  php: "PHP", r: "R", go: "Go", sas: "SAS", spss: "SPSS", jira: "Jira", figma: "Figma", tableau: "Tableau",
  looker: "Looker", excel: "Excel", salesforce: "Salesforce", databricks: "Databricks", snowflake: "Snowflake",
  kubernetes: "Kubernetes", docker: "Docker", linux: "Linux", azure: "Azure", "google analytics": "Google Analytics",
  macos: "macOS", openai: "OpenAI", langchain: "LangChain", fastapi: "FastAPI", "next.js": "Next.js", vue: "Vue",
  autocad: "AutoCAD", "a/b testing": "A/B testing", "rest api": "REST API", "adobe creative suite": "Adobe Creative Suite",
  bigquery: "BigQuery", labview: "LabVIEW", c: "C", "deep learning": "Deep learning", solidworks: "SolidWorks", matlab: "MATLAB", fpga: "FPGA", rtl: "RTL", vhdl: "VHDL",
};

/** A readable label for a stored tag: "power bi" -> "Power BI", "project management" -> "Project management". */
export function skillLabel(tag: string): string {
  const t = tag.trim().toLowerCase();
  if (!t) return "";
  if (SPELLING[t]) return SPELLING[t];
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** The /jobs/ search URL for a skill with the same filters: "/jobs/?q=python&lv=...&ca=data". */
export function skillSearchHref(skill: string, input: SkillsInput): string {
  const f = inputFilters(input);
  const q = [input.keyword.trim(), skill].filter(Boolean);
  // a keyword that is the skill itself is not repeated
  const words = [...new Set(q.map((x) => x.toLowerCase()))];
  const params = filtersToParams({ ...f, q: words.join(" ") });
  return `/jobs/?${params.toString()}`;
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV of the ranked skills: rank, skill, posts, share. */
export function skillsToCsv(result: SkillsResult, limit = result.skills.length): string {
  const rows = [["Rank", "Skill", "Posts listing it", "Share of sampled posts"]];
  result.skills.slice(0, limit).forEach((s, i) => rows.push([String(i + 1), s.label, String(s.jobs), formatShare(s.share)]));
  return rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
}
