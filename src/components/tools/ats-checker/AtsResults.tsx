"use client";

import { useState } from "react";
import type { RefObject } from "react";
import { copyText, downloadFile } from "@/lib/useLocalStorage";
import { reportToText } from "@/lib/tools/ats-checker/analyze";
import type { JdTerm, MatchResult } from "@/lib/tools/ats-checker/analyze";
import { HighlightedPost } from "./HighlightedPost";
import s from "./ats-checker.module.css";

const KIND_LABEL: Record<string, string> = {
  technical: "Skill",
  tool: "Tool",
  soft: "Soft skill",
  certification: "Certification",
  language: "Language",
};

function kindLabel(t: JdTerm): string {
  return t.kind === "keyword" ? "Phrase" : KIND_LABEL[t.category ?? "technical"];
}

function TermList({ terms, empty }: { terms: JdTerm[]; empty: string }) {
  if (!terms.length) return <p className="muted">{empty}</p>;
  return (
    <ol className={s.terms}>
      {terms.map((t) => (
        <li key={t.key} className={s.term}>
          <div className={s.termHead}>
            <span className={s.termName}>{t.label}</span>
            <span className="tag">{kindLabel(t)}</span>
            {t.count > 1 && <span className="t-label muted">{t.count} mentions</span>}
          </div>
          <span className={s.termWhere}>{t.where}</span>
        </li>
      ))}
    </ol>
  );
}

