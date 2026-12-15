"use client";

import { memo, useState } from "react";
import { asksExperience } from "@/lib/jobs/index-format";
import type { CompactJob } from "@/lib/jobs/schema";
import { CATEGORY_LABEL, LEVEL_LABEL, MODE_LABEL, formatSalary, postedAgo } from "@/lib/jobs/labels";
import { jobShare } from "@/lib/jobs/share";
import s from "./jobs.module.css";
import { AskAiButton } from "./AskAiButton";
import { Highlight } from "./SearchBox";
import { ShareButton } from "./ShareButton";
import { SourceCredit } from "./SourceCredit";

export const JobRow = memo(function JobRow({ job, saved, onSave, highlight = "" }: { job: CompactJob; saved: boolean; onSave: () => void; highlight?: string }) {
  const words = highlight.trim().split(/\s+/).filter((w) => w.length > 1);
  const [tracked, setTracked] = useState<"idle" | "done" | "dup">("idle");
  // early-career postings only: the title says junior / graduate, the description asks for years
  const hidden = asksExperience(job);

  const track = async () => {
    // the tracker's helper writes to the same localStorage the tracker page reads
    const { addToTracker } = await import("@/lib/tools/tracker/store");
    const res = addToTracker({ company: job.c, role: job.t, url: job.u, location: job.l, source: "career page", tags: [LEVEL_LABEL[job.lv]] });
    if (res.status === "added") setTracked("done");
    else if (res.status === "duplicate") setTracked("dup");
  };

  return (
    <li className={s.row}>
      <div className={s.rowMain}>
        <h3 className={s.title}>
          <a href={job.u} target="_blank" rel="noopener noreferrer" className={s.titleLink}>
            <Highlight text={job.t} words={words} />
          </a>
        </h3>
        <p className={s.meta}>
          <span className={s.company}>
            <Highlight text={job.c} words={words} />
          </span>
          <span aria-hidden="true">·</span>
          <span>{job.l || "Location not stated"}</span>
          <span aria-hidden="true">·</span>
          <span className="muted">{postedAgo(job.d)}</span>
          <SourceCredit source={job.s} className={s.via} />
        </p>
        <div className={s.tags}>
          <span className="tag">{LEVEL_LABEL[job.lv]}</span>
          <span className="tag">{MODE_LABEL[job.w]}</span>
          <span className="tag">{CATEGORY_LABEL[job.ca]}</span>
          {job.v === "yes" && <span className="tag tag--ok">Visa sponsorship</span>}
          {job.v === "no" && <span className="tag">No sponsorship</span>}
          {job.sa && <span className="tag tag--ok">{formatSalary(job.sa)}</span>}
          {hidden && (
            <span className="tag tag--warn" title="The title says early career, but the description asks for this much experience">
              Asks {job.y}+ years
            </span>
          )}
          {job.gy && job.gy.length > 0 && <span className="tag">Class of {job.gy.join(", ")}</span>}
        </div>
        {job.k.length > 0 && (
          <p className={s.skills}>
            <span className="sr-only">Skills: </span>
            {job.k.join(" · ")}
          </p>
        )}
      </div>
      <div className={s.rowActions}>
        <a className="btn btn--secondary" href={job.u} target="_blank" rel="noopener noreferrer">
          Apply on company site
        </a>
        <div className={s.rowLinks}>
          <button type="button" className={s.action} aria-pressed={saved} onClick={onSave}>
            {saved ? "Saved" : "Save"}
          </button>
          <button type="button" className={s.action} onClick={track} disabled={tracked !== "idle"}>
            {tracked === "done" ? "In your tracker" : tracked === "dup" ? "Already tracked" : "Add to tracker"}
          </button>
          <AskAiButton job={job} className={s.action} />
          <ShareButton item={jobShare(job)} about={`${job.t} at ${job.c}`} className={s.action} />
        </div>
      </div>
    </li>
  );
});
