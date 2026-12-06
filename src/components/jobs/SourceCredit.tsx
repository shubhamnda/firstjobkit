import { feedSource } from "@/lib/jobs/sources";
import type { Source } from "@/lib/jobs/schema";

/** "Source: Remote OK" credit for jobs that came from a public job feed (nothing for a company's own board). */
export function SourceCredit({ source, className }: { source: Source; className?: string }) {
  const f = feedSource(source);
  if (!f) return null;
  // a plain followed link, as the providers ask (no nofollow, no logo)
  return (
    <a className={className} href={f.homepage} target="_blank" rel="noopener">
      {f.attribution}
    </a>
  );
}
