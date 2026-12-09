"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { jobEngine, loadErrorMessage } from "@/lib/jobs/client";
import type { IndexManifest } from "@/lib/jobs/index-format";
import { formatDate } from "@/lib/tools/tracker/dates";
import s from "./job-index.module.css";

/** The job index manifest for this visit (the crawl date and totals), or the load error ("NO_DATA" before the first crawl). */
export function useJobIndex(): { manifest: IndexManifest | null; error: string | null } {
  const [state, setState] = useState<{ manifest: IndexManifest | null; error: string | null }>({ manifest: null, error: null });
  useEffect(() => {
    let live = true;
    jobEngine()
      .manifest()
      .then((manifest) => live && setState({ manifest, error: null }))
      .catch((e: unknown) => live && setState({ manifest: null, error: loadErrorMessage(e) }));
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** The day the job list was last updated ("6 Dec 2026" in the reader's date style). */
export function crawlDate(m: IndexManifest | null): string {
  return m ? formatDate(m.updatedAt.slice(0, 10)) : "";
}

/** The error panel, worded like the /jobs page: NO_DATA before the first crawl, otherwise the message. */
export function IndexError({ error }: { error: string }) {
  if (error === "NO_DATA") {
    return (
      <div className={`tool-panel ${s.notice}`} role="status">
        <p>
          <strong>Today’s jobs are still being collected.</strong> The list is gathered from thousands of company career pages each day and
          appears when the run finishes. Try this tool again a little later.
        </p>
        <p>
          <Link className="btn btn--secondary" href="/tools/resume-builder/">
            Build your resume meanwhile
          </Link>
        </p>
      </div>
    );
  }
  return (
    <div className={`tool-panel ${s.notice}`} role="alert">
      <p className={s.error}>Could not load the job list. {error}</p>
      <p className="muted">Check your connection and reload the page.</p>
    </div>
  );
}

/** A calm progress line: what is happening, and a bar when the size of the job is known. */
export function Progress({ label, done, target }: { label: string; done?: number; target?: number }) {
  const pct = target && target > 0 ? Math.min(100, Math.round(((done ?? 0) / target) * 100)) : null;
  return (
    <div className={s.status}>
      <p className="muted">{label}</p>
      {pct !== null ? (
        <div className={s.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
          <div className={s.fill} style={{ width: `${pct}%` }} />
        </div>
      ) : null}
    </div>
  );
}

/** Grey lines standing in for results while they load. */
export function Skeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className={s.skeleton} aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

export interface BarItem {
  key: string;
  label: React.ReactNode;
  n: number;
  /** text after the number, e.g. "34%" */
  note?: string;
}

/** A ranked list with a bar per row (share of `of`). */
export function BarList({ items, of, ranked = false, label }: { items: BarItem[]; of: number; ranked?: boolean; label: string }) {
  const List = ranked ? "ol" : "ul";
  return (
    <List className={s.bars} aria-label={label}>
      {items.map((it, i) => {
        const pct = of > 0 ? Math.max(0, Math.min(100, (it.n / of) * 100)) : 0;
        return (
          <li key={it.key} className={s.barRow}>
            <span className={s.barLabel}>
              {ranked ? <span className={s.rank}>{i + 1}</span> : null}
              <span>{it.label}</span>
            </span>
            <span className={s.barTrack} aria-hidden="true">
              <span className={s.barFill} style={{ width: `${pct}%`, display: "block" }} />
            </span>
            <span className={s.barValue}>
              {it.note ?? it.n.toLocaleString("en")}
              {it.note ? <small>{it.n.toLocaleString("en")}</small> : null}
            </span>
          </li>
        );
      })}
    </List>
  );
}
