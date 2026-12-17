import type { Metadata } from "next";
import { SITE } from "./site";
import { toolBySlug } from "./tools";

/** Absolute URL for a site path (paths end with "/": the export uses trailing slashes). */
export function absUrl(path: string): string {
  // joined as strings so a sub-path in SITE.url (a GitHub Pages project site) is kept
  return `${SITE.url.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The share image for a key (home, a tool slug, a job landing page). Generated at build in app/og. */
export function ogImage(key: string) {
  return { url: absUrl(`/og/${key}.png`), width: 1200, height: 630, alt: SITE.name };
}

/** Longest document title we use: search results cut longer ones off. */
const TITLE_MAX = 70;
const BRAND_SUFFIX = ` · ${SITE.name}`;

/** The first wording that fits a document title without the site name, else the last (shortest) one. */
export function fitTitle(...wordings: [string, ...string[]]): string {
  return wordings.find((w) => w.length <= TITLE_MAX) ?? wordings[wordings.length - 1];
}

/**
 * Metadata for one page: title, description, canonical URL and the share card for X, LinkedIn and
 * WhatsApp. `path` is the page's own path, with a trailing slash. The layout adds " · FirstJobKit" to
 * the title; when that would make it too long, the title is used alone, here and on the share card
 * (which names the site in og:site_name).
 */
export function pageMeta(
  path: string,
  { title, description, image = "home", type = "website", absoluteTitle = false }: { title: string; description: string; image?: string; type?: "website" | "article"; absoluteTitle?: boolean },
): Metadata {
  const alone = absoluteTitle || (title + BRAND_SUFFIX).length > TITLE_MAX;
  const shareTitle = alone ? title : title + BRAND_SUFFIX;
  return {
    title: alone ? { absolute: title } : title,
    description,
    alternates: { canonical: absUrl(path) },
    openGraph: {
      type,
      siteName: SITE.name,
      url: absUrl(path),
      title: shareTitle,
      description,
      images: [ogImage(image)],
      locale: "en",
    },
    twitter: {
      card: "summary_large_image",
      site: SITE.contact.xHandle,
      creator: SITE.contact.xHandle,
      title: shareTitle,
      description,
      images: [ogImage(image).url],
    },
  };
}

/**
 * The search-facing title of each tool: the words people type into Google, not the label on the
 * page. The h1 stays the plain tool name.
 */
export const TOOL_SEO_TITLE: Record<string, string> = {
  "resume-builder": "Free resume builder: ATS-friendly PDF, no sign-up",
  "ats-checker": "Free ATS score checker: score your resume against a job description",
  "pdf-ats-test": "ATS resume PDF test: see what applicant tracking systems read",
  "bullet-checker": "Resume bullet point checker with action verbs and fixes",
  "job-decoder": "Job description analyzer: must-haves, years asked and red flags",
  "cover-letter": "Free cover letter generator: short, specific, no sign-up",
  "outreach-messages": "Referral request and cold email templates for jobs",
  "follow-up": "Job application follow-up email planner and templates",
  "answer-bank": "Answers to common job application questions",
  "linkedin-headline": "LinkedIn headline and summary generator",
  tracker: "Free job application tracker: board, reminders, CSV export",
  "interview-questions": "Interview questions and answers: 167 questions with what to cover",
  "star-stories": "STAR method answer builder for behavioural interviews",
  "mock-interview": "Free mock interview practice with a timer, private",
  "questions-to-ask": "Questions to ask at the end of an interview",
  "take-home-pay": "Take-home salary calculator: pay after tax in 8 countries",
  "offer-compare": "Job offer comparison calculator: CTC, bonus and benefits",
  "salary-converter": "Salary converter: LPA to monthly, hourly to yearly",
  "salary-hike-calculator": "Salary hike calculator: new CTC, hike % and in-hand pay",
  "gratuity-calculator": "Gratuity calculator India: formula, eligibility and tax-free limit",
  "pf-calculator": "PF calculator: monthly EPF and balance at retirement (8.25%)",
  "negotiation-script": "Salary negotiation email and phone script",
  "scam-checker": "Fake job offer checker: spot job scams before you pay",
  "offer-letter-check": "Offer letter format: sample letter and a free clause checker",
  "jd-keywords": "Compare job descriptions: keywords shared across job posts",
  "skills-in-demand": "Skills in demand: what today's job posts ask for, by role",
  "company-hiring": "Is this company hiring? Open roles by level, location and date",
  "email-pattern": "Work email format finder: likely recruiter email addresses",
  "github-readme": "GitHub profile README generator: clean and professional",
  "tell-me-about-yourself": "Self introduction for interview: samples for freshers and a builder",
  "aptitude-practice": "Free aptitude test practice: quant, reasoning and verbal with answers",
  "offer-reply": "Job offer acceptance, decline and extension email templates",
  "resignation-letter": "Resignation letter format: 3 samples and a notice period calculator",
  "joining-documents": "Joining documents checklist for a new job, by country",
  "ghost-job-checker": "Ghost job checker: how long has this job been posted?",
};

/** Metadata for a tool page: search title, the page's own description, canonical, share card. */
export function toolMeta(slug: string, { description }: { description: string }): Metadata {
  const tool = toolBySlug(slug);
  if (!tool) throw new Error(`Unknown tool slug: ${slug}`);
  return {
    ...pageMeta(`/tools/${slug}/`, { title: TOOL_SEO_TITLE[slug] ?? tool.name, description, image: slug }),
    keywords: [tool.name, ...tool.keywords, "free", "no sign-up", "job seekers"],
  };
}
