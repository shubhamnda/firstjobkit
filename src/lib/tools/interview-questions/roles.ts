import type { TrackId } from "./types";

/** Pages of interview questions for one job family: /tools/interview-questions/<slug>/. */
export const ROLE_PAGES: { slug: string; track: TrackId; title: string; who: string }[] = [
  { slug: "software-engineer", track: "software", title: "Software engineer interview questions", who: "software engineers and developers" },
  { slug: "data-analyst", track: "data", title: "Data analyst and data science interview questions", who: "data analysts and data scientists" },
  { slug: "product-manager", track: "product", title: "Product manager interview questions", who: "product managers and associate PMs" },
  { slug: "ux-designer", track: "design", title: "UX designer interview questions", who: "UX and product designers" },
  { slug: "marketing", track: "marketing", title: "Marketing interview questions", who: "marketing roles" },
  { slug: "sales", track: "sales", title: "Sales interview questions", who: "sales and business development roles" },
  { slug: "finance", track: "finance", title: "Finance and accounting interview questions", who: "finance and accounting roles" },
  { slug: "business-analyst", track: "consulting", title: "Business analyst and consulting interview questions", who: "business analysts and consultants" },
  { slug: "operations", track: "operations", title: "Operations interview questions", who: "operations roles" },
  { slug: "customer-success", track: "customer-success", title: "Customer success interview questions", who: "customer success and support roles" },
];
