"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useFavoriteTools } from "@/lib/prefs";
import { useLocalStorage } from "@/lib/useLocalStorage";
import type { CompactJob } from "@/lib/jobs/schema";
import { JobRow } from "@/components/jobs/JobRow";
import { ToolList } from "./ToolList";

export function FavoritesView() {
  const { favs, toggle, loaded } = useFavoriteTools();
  const [saved, setSaved] = useLocalStorage<string[]>("jobs:saved:v1", []);
  const [jobs, setJobs] = useState<CompactJob[] | null>(null);

  useEffect(() => {
    if (saved.length === 0) return;
    let live = true;
    // looks the saved ids up in the search index: a few small files, not the whole job list
    import("@/lib/jobs/client")
      .then((m) => m.jobEngine().getJobsByIds(saved))
      .then((found) => {
        if (live) setJobs(found);
      })
      .catch(() => {
        if (live) setJobs([]);
      });
    return () => {
      live = false;
    };
  }, [saved]);

  if (!loaded) return null;
  return (
    <div style={{ display: "grid", gap: 40 }}>
      <section aria-labelledby="fav-tools">
        <div className="section-title"><h2 id="fav-tools">Favorite tools</h2></div>
        {favs.length ? (
          <ToolList slugs={favs} onUnstar={toggle} />
        ) : (
          <div className="tool-panel"><p>Star a tool with “Add to favorites” at the top of its page and it shows up here.</p></div>
        )}
      </section>
      <section aria-labelledby="fav-jobs">
        <div className="section-title">
          <h2 id="fav-jobs">Saved jobs</h2>
          <Link href="/jobs/">Search jobs</Link>
        </div>
        {saved.length === 0 ? (
          <div className="tool-panel"><p>Choose “Save” on any job in the job search to keep it here.</p></div>
        ) : jobs === null ? (
          <p className="muted">Loading your saved jobs…</p>
        ) : jobs.length === 0 ? (
          <div className="tool-panel"><p>Your saved jobs are no longer listed. Companies close postings when roles are filled.</p></div>
        ) : (
          <ul style={{ display: "grid", gap: 12 }}>
            {jobs.map((j) => (
              <JobRow key={j.i} job={j} saved onSave={() => setSaved((s) => s.filter((x) => x !== j.i))} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
