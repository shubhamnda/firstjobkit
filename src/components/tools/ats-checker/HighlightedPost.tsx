"use client";

import { useMemo } from "react";
import type { MatchResult } from "@/lib/tools/ats-checker/analyze";
import s from "./ats-checker.module.css";

type Kind = "hit" | "missMust" | "missOther";

interface Seg {
  start: number;
  end: number;
  kind: Kind;
  label: string;
}

const TITLE: Record<Kind, string> = {
  hit: "In your resume",
  missMust: "Missing must-have",
  missOther: "Missing",
};

/** The job post with each term marked: found, missing must-have, or missing other. */
export function HighlightedPost({ result }: { result: MatchResult }) {
  const nodes = useMemo(() => {
    const segs: Seg[] = [];
    for (const t of result.terms) {
      const kind: Kind = t.found ? "hit" : t.tier === "must" ? "missMust" : "missOther";
      for (const sp of t.spans) segs.push({ ...sp, kind, label: t.label });
    }
    segs.sort((a, b) => a.start - b.start || b.end - a.end);
    const text = result.jdText;
    const out: React.ReactNode[] = [];
    let pos = 0;
    for (const sg of segs) {
      if (sg.start < pos) continue;
      if (sg.start > pos) out.push(text.slice(pos, sg.start));
      out.push(
        <mark key={`${sg.start}-${sg.end}`} className={`${s.mark} ${s[sg.kind]}`} title={`${TITLE[sg.kind]}: ${sg.label}`}>
          {text.slice(sg.start, sg.end)}
          <span className="sr-only"> ({TITLE[sg.kind].toLowerCase()})</span>
        </mark>,
      );
      pos = sg.end;
    }
    if (pos < text.length) out.push(text.slice(pos));
    return out;
  }, [result]);

  return (
    <>
      <div className={s.legend} aria-hidden="true">
        <span>
          <span className={`${s.swatch} ${s.mark} ${s.hit}`} /> In your resume
        </span>
        <span>
          <span className={`${s.swatch} ${s.mark} ${s.missMust}`} /> Missing must-have (bold)
        </span>
        <span>
          <span className={`${s.swatch} ${s.mark} ${s.missOther}`} /> Missing, other or nice-to-have (dashed)
        </span>
      </div>
      <div className={s.post} tabIndex={0} role="region" aria-label="Job post with highlighted terms">
        {nodes}
      </div>
    </>
  );
}
