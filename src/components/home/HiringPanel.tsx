import Link from "next/link";
import type { CompactJob, JobsMeta } from "@/lib/jobs/schema";
import { LEVEL_LABEL } from "@/lib/jobs/labels";
import s from "./home.module.css";

const COLOURS = ["#ff6a4d", "#3d7bff", "#20b26b", "#f2a516", "#10b3a3", "#ee4a6e", "#16181d"];

function initials(name: string) {
  const w = name.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] ?? "?") + (w.length > 1 ? w[1][0] : (w[0]?.[1] ?? ""))).toUpperCase();
}
function colourFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLOURS[h % COLOURS.length];
}

/** Companies hiring now, from the latest crawl (a varied newest set, mostly early-career): the row under the hero. Hidden before the first crawl. */
export function HiringPanel({ meta, jobs }: { meta: JobsMeta | null; jobs: CompactJob[] }) {
  if (!meta || jobs.length === 0) return null;
  const updated = meta ? new Date(meta.updatedAt).toLocaleDateString("en", { day: "numeric", month: "short" }) : null;
  return (
    <section className={s.hiring} aria-labelledby="hiring-h">
      <div className={s.panelHead}>
        <h2 id="hiring-h" className={s.panelLabel}>Hiring now</h2>
        <span className={`hand ${s.panelHand}`} aria-hidden="true">fresh from career pages ♥</span>
      </div>
      {meta && (
        <Link href="/jobs/" className={s.bar}>
          <span className={s.barDot} aria-hidden="true" />
          <span className={s.barStrong}>{meta.total.toLocaleString("en")} jobs</span>
          <span className={s.barSoft}>from {meta.companies.toLocaleString("en")} companies · updated {updated}</span>
        </Link>
      )}
      <ul className={s.companies}>
        {jobs.map((j) => (
          <li key={j.i}>
            <Link href={`/jobs/?q=${encodeURIComponent(j.c)}`} className={s.company}>
              <span className={s.avatar} style={{ background: colourFor(j.c) }} aria-hidden="true">{initials(j.c)}</span>
              <span className={s.companyText}>
                <span className={s.companyName}>{j.c}</span>
                <span className={s.companyRole}>
                  {LEVEL_LABEL[j.lv]} · {j.t}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
