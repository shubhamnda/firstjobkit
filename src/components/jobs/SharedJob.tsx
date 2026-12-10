"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { jobEngine } from "@/lib/jobs/client";
import { EMPTY_FILTERS, filtersToParams, type JobFilters } from "@/lib/jobs/filter";
import type { CompactJob } from "@/lib/jobs/schema";
import { sharedJobId } from "@/lib/jobs/share";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { JobRow } from "./JobRow";
import s from "./share.module.css";

type State = { kind: "loading" } | { kind: "gone" } | { kind: "error" } | { kind: "job"; job: CompactJob };
const SIMILAR = 6;

/** Same field and level, in the job's country when it names one. */
const similarTo = (j: CompactJob): JobFilters => ({ ...EMPTY_FILTERS, ca: [j.ca], lv: [j.lv], co: j.co[0] ?? "" });

/** The page a shared job link opens: the job, then others like it. */
export function SharedJob() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [similar, setSimilar] = useState<CompactJob[]>([]);
  const [saved, setSaved] = useLocalStorage<string[]>("jobs:saved:v1", []);

  useEffect(() => {
    let live = true;
    (async () => {
      const id = sharedJobId(window.location.search);
      let job: CompactJob | undefined;
      try {
        job = id ? (await jobEngine().getJobsByIds([id]))[0] : undefined;
      } catch {
        if (live) setState({ kind: "error" });
        return;
      }
      if (!live) return;
      setState(job ? { kind: "job", job } : { kind: "gone" });
      if (!job) return;
      document.title = `${job.t} at ${job.c} · FirstJobKit`;
      try {
        const r = await jobEngine().search("", similarTo(job), 0, SIMILAR + 1);
        if (live) setSimilar(r.jobs.filter((j) => j.i !== id).slice(0, SIMILAR));
      } catch {
        /* the shared job is what matters; leave the extra list out */
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const row = (j: CompactJob) => (
    <JobRow key={j.i} job={j} saved={saved.includes(j.i)} onSave={() => setSaved((list) => (list.includes(j.i) ? list.filter((x) => x !== j.i) : [j.i, ...list]))} />
  );

  if (state.kind === "loading") return <p className="muted" role="status">Loading the job…</p>;
  if (state.kind !== "job") {
    return (
      <div className={`tool-panel ${s.notice}`}>
        <h2>{state.kind === "gone" ? "This job is no longer listed" : "The job could not be loaded"}</h2>
        <p className="muted">{state.kind === "gone" ? "Companies close postings when a role is filled. New jobs are added every day." : "Check your connection and reload the page."}</p>
        <Link className="btn btn--primary" href="/jobs/">Search all jobs</Link>
      </div>
    );
  }

  return (
    <div className={s.shared}>
      <ul className={s.list}>{row(state.job)}</ul>
      {similar.length > 0 && (
        <section aria-labelledby="similar-jobs">
          <div className="section-title">
            <h2 id="similar-jobs">More jobs like this</h2>
            <Link href={`/jobs/?${filtersToParams(similarTo(state.job)).toString()}`}>See all</Link>
          </div>
          <ul className={s.list}>{similar.map(row)}</ul>
        </section>
      )}
      <div className={`tool-panel ${s.notice}`}>
        <h2>Get ready to apply</h2>
        <p className="muted">Free tools, no sign-up. Your resume stays on your device.</p>
        <div className={s.ctas}>
          <Link className="btn btn--primary" href="/tools/ats-checker/">Check your resume</Link>
          <Link className="btn btn--secondary" href="/tools/resume-builder/">Build a resume</Link>
          <Link className="btn btn--secondary" href="/jobs/">Search all jobs</Link>
        </div>
      </div>
    </div>
  );
}
