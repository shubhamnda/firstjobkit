export const SITE = {
  name: "FirstJobKit",
  tagline: "Find jobs for free, plus free tools for every job search",
  description:
    "Find jobs for free, with no fees ever: jobs at every level from company career pages, from internships to senior roles, plus 32 free resume, ATS, interview and offer tools. No sign-up, and your files stay on your device.",
  /** the public address; override with NEXT_PUBLIC_SITE_URL for a preview deploy */
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://firstjobkit.site",
  mainAction: { label: "Find jobs", href: "/jobs/" },
  /** the owner's contact, shown on the sponsor section and page */
  contact: {
    email: "shubhamnanda2004@gmail.com",
    x: "https://x.com/_Shubham_2004",
    xHandle: "@_Shubham_2004",
  },
  /** Google Analytics 4 measurement ID (public). Set NEXT_PUBLIC_GA_ID="" at build time to turn analytics off. */
  analyticsId: process.env.NEXT_PUBLIC_GA_ID ?? "G-WK9K2BVZ28",
  /** tips from people the site helped */
  coffee: "https://buymeacoffee.com/shubhamnanda",
} as const;

export const NAV = [
  { label: "Jobs", href: "/jobs/" },
  { label: "Resume", href: "/tools/#resume" },
  { label: "Interviews", href: "/tools/#interview" },
  { label: "Offers", href: "/tools/#offer" },
  { label: "Tracker", href: "/tools/tracker/" },
] as const;

/** Prefix a site path with the deployment base path (GitHub Pages project sites live under /repo). */
export function withBase(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return `${base}${path}`;
}
