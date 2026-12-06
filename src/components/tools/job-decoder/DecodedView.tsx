"use client";

import type { RefObject } from "react";
import { describeYears, formatSalary, LEVEL_LABEL } from "@/lib/text";
import type { SkillCategory } from "@/lib/text";
import { CATEGORY_LABEL, MODE_LABEL, SPONSOR_LABEL, educationLines } from "@/lib/tools/job-decoder/decode";
import type { DecodedJob, Severity } from "@/lib/tools/job-decoder/decode";
import s from "./job-decoder.module.css";

const SEVERITY: Record<Severity, { label: string; tag: string }> = {
  high: { label: "High", tag: "tag tag--bad" },
  medium: { label: "Check", tag: "tag tag--warn" },
  low: { label: "Minor", tag: "tag" },
};

const CONFIDENCE: Record<DecodedJob["level"]["confidence"], string> = {
  high: "clear signals",
  medium: "some signals",
  low: "weak signals",
};

const TYPE_LABEL: Record<string, string> = {
  internship: "Internship",
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  temporary: "Temporary",
  apprenticeship: "Apprenticeship",
  freelance: "Freelance",
};

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className={s.fact}>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function NotStated() {
  return <span className="muted">Not stated</span>;
}

interface Props {
  d: DecodedJob;
  headRef: RefObject<HTMLHeadingElement | null>;
  copied: string | null;
  onCopySummary: () => void;
  onCopyQuestions: () => void;
  onDownload: () => void;
}