export function AtsResults({ result: r, headingRef }: { result: MatchResult; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const [copied, setCopied] = useState(false);
  const mustTotal = r.terms.filter((t) => t.tier === "must").length;
  const mustFound = mustTotal - r.mustMissing.length;

  const copy = async () => {
    if (await copyText(reportToText(r))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  const download = () => downloadFile("resume-job-match.txt", reportToText(r));

  return (
    <div className={s.stack}>
      <section className="tool-panel" aria-labelledby="ats-score-h">
        <div className={s.panelHead}>
          <h2 id="ats-score-h" ref={headingRef} tabIndex={-1}>
            Match score
          </h2>
          <div className="btn-row no-print">
            <button type="button" className="btn btn--secondary btn--sm" onClick={copy}>
              {copied ? "Copied" : "Copy report"}
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={download}>
              Download report
            </button>
          </div>
        </div>
        <div className={s.scoreGrid}>
          <div className={s.score} aria-live="polite">
            <p>
              <span className={s.scoreNum}>{r.score}</span>
              <span className={s.scoreOf}>/ 100</span>
            </p>
            <p>
              <span className={`tag tag--${r.band.tone}`}>{r.band.label}</span>
            </p>
            <p className="muted t-small">
              {mustTotal
                ? `${mustFound} of ${mustTotal} must-have skills and keywords found.`
                : "No must-have skills found in the post."}{" "}
              A rough guide, not a prediction: a few points either way mean little.
            </p>
          </div>
          <ul className={s.parts} aria-label="Score breakdown">
            {r.parts.map((p) => {
              const pct = p.earned == null ? 0 : Math.round((p.earned / p.max) * 100);
              return (
                <li key={p.id} className={s.part}>
                  <span className={s.partName}>{p.label}</span>
                  <span className={`${s.partPts} ${p.earned == null ? "muted" : ""}`}>
                    {p.earned == null ? "not scored" : `${Math.round(p.earned)} / ${p.max}`}
                  </span>
                  <div className={`${s.bar} ${p.earned == null ? s.barOff : ""}`} aria-hidden="true">
                    {p.earned != null && <div className={s.barFill} style={{ width: `${pct}%` }} />}
                  </div>
                  <span className={s.partDetail}>{p.detail}</span>
                </li>
              );
            })}
          </ul>
        </div>
        {r.notes.map((n) => (
          <p key={n} className={`muted t-small ${s.note}`}>
            {n}
          </p>
        ))}
      </section>

      <section className="tool-panel" aria-labelledby="ats-must-h">
        <div className={s.panelHead}>
          <h2 id="ats-must-h">Missing must-haves</h2>
          <span className="t-label muted">Most important first</span>
        </div>
        <TermList terms={r.mustMissing} empty="Every must-have skill and keyword we found in the post is in your resume." />
        {r.mustMissing.length > 0 && (
          <p className={`muted t-small ${s.note}`}>
            Only add what is true. If you have used it, say where: a skills list alone convinces fewer readers than a bullet that shows it.
          </p>
        )}
      </section>

      <div className={s.twoCol}>
        <section className="tool-panel" aria-labelledby="ats-other-h">
          <div className={s.panelHead}>
            <h2 id="ats-other-h" className={s.h3}>
              Missing from the rest of the role
            </h2>
          </div>
          <TermList terms={r.otherMissing} empty="Nothing else missing." />
        </section>
        <section className="tool-panel" aria-labelledby="ats-nice-h">
          <div className={s.panelHead}>
            <h2 id="ats-nice-h" className={s.h3}>
              Missing nice-to-haves
            </h2>
          </div>
          <TermList terms={r.niceMissing} empty={r.terms.some((t) => t.tier === "nice") ? "You have every nice-to-have we found." : "The post lists no nice-to-haves."} />
        </section>
      </div>

      <section className="tool-panel" aria-labelledby="ats-matched-h">
        <div className={s.panelHead}>
          <h2 id="ats-matched-h" className={s.h3}>
            Already in your resume
          </h2>
          <span className="t-label muted">{r.matched.length} terms</span>
        </div>
        {r.matched.length ? (
          <ul className={s.chips}>
            {r.matched.map((t) => (
              <li key={t.key} className="tag tag--ok">
                {t.label}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">None of the post&apos;s skills or keywords appear in your resume yet.</p>
        )}
      </section>

      <section className="tool-panel" aria-labelledby="ats-basics-h">
        <div className={s.panelHead}>
          <h2 id="ats-basics-h" className={s.h3}>
            Resume basics
          </h2>
        </div>
        <ul className={s.checks}>
          {r.hygiene.map((c) => (
            <li key={c.id} className={s.check}>
              <span className={s.tagCol}>
                <span className={`tag ${c.ok ? "tag--ok" : c.id === "links" ? "" : "tag--warn"}`}>{c.ok ? "OK" : c.id === "links" ? "Tip" : "Fix"}</span>
              </span>
              <span>
                <span className={s.partName}>{c.label}.</span> <span className="muted">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="tool-panel" aria-labelledby="ats-post-h">
        <div className={s.panelHead}>
          <h2 id="ats-post-h" className={s.h3}>
            Job post, highlighted
          </h2>
        </div>
        <HighlightedPost result={r} />
      </section>

      <section className="tool-panel tool-panel--surface" aria-labelledby="ats-how-h">
        <h2 id="ats-how-h" className={`${s.h3} ${s.howHead}`}>
          How the score works
        </h2>
        <ol className={s.howList}>
          <li>
            The post is split by its headings. Lines under Requirements or Qualifications, or that say &quot;must&quot; or &quot;required&quot;, are
            must-haves. Lines under Preferred, Nice to have or Bonus, or that say &quot;a plus&quot;, are nice-to-haves. Company blurbs, benefits and
            legal text are ignored.
          </li>
          <li>
            We pick out skills from a dictionary of several hundred (so &quot;JS&quot; counts as JavaScript and &quot;Postgres&quot; as PostgreSQL), plus
            words and phrases the post repeats. A term counts as found when your resume has it, in any of its spellings or word forms.
          </li>
          <li>
            Terms are weighted: must-haves 3, the rest of the role 2, nice-to-haves 1. Soft skills and phrases count half, because a list of words
            proves less than a skill. Repeated terms count a little more.
          </li>
          <li>
            Points: must-haves 40, the rest of the role 20, nice-to-haves 10, years of experience 10, job title 10, degree 5, resume basics 5. Parts
            the post does not ask about are left out and the total is scaled to 100.
          </li>
          <li>
            Real applicant tracking systems differ: many simply let recruiters search and filter. Use this to find gaps, not to chase a number, and
            never add skills you do not have.
          </li>
        </ol>
      </section>
    </div>
  );
}
