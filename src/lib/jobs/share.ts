import type { CompactJob } from "./schema";

/** What a Share button sends: `text` goes in the message, `path` is the page on this site it links to. */
export interface ShareItem {
  title: string;
  text: string;
  path: string;
}

/** Job ids are 10 hex characters (pipeline/lib/normalize.ts). Anything else in a link is ignored. */
const JOB_ID = /^[0-9a-f]{10}$/;

/** The page on this site that shows one job: "/job/?id=3f9a1c04be". */
export function jobPath(id: string): string {
  return `/job/?id=${id}`;
}

/** The job id in a shared link's query string, or null when there is none or it is malformed. */
export function sharedJobId(search: string): string | null {
  const id = (new URLSearchParams(search).get("id") ?? "").trim().toLowerCase();
  return JOB_ID.test(id) ? id : null;
}

export function jobShare(job: Pick<CompactJob, "i" | "t" | "c" | "l">): ShareItem {
  const title = `${job.t} at ${job.c}`;
  return { title, text: `${title}${job.l ? ` (${job.l})` : ""}. Found on FirstJobKit, free with no sign-up:`, path: jobPath(job.i) };
}

/** `name` is the readable search ("Internship · Remote"), `params` its query string. */
export function searchShare(name: string, params: string): ShareItem {
  const title = name === "All jobs" ? "Jobs from company career pages" : `Jobs: ${name}`;
  return { title, text: `${title}. Updated daily on FirstJobKit, free with no sign-up:`, path: `/jobs/${params ? `?${params}` : ""}` };
}

/** Links that open each app with the message ready to send. LinkedIn only accepts a URL. */
export function shareTargets({ title, text }: ShareItem, url: string): { name: string; href: string }[] {
  const e = encodeURIComponent;
  return [
    { name: "WhatsApp", href: `https://wa.me/?text=${e(`${text} ${url}`)}` },
    { name: "Telegram", href: `https://t.me/share/url?url=${e(url)}&text=${e(text)}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}` },
    { name: "X", href: `https://x.com/intent/post?text=${e(text)}&url=${e(url)}` },
    { name: "Email", href: `mailto:?subject=${e(title)}&body=${e(`${text}\n${url}`)}` },
  ];
}
