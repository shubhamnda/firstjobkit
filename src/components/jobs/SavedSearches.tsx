"use client";

import { useEffect, useState } from "react";
import { paramsToFilters } from "@/lib/jobs/filter";
import { jobEngine } from "@/lib/jobs/client";
import s from "./jobs.module.css";

export interface SavedSearch {
  id: string;
  name: string;
  /** URL query string of the filters */
  params: string;
  /** YYYY-MM-DD of the last time the user opened it; jobs posted after this count as new */
  lastSeen: string;
}

/**
 * Saved searches live in the browser. Each shows how many matching jobs were posted since the user
 * last opened it, which is the site's account-free version of job alerts.
 */
export function SavedSearches({
  searches,
  setSearches,
  ready,
  onOpen,
}: {
  searches: SavedSearch[];
  setSearches: (fn: (list: SavedSearch[]) => SavedSearch[]) => void;
  /** the index is loaded (counting starts after the first results are shown) */
  ready: boolean;
  onOpen: (params: string) => void;
}) {
  const [counts, setCounts] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    if (!ready || searches.length === 0) return;
    let live = true;
    (async () => {
      const m = new Map<string, number>();
      // one at a time: they share fetched files, and the badges are not urgent
      for (const sv of searches) {
        try {
          m.set(sv.id, await jobEngine().countNew(paramsToFilters(new URLSearchParams(sv.params)), sv.lastSeen));
        } catch {
          /* leave the badge off */
        }
        if (!live) return;
        setCounts(new Map(m));
      }
    })();
    return () => {
      live = false;
    };
  }, [ready, searches]);

  if (searches.length === 0) return null;

  const open = (sv: SavedSearch) => {
    onOpen(sv.params);
    const today = new Date().toISOString().slice(0, 10);
    setSearches((list) => list.map((x) => (x.id === sv.id ? { ...x, lastSeen: today } : x)));
  };

  return (
    <div className={s.saved}>
      <h2 className="t-label">Saved searches</h2>
      <ul className={s.savedList}>
        {searches.map((sv) => {
          const n = counts.get(sv.id) ?? 0;
          return (
            <li key={sv.id} className={s.savedItem}>
              <button type="button" className="chip" onClick={() => open(sv)}>
                {sv.name}
                {n > 0 && <span className={`${s.newBadge} num`}>{n.toLocaleString("en")} new</span>}
              </button>
              <button
                type="button"
                className={s.remove}
                aria-label={`Remove saved search ${sv.name}`}
                onClick={() => setSearches((list) => list.filter((x) => x.id !== sv.id))}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