export function DecodedView({ d, headRef, copied, onCopySummary, onCopyQuestions, onDownload }: Props) {
  const edu = educationLines(d.education);
  const skillKeys = (Object.keys(d.skills) as SkillCategory[]).filter((k) => d.skills[k].length);
  const highFlags = d.redFlags.filter((f) => f.severity === "high").length;

  return (
    <div className={s.stack}>
      <section className="tool-panel" aria-labelledby="jd-overview-h">
        <div className={s.head}>
          <h2 id="jd-overview-h" className={s.h2} ref={headRef} tabIndex={-1}>
            {d.title ?? "Job post summary"}
          </h2>
          <div className="btn-row no-print">
            <button type="button" className="btn btn--secondary btn--sm" onClick={onCopySummary}>
              {copied === "summary" ? "Copied" : "Copy summary"}
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={onDownload}>
              Download as text
            </button>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          Decoded. {LEVEL_LABEL[d.level.level]}. {d.redFlags.length ? `${d.redFlags.length} things to check, ${highFlags} serious.` : "No common red flags found."}
        </p>
        <dl className={s.facts}>
          <Fact name="Level (best guess)">
            <span className={s.factMain}>
              {LEVEL_LABEL[d.level.level]}
              <span className="tag">{CONFIDENCE[d.level.confidence]}</span>
            </span>
            <ul className={s.reasons}>
              {d.level.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Fact>
          <Fact name="Experience asked">
            {d.years.headline ? (
              <>
                <span className={s.factMain}>
                  {describeYears(d.years.headline)}
                  {d.hiddenExperience && <span className="tag tag--warn">Hidden requirement</span>}
                </span>
                {d.years.mentions.length > 0 && (
                  <span className={s.small}>
                    Mentioned as:{" "}
                    {d.years.mentions
                      .map((m) => `"${m.text}"${m.subject ? ` (${m.subject})` : ""}`)
                      .join("; ")}
                  </span>
                )}
              </>
            ) : (
              <NotStated />
            )}
          </Fact>
          <Fact name="Work mode">
            {d.workMode.mode ? (
              <>
                <span className={s.factMain}>{MODE_LABEL[d.workMode.mode]}</span>
                <span className={s.small}>
                  {d.workMode.restriction ? `${d.workMode.restriction}. ` : ""}Based on: {d.workMode.evidence.map((e) => `"${e}"`).join(", ")}
                </span>
              </>
            ) : (
              <NotStated />
            )}
          </Fact>
          <Fact name="Location">{d.locations.length ? <span>{d.locations.join("; ")}</span> : <NotStated />}</Fact>
          {d.employmentTypes.length > 0 && <Fact name="Type">{d.employmentTypes.map((t) => TYPE_LABEL[t]).join(", ")}</Fact>}
          <Fact name="Pay">
            {d.salaries.length ? (
              <>
                <span className={`${s.factMain} num`}>{d.salaries.map(formatSalary).join("; ")}</span>
                <span className={s.small}>As written: {d.salaries.map((x) => `"${x.text}"`).join(", ")}</span>
              </>
            ) : (
              <>
                <NotStated />
                <span className={s.small}>Ask for the range before you invest time in later rounds.</span>
              </>
            )}
          </Fact>
          <Fact name="Visa sponsorship">
            <span className={s.factMain}>
              {SPONSOR_LABEL[d.sponsorship.status]}
              {d.sponsorship.status === "no-sponsorship" && <span className="tag tag--warn">Check if you need a visa</span>}
            </span>
            {d.sponsorship.evidence && <span className={s.small}>&quot;{d.sponsorship.evidence}&quot;</span>}
            {d.sponsorship.citizenship && <span className={s.small}>Also mentions: {d.sponsorship.citizenship}</span>}
          </Fact>
        </dl>
      </section>

      {d.hiddenExperience && (
        <section className={`tool-panel ${s.callout}`} aria-labelledby="jd-hidden-h">
          <h2 id="jd-hidden-h" className={s.h3}>
            Hidden experience requirement
          </h2>
          <p>{d.hiddenExperience}</p>
        </section>
      )}

      <section className="tool-panel" aria-labelledby="jd-flags-h">
        <div className={s.head}>
          <h2 id="jd-flags-h" className={s.h3}>
            Red flags
          </h2>
          <span className="t-label muted">{d.redFlags.length ? `${d.redFlags.length} found` : "None found"}</span>
        </div>
        {d.redFlags.length ? (
          <ul className={s.flags}>
            {d.redFlags.map((f) => (
              <li key={f.id} className={s.flag}>
                <span className={s.flagHead}>
                  <span className={SEVERITY[f.severity].tag}>{SEVERITY[f.severity].label}</span>
                  {f.title}
                </span>
                <span>{f.detail}</span>
                {f.evidence.length > 0 && (
                  <ul className={s.evidence} aria-label="Seen in the post">
                    {f.evidence.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            No common red flags found. That is not a guarantee: check the job on the company&apos;s own careers page before you share personal details.
          </p>
        )}
      </section>

      <div className={s.twoCol}>
        <section className="tool-panel" aria-labelledby="jd-must-h">
          <div className={s.head}>
            <h2 id="jd-must-h" className={s.h3}>
              Must-haves
            </h2>
            {d.inferred && <span className="t-label muted">Inferred: no requirements heading</span>}
          </div>
          {d.mustHaves.length ? (
            <ul className={s.lines}>
              {d.mustHaves.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">No requirements section found.</p>
          )}
        </section>
        <section className="tool-panel" aria-labelledby="jd-nice-h">
          <div className={s.head}>
            <h2 id="jd-nice-h" className={s.h3}>
              Nice-to-haves
            </h2>
          </div>
          {d.niceToHaves.length ? (
            <>
              <ul className={s.lines}>
                {d.niceToHaves.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
              <p className={`${s.small} ${s.note}`}>Optional by definition: missing some of these is normal.</p>
            </>
          ) : (
            <p className="muted">The post does not separate nice-to-haves.</p>
          )}
        </section>
      </div>

      {skillKeys.length > 0 && (
        <section className="tool-panel" aria-labelledby="jd-skills-h">
          <div className={s.head}>
            <h2 id="jd-skills-h" className={s.h3}>
              Skills
            </h2>
            <span className="t-label muted">Nice-to-haves in lighter text</span>
          </div>
          <div className={s.groups}>
            {skillKeys.map((k) => (
              <div key={k} className={s.group}>
                <h3 className="t-label">{CATEGORY_LABEL[k]}</h3>
                <ul className={s.chips}>
                  {d.skills[k].map((sk) => (
                    <li key={sk.name} className={`tag ${sk.tier === "nice" ? s.nice : ""}`}>
                      {sk.name}
                      {sk.tier === "nice" && <span className="sr-only"> (nice to have)</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className={s.twoCol}>
        <section className="tool-panel" aria-labelledby="jd-edu-h">
          <div className={s.head}>
            <h2 id="jd-edu-h" className={s.h3}>
              Education and eligibility
            </h2>
          </div>
          {edu.length ? (
            <ul className={s.lines}>
              {edu.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">No degree, graduation year or grade cut-off stated.</p>
          )}
        </section>
        <section className="tool-panel" aria-labelledby="jd-duties-h">
          <div className={s.head}>
            <h2 id="jd-duties-h" className={s.h3}>
              What you would do
            </h2>
          </div>
          {d.duties.length ? (
            <ul className={s.lines}>
              {d.duties.slice(0, 10).map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">No separate duties section found.</p>
          )}
        </section>
      </div>

      <section className="tool-panel tool-panel--surface" aria-labelledby="jd-q-h">
        <div className={s.head}>
          <h2 id="jd-q-h" className={s.h3}>
            Questions to ask about this role
          </h2>
          <button type="button" className="btn btn--secondary btn--sm no-print" onClick={onCopyQuestions}>
            {copied === "questions" ? "Copied" : "Copy questions"}
          </button>
        </div>
        <ol className={`${s.lines} ${s.numbered}`}>
          {d.questions.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
      </section>

      <p className="muted t-small">
        A rule-based reading of the text, not advice. Years, pay and visa details are only what the post states; check the original before you
        decide.
      </p>
    </div>
  );
}
