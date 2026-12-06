import type { Category, Level, Region, Visa, WorkMode } from "./schema";

export const LEVEL_LABEL: Record<Level, string> = {
  internship: "Internship",
  new_grad: "New grad",
  entry: "Entry level",
  apprenticeship: "Apprenticeship",
  mid: "Mid level",
  senior: "Senior",
  lead: "Lead and manager",
};

export const MODE_LABEL: Record<WorkMode, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

export const REGION_LABEL: Record<Region, string> = {
  north_america: "North America",
  latin_america: "Latin America",
  europe: "Europe",
  uk_ireland: "UK and Ireland",
  india: "India",
  asia_pacific: "Asia Pacific",
  middle_east_africa: "Middle East and Africa",
  remote_global: "Remote, anywhere",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  software: "Software engineering",
  data: "Data and analytics",
  ai_ml: "AI and machine learning",
  design: "Design",
  product: "Product",
  marketing: "Marketing",
  sales: "Sales",
  finance: "Finance and accounting",
  operations: "Operations",
  hardware: "Hardware and engineering",
  research: "Research and science",
  support: "Customer support",
  people: "People and HR",
  legal: "Legal",
  other: "Other",
};

export const VISA_LABEL: Record<Visa, string> = {
  yes: "Visa sponsorship mentioned",
  no: "No visa sponsorship",
  unknown: "Sponsorship not stated",
};

let regionNames: Intl.DisplayNames | null = null;
export function countryName(code: string): string {
  try {
    regionNames ??= new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function formatSalary(sa: { min?: number; max?: number; cur: string; per: "year" | "month" | "hour" }): string {
  const fmt = (n: number) => {
    try {
      return new Intl.NumberFormat("en", {
        style: "currency",
        currency: sa.cur,
        maximumFractionDigits: n >= 1000 ? 0 : 2,
        notation: n >= 100000 ? "compact" : "standard",
      }).format(n);
    } catch {
      return `${sa.cur} ${Math.round(n).toLocaleString("en")}`;
    }
  };
  const per = sa.per === "year" ? "a year" : sa.per === "month" ? "a month" : "an hour";
  if (sa.min && sa.max && sa.min !== sa.max) return `${fmt(sa.min)} to ${fmt(sa.max)} ${per}`;
  const one = sa.min ?? sa.max;
  return one ? `${fmt(one)} ${per}` : "";
}

/** "Today", "Yesterday", "3 days ago", "2 weeks ago" from a YYYY-MM-DD date. */
export function postedAgo(d: string, now = new Date()): string {
  const then = new Date(`${d}T12:00:00Z`).getTime();
  const days = Math.max(0, Math.round((now.getTime() - then) / 86_400_000));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}
