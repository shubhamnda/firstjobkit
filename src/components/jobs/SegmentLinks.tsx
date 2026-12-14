import Link from "next/link";
import { SEGMENT_GROUPS, SEGMENTS } from "@/lib/jobs/segments";
import s from "./landing.module.css";

/** Every landing page, grouped: internal links for readers and search engines. */
export function SegmentLinks({ current, title = "Browse jobs" }: { current?: string; title?: string }) {
  return (
    <section className={s.browse} aria-labelledby="browse-h">
      <div className="section-title">
        <h2 id="browse-h">{title}</h2>
      </div>
      {SEGMENT_GROUPS.map((g) => (
        <div key={g} className={s.browseGroup}>
          <h3>{g === "Work" ? "Work type" : g === "Field" ? "By field" : g === "Popular" ? "Popular searches" : g === "City" ? "Fresher jobs by city" : g === "Level" ? "By level" : g === "Region" ? "By region" : "By country"}</h3>
          <ul className={s.links}>
            {SEGMENTS.filter((x) => x.group === g).map((x) => (
              <li key={x.slug}>
                <Link className="chip" href={`/jobs/${x.slug}/`} aria-current={x.slug === current ? "page" : undefined}>
                  {x.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
