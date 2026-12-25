import { EMPTY_FILTERS, type JobFilters } from "./filter";
import { EARLY_LEVELS, type Category, type Level, type Region } from "./schema";

/**
 * Search landing pages: /jobs/<slug>/. Each is a server-rendered page of the newest matching jobs
 * that search engines can read, plus a link into the full filterable search. The pipeline
 * precomputes each page's numbers and newest jobs (site files of the v2 index), so keep slugs stable.
 */
export interface Segment {
  slug: string;
  /** the h1 and the core of the title, e.g. "Software engineering internships" */
  name: string;
  /** a short phrase for "jobs ___" sentences and the share card */
  short: string;
  group: "Level" | "Work" | "Region" | "Country" | "Field" | "Popular" | "City";
  filters: Partial<JobFilters>;
}

const lv = (l: Level): Partial<JobFilters> => ({ lv: [l] });
const reg = (r: Region): Partial<JobFilters> => ({ r: [r] });
const cat = (c: Category, l?: Level | Level[]): Partial<JobFilters> => ({ ca: [c], ...(l ? { lv: Array.isArray(l) ? l : [l] } : {}) });
const early = EARLY_LEVELS;

export const SEGMENTS: Segment[] = [
  { slug: "internships", name: "Internships", short: "internships", group: "Level", filters: lv("internship") },
  { slug: "new-grad-jobs", name: "New grad jobs", short: "new grad jobs", group: "Level", filters: lv("new_grad") },
  { slug: "entry-level-jobs", name: "Entry-level jobs", short: "entry-level jobs", group: "Level", filters: lv("entry") },
  { slug: "apprenticeships", name: "Apprenticeships", short: "apprenticeships", group: "Level", filters: lv("apprenticeship") },
  { slug: "early-career-jobs", name: "Early-career jobs and internships", short: "early-career jobs", group: "Level", filters: { lv: early } },
  { slug: "mid-level-jobs", name: "Mid-level jobs", short: "mid-level jobs", group: "Level", filters: lv("mid") },
  { slug: "senior-jobs", name: "Senior jobs", short: "senior jobs", group: "Level", filters: lv("senior") },
  { slug: "manager-jobs", name: "Lead, manager and director jobs", short: "lead and manager jobs", group: "Level", filters: lv("lead") },

  { slug: "remote-jobs", name: "Remote jobs", short: "remote jobs", group: "Work", filters: { w: ["remote"] } },
  { slug: "hybrid-jobs", name: "Hybrid jobs", short: "hybrid jobs", group: "Work", filters: { w: ["hybrid"] } },
  { slug: "visa-sponsorship-jobs", name: "Jobs with visa sponsorship", short: "jobs with visa sponsorship", group: "Work", filters: { visa: true } },
  { slug: "jobs-with-salary", name: "Jobs that show the salary", short: "jobs with salary shown", group: "Work", filters: { salary: true } },

  { slug: "jobs-in-india", name: "Jobs in India", short: "jobs in India", group: "Region", filters: reg("india") },
  { slug: "jobs-in-europe", name: "Jobs in Europe", short: "jobs in Europe", group: "Region", filters: reg("europe") },
  { slug: "jobs-in-asia-pacific", name: "Jobs in Asia Pacific", short: "jobs in Asia Pacific", group: "Region", filters: reg("asia_pacific") },
  { slug: "jobs-in-latin-america", name: "Jobs in Latin America", short: "jobs in Latin America", group: "Region", filters: reg("latin_america") },
  { slug: "jobs-in-middle-east-africa", name: "Jobs in the Middle East and Africa", short: "jobs in the Middle East and Africa", group: "Region", filters: reg("middle_east_africa") },

  { slug: "jobs-in-united-states", name: "Jobs in the United States", short: "jobs in the US", group: "Country", filters: { co: "US" } },
  { slug: "jobs-in-united-kingdom", name: "Jobs in the United Kingdom", short: "jobs in the UK", group: "Country", filters: { co: "GB" } },
  { slug: "jobs-in-germany", name: "Jobs in Germany", short: "jobs in Germany", group: "Country", filters: { co: "DE" } },
  { slug: "jobs-in-canada", name: "Jobs in Canada", short: "jobs in Canada", group: "Country", filters: { co: "CA" } },
  { slug: "jobs-in-netherlands", name: "Jobs in the Netherlands", short: "jobs in the Netherlands", group: "Country", filters: { co: "NL" } },
  { slug: "jobs-in-france", name: "Jobs in France", short: "jobs in France", group: "Country", filters: { co: "FR" } },
  { slug: "jobs-in-spain", name: "Jobs in Spain", short: "jobs in Spain", group: "Country", filters: { co: "ES" } },
  { slug: "jobs-in-ireland", name: "Jobs in Ireland", short: "jobs in Ireland", group: "Country", filters: { co: "IE" } },
  { slug: "jobs-in-australia", name: "Jobs in Australia", short: "jobs in Australia", group: "Country", filters: { co: "AU" } },
  { slug: "jobs-in-singapore", name: "Jobs in Singapore", short: "jobs in Singapore", group: "Country", filters: { co: "SG" } },
  { slug: "jobs-in-poland", name: "Jobs in Poland", short: "jobs in Poland", group: "Country", filters: { co: "PL" } },
  { slug: "jobs-in-portugal", name: "Jobs in Portugal", short: "jobs in Portugal", group: "Country", filters: { co: "PT" } },
  { slug: "jobs-in-brazil", name: "Jobs in Brazil", short: "jobs in Brazil", group: "Country", filters: { co: "BR" } },
  { slug: "jobs-in-japan", name: "Jobs in Japan", short: "jobs in Japan", group: "Country", filters: { co: "JP" } },
  { slug: "jobs-in-uae", name: "Jobs in the UAE", short: "jobs in the UAE", group: "Country", filters: { co: "AE" } },

  { slug: "software-engineering-jobs", name: "Software engineering jobs", short: "software engineering jobs", group: "Field", filters: cat("software") },
  { slug: "data-jobs", name: "Data analyst and data science jobs", short: "data jobs", group: "Field", filters: cat("data") },
  { slug: "ai-ml-jobs", name: "AI and machine learning jobs", short: "AI and ML jobs", group: "Field", filters: cat("ai_ml") },
  { slug: "design-jobs", name: "Design jobs", short: "design jobs", group: "Field", filters: cat("design") },
  { slug: "product-jobs", name: "Product manager and product jobs", short: "product jobs", group: "Field", filters: cat("product") },
  { slug: "marketing-jobs", name: "Marketing jobs", short: "marketing jobs", group: "Field", filters: cat("marketing") },
  { slug: "sales-jobs", name: "Sales jobs", short: "sales jobs", group: "Field", filters: cat("sales") },
  { slug: "finance-jobs", name: "Finance and accounting jobs", short: "finance jobs", group: "Field", filters: cat("finance") },
  { slug: "operations-jobs", name: "Operations jobs", short: "operations jobs", group: "Field", filters: cat("operations") },
  { slug: "hardware-engineering-jobs", name: "Hardware and engineering jobs", short: "engineering jobs", group: "Field", filters: cat("hardware") },
  { slug: "research-jobs", name: "Research and science jobs", short: "research jobs", group: "Field", filters: cat("research") },
  { slug: "customer-support-jobs", name: "Customer support jobs", short: "customer support jobs", group: "Field", filters: cat("support") },
  { slug: "hr-jobs", name: "HR and people jobs", short: "HR jobs", group: "Field", filters: cat("people") },
  { slug: "legal-jobs", name: "Legal jobs", short: "legal jobs", group: "Field", filters: cat("legal") },

  { slug: "software-engineering-internships", name: "Software engineering internships", short: "software internships", group: "Popular", filters: cat("software", "internship") },
  { slug: "software-engineer-new-grad", name: "New grad software engineer jobs", short: "new grad software jobs", group: "Popular", filters: cat("software", "new_grad") },
  { slug: "entry-level-software-jobs", name: "Entry-level and junior software jobs", short: "junior software jobs", group: "Popular", filters: cat("software", ["new_grad", "entry"]) },
  { slug: "senior-software-engineer-jobs", name: "Senior software engineer jobs", short: "senior software jobs", group: "Popular", filters: cat("software", "senior") },
  { slug: "data-science-internships", name: "Data science and analytics internships", short: "data internships", group: "Popular", filters: cat("data", "internship") },
  { slug: "ai-ml-internships", name: "AI and machine learning internships", short: "AI internships", group: "Popular", filters: cat("ai_ml", "internship") },
  { slug: "product-management-internships", name: "Product management internships", short: "product internships", group: "Popular", filters: cat("product", "internship") },
  { slug: "design-internships", name: "UX and design internships", short: "design internships", group: "Popular", filters: cat("design", "internship") },
  { slug: "marketing-internships", name: "Marketing internships", short: "marketing internships", group: "Popular", filters: cat("marketing", "internship") },
  { slug: "finance-internships", name: "Finance internships", short: "finance internships", group: "Popular", filters: cat("finance", "internship") },
  { slug: "remote-internships", name: "Remote internships", short: "remote internships", group: "Popular", filters: { lv: ["internship"], w: ["remote"] } },
  { slug: "remote-entry-level-jobs", name: "Remote entry-level jobs and internships", short: "remote early-career jobs", group: "Popular", filters: { lv: early, w: ["remote"] } },
  { slug: "remote-jobs-in-india", name: "Remote jobs in India", short: "remote jobs in India", group: "Popular", filters: { w: ["remote"], r: ["india"] } },
  { slug: "internships-in-india", name: "Internships in India", short: "internships in India", group: "Popular", filters: { lv: ["internship"], r: ["india"] } },
  { slug: "fresher-jobs-in-india", name: "Fresher jobs and internships in India", short: "fresher jobs in India", group: "Popular", filters: { lv: early, r: ["india"] } },
  { slug: "fresher-jobs-in-bangalore", name: "Fresher jobs and internships in Bengaluru", short: "fresher jobs in Bengaluru", group: "City", filters: { lv: early, r: ["india"], q: "bengaluru" } },
  { slug: "fresher-jobs-in-hyderabad", name: "Fresher jobs and internships in Hyderabad", short: "fresher jobs in Hyderabad", group: "City", filters: { lv: early, r: ["india"], q: "hyderabad" } },
  { slug: "fresher-jobs-in-pune", name: "Fresher jobs and internships in Pune", short: "fresher jobs in Pune", group: "City", filters: { lv: early, r: ["india"], q: "pune" } },
  { slug: "fresher-jobs-in-chennai", name: "Fresher jobs and internships in Chennai", short: "fresher jobs in Chennai", group: "City", filters: { lv: early, r: ["india"], q: "chennai" } },
  { slug: "fresher-jobs-in-mumbai", name: "Fresher jobs and internships in Mumbai", short: "fresher jobs in Mumbai", group: "City", filters: { lv: early, r: ["india"], q: "mumbai" } },
  { slug: "fresher-jobs-in-delhi-ncr", name: "Fresher jobs and internships in Delhi NCR", short: "fresher jobs in Delhi NCR", group: "City", filters: { lv: early, r: ["india"], q: "ncr" } },
  { slug: "graduate-jobs-uk", name: "Graduate jobs in the UK", short: "graduate jobs in the UK", group: "Popular", filters: { lv: early, co: "GB" } },
  { slug: "entry-level-jobs-usa", name: "Entry-level jobs and internships in the US", short: "entry-level jobs in the US", group: "Popular", filters: { lv: early, co: "US" } },
];

/**
 * Pages with fewer open jobs than this carry noindex and stay out of the sitemap: a near-empty list
 * is a poor search result. They come back on their own once the count grows.
 */
export const MIN_INDEXED_JOBS = 30;

/**
 * Pages merged into another because they listed nearly the same jobs (92-93% of the newest jobs
 * shared). public/_redirects sends the old address to the new one with a 301; keep both lists in step.
 */
export const MERGED_SEGMENTS: Record<string, string> = {
  "jobs-in-north-america": "jobs-in-united-states",
  "jobs-in-uk-ireland": "jobs-in-united-kingdom",
};

export const SEGMENT_GROUPS: Segment["group"][] = ["Popular", "City", "Level", "Work", "Field", "Region", "Country"];

export const segmentBySlug = (slug: string) => SEGMENTS.find((s) => s.slug === slug);

export function segmentFilters(s: Segment): JobFilters {
  return { ...EMPTY_FILTERS, ...s.filters };
}
