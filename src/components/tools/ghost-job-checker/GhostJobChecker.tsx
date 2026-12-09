"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import { IndexError, Progress, crawlDate, useJobIndex } from "@/components/tools/job-index/IndexParts";
import s from "@/components/tools/job-index/job-index.module.css";
import { useToday } from "@/components/tools/tracker/hooks";
import { jobEngine, loadErrorMessage } from "@/lib/jobs/client";
import { EMPTY_FILTERS } from "@/lib/jobs/filter";
import { LEVEL_LABEL } from "@/lib/jobs/labels";
import type { CompactJob } from "@/lib/jobs/schema";
import { EXAMPLE_COMPANY } from "@/lib/tools/company-hiring/aggregate";
import { findJob, type FindInput, type FindResult, type Found } from "@/lib/tools/ghost-job-checker/lookup";
import { BAND, ageBand, ageInDays, pickExample } from "@/lib/tools/ghost-job-checker/match";
import { EXAMPLE_POST } from "@/lib/tools/ghost-job-checker/sample";
import { STRENGTH_NAME, checkText, textResultToText, type TextResult } from "@/lib/tools/ghost-job-checker/text";
import { collectJobs } from "@/lib/tools/job-index/collect";
import { companyKey, exactQuery } from "@/lib/tools/job-index/names";
import { formatDate, todayISO } from "@/lib/tools/tracker/dates";
import { useLocalStorage } from "@/lib/useLocalStorage";
import g from "./ghost-job-checker.module.css";

interface Fields extends FindInput {
  text: string;
}
const EMPTY: Fields = { url: "", company: "", title: "", text: "" };

type Lookup = { state: "running"; step: string } | { state: "done"; input: FindInput; result: FindResult } | { state: "error"; message: string };

const days = (n: number) => (n === 0 ? "today" : n === 1 ? "1 day ago" : `${n.toLocaleString("en")} days ago`);

export function GhostJobChecker() {
  const ids = useId();
  const today = useToday();
  const { manifest, error: indexError } = useJobIndex();
  const [raw, setFields, loaded] = useLocalStorage<Fields>("ghost-job-checker:v1", EMPTY);
  const f = { ...EMPTY, ...raw };
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [text, setText] = useState<{ source: string; result: TextResult } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const seq = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const focusResult = useRef(false);

  useEffect(() => () => void ++seq.current, []);
  useEffect(() => {
    if (focusResult.current && (lookup || text)) {
      focusResult.current = false;
      resultRef.current?.focus();
    }
  }, [lookup, text]);

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setFields((prev) => ({ ...EMPTY, ...prev, [k]: v }));
  const day = today || todayISO();

  async function runLookup(input: FindInput, id: number) {
    setLookup({ state: "running", step: "Loading the job list" });
    try {
      const result = await findJob(jobEngine(), input, {
        cancelled: () => id !== seq.current,
        onStep: (step) => id === seq.current && setLookup({ state: "running", step }),
      });
      if (id === seq.current) setLookup({ state: "done", input, result });
    } catch (e) {
      if (id === seq.current) setLookup({ state: "error", message: loadErrorMessage(e) });
    }
  }

  function check(fields: Fields = f, parts: { find: boolean; text: boolean } = { find: true, text: true }) {
    const wantsFind = parts.find && (!!fields.url.trim() || (!!fields.company.trim() && !!fields.title.trim()));
    const wantsText = parts.text && !!fields.text.trim();
    if (!wantsFind && !wantsText) {
      setFormError(
        fields.company.trim() && !fields.title.trim()
          ? "Add the job title too, or paste the job link."
          : "Paste a job link, type the company and job title, or paste the job text.",
      );
      return;
    }
    setFormError(null);
    focusResult.current = true;
    const id = ++seq.current;
    setText(wantsText ? { source: fields.text, result: checkText(fields.text, day) } : null);
    if (!wantsFind) setLookup(null);
    else if (indexError) setLookup({ state: "error", message: indexError });
    else void runLookup({ url: fields.url, company: fields.company, title: fields.title }, id);
  }

  async function exampleLink() {
    const id = ++seq.current;
    setFormError(null);
    setText(null);
    setLookup({ state: "running", step: "Picking a job from the list" });
    try {
      const engine = jobEngine();
      const read = await collectJobs(engine, exactQuery(EXAMPLE_COMPANY), EMPTY_FILTERS, { max: 300, maxRecordFiles: 10 });
      let pick = pickExample(read.jobs.filter((j) => companyKey(j.c) === companyKey(EXAMPLE_COMPANY)));
      if (!pick) pick = pickExample((await engine.search("", EMPTY_FILTERS, 0, 20)).jobs);
      if (id !== seq.current) return;
      if (!pick) {
        setLookup({ state: "error", message: "NO_DATA" });
        return;
      }
      const next = { ...EMPTY, url: pick.u };
      setFields(next);
      focusResult.current = true;
      void runLookup(next, id);
    } catch (e) {
      if (id === seq.current) setLookup({ state: "error", message: loadErrorMessage(e) });
    }
  }

  function examplePost() {
    const next = { ...f, text: EXAMPLE_POST };
    setFields(next);
    check(next, { find: false, text: true });
  }

  function clear() {
    ++seq.current;
    setFields(EMPTY);
    setLookup(null);
    setText(null);
    setFormError(null);
  }

  const date = crawlDate(manifest);
  const any = f.url || f.company || f.title || f.text;
  const textStale = !!text && text.source !== f.text;

  return (
    <>
      <form
        className={`tool-panel tool-panel--surface ${s.form}`}
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <fieldset className={g.part}>
          <legend className={g.legend}>1. Find the job in the list</legend>
          <div className="field">
            <label htmlFor={`${ids}-url`}>Job link</label>
            <input id={`${ids}-url`} className="input" type="text" inputMode="url" autoComplete="off" disabled={!loaded} value={f.url} onChange={(e) => set("url", e.target.value)} placeholder="https://jobs.example.com/…" />
          </div>
          <p className={g.or}>or, and to help find links without a company name in them</p>
          <div className={s.fields}>
            <div className="field">
              <label htmlFor={`${ids}-company`}>Company</label>
              <input id={`${ids}-company`} className="input" type="text" autoComplete="off" disabled={!loaded} value={f.company} onChange={(e) => set("company", e.target.value)} placeholder="Company name" />
            </div>
            <div className="field">
              <label htmlFor={`${ids}-title`}>Job title</label>
              <input id={`${ids}-title`} className="input" type="text" autoComplete="off" disabled={!loaded} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="For example Data Analyst" />
            </div>
          </div>
        </fieldset>

        <fieldset className={g.part}>
          <legend className={g.legend}>2. Check the job text (optional)</legend>
          <div className="field">
            <label htmlFor={`${ids}-text`}>Job description</label>
            <textarea id={`${ids}-text`} className={`textarea ${g.text}`} disabled={!loaded} value={f.text} onChange={(e) => set("text", e.target.value)} placeholder="Paste the full job post to check it for ghost job signs." />
          </div>
        </fieldset>

        {formError ? <p className="t-small" role="alert" style={{ color: "var(--bad)" }}>{formError}</p> : null}
        <div className="btn-row">
          <button type="submit" className="btn btn--primary" disabled={!loaded || lookup?.state === "running"}>
            Check job
          </button>
          <button type="button" className="btn btn--secondary" disabled={lookup?.state === "running" || !!indexError} onClick={() => void exampleLink()}>
            Try an example link
          </button>
          <button type="button" className="btn btn--secondary" onClick={examplePost}>
            Try an example post
          </button>
          {any ? (
            <button type="button" className="btn btn--secondary" onClick={clear}>
              Clear
            </button>
          ) : null}
        </div>
        <p className={s.hint}>The link is looked up in this site’s job list{date ? ` (updated ${date})` : ""}, in your browser. Nothing is sent to the company.</p>
      </form>

      <div aria-live="polite" className="sr-only">
        {lookup?.state === "running" ? lookup.step : lookup?.state === "done" ? (lookup.result.found.length ? `${lookup.result.found.length} matching job found.` : "Not found in the job list.") : ""}
        {text ? ` ${text.result.signs.length} ghost job signs in the text.` : ""}
      </div>

      <div ref={resultRef} tabIndex={-1} className={g.results}>
        {lookup?.state === "running" ? (
          <div className="tool-panel">
            <Progress label={`${lookup.step}…`} />
          </div>
        ) : null}

        {lookup?.state === "error" ? <IndexError error={lookup.message} /> : null}

        {lookup?.state === "done" ? <LookupResult lookup={lookup} day={day} date={date} /> : null}

        {text ? <TextResultPanel result={text.result} stale={textStale} /> : null}
      </div>
    </>
  );
}

function LookupResult({ lookup, day, date }: { lookup: { input: FindInput; result: FindResult }; day: string; date: string }) {
  const { result, input } = lookup;
  if (result.badUrl && !result.found.length) {
    return (
      <div className={`tool-panel ${s.notice}`}>
        <h2 className={s.resultTitle}>That is not a web link</h2>
        <p>Paste the full address of the job post, starting with https://, or type the company and job title instead.</p>
      </div>
    );
  }
  if (!result.found.length) {
    return (
      <div className={`tool-panel ${s.notice}`}>
        <h2 className={s.resultTitle}>Not found in the job list</h2>
        <p>
          This job is not in the list{date ? ` updated ${date}` : ""}. It may have closed, or this site may not collect that careers page. Not being
          listed here does not prove either: check the company’s own careers page.
        </p>
        {input.url && !input.company.trim() ? <p className="muted">Some links carry no company name. Type the company (and title) and check again.</p> : null}
        <AgeNote date={date} />
      </div>
    );
  }
  return (
    <div className={`tool-panel ${s.result}`}>
      <div className={s.resultHead}>
        <h2 className={s.resultTitle}>{result.found.length === 1 ? "Listing age" : "Possible matches"}</h2>
        {result.how === "title" ? <p className={s.meta}>Matched by company and title, not by link. Check that it is the same post.</p> : null}
      </div>
      <ul className={g.found}>
        {result.found.map((f) => (
          <FoundJob key={f.job.i} found={f} day={day} />
        ))}
      </ul>
      <AgeNote date={date} />
    </div>
  );
}

function AgeNote({ date }: { date: string }) {
  return (
    <p className="t-small muted">
      The date is when the post was published or last updated on the company’s careers page, as seen when the job list was last updated
      {date ? ` (${date})` : ""}. A company can refresh a post without changing it, which resets the date. A job not found here may be closed, or
      simply not collected by this site.
    </p>
  );
}

function FoundJob({ found, day }: { found: Found; day: string }) {
  const { job, same, similar, companyRoles } = found;
  const age = ageInDays(job.d, day);
  const band = BAND[ageBand(age)];
  const others = [...same, ...similar];
  return (
    <li className={g.job}>
      <div className={g.jobHead}>
        <h3 className={g.jobTitle}>
          <a className={s.link} href={job.u} target="_blank" rel="noopener noreferrer">
            {job.t}
          </a>
        </h3>
        <span className={band.tag}>{band.name}</span>
      </div>
      <p className={s.meta}>
        {job.c} · {job.l || "Location not stated"} · {LEVEL_LABEL[job.lv]}
      </p>
      <p>
        Posted or updated <strong>{formatDate(job.d)}</strong>, <span className="num">{days(age)}</span>.
      </p>
      <p>{band.line}</p>
      <p>
        {others.length === 0
          ? `${job.c} lists no other open roles with this title${companyRoles > 1 ? ` (of ${companyRoles.toLocaleString("en")} roles in the list)` : ""}.`
          : `${job.c} lists ${same.length ? `${same.length} other open ${same.length === 1 ? "role" : "roles"} with the same title` : ""}${same.length && similar.length ? " and " : ""}${similar.length ? `${similar.length} with a similar title` : ""}, of ${companyRoles.toLocaleString("en")} roles in the list. Several copies can mean the role is reposted, or simply open in more than one place or team.`}
      </p>
      {others.length ? (
        <details className={g.details}>
          <summary>See the {others.length === 1 ? "other role" : `${Math.min(others.length, 12)} other roles`}</summary>
          <ul className={g.others}>
            {others.slice(0, 12).map((j: CompactJob) => (
              <li key={j.i}>
                <a className={s.link} href={j.u} target="_blank" rel="noopener noreferrer">
                  {j.t}
                </a>
                <span className="muted"> · {j.l || "Location not stated"} · {formatDate(j.d)}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <p>
        <a className="btn btn--secondary" href={job.u} target="_blank" rel="noopener noreferrer">
          Open the post on the company site
        </a>
      </p>
    </li>
  );
}

function TextResultPanel({ result, stale }: { result: TextResult; stale: boolean }) {
  const passed = result.checks.filter((c) => !c.found);
  return (
    <div className={`tool-panel ${s.result}`}>
      <div className={s.resultHead}>
        <h2 className={s.resultTitle}>Signs in the job text</h2>
        <p>
          {result.signs.length === 0
            ? "No common ghost job signs in this text. That does not prove the role is open."
            : `${result.warnings} warning ${result.warnings === 1 ? "sign" : "signs"} and ${result.light} light ${result.light === 1 ? "sign" : "signs"}. Signs, not proof: many real jobs show one or two.`}
        </p>
        {stale ? <p className={g.stale}>You have changed the text since this check. Check it again to update the result.</p> : null}
      </div>
      {result.signs.length ? (
        <ul className={g.signals}>
          {result.signs.map((c) => (
            <li key={c.id} className={g.signal}>
              <div className={g.signalHead}>
                <span className={g.signalTitle}>{c.title}</span>
                <span className={c.strength === 2 ? "tag tag--warn" : "tag"}>{STRENGTH_NAME[c.strength]}</span>
              </div>
              <p>{c.why}</p>
              {c.evidence.map((ev) => (
                <p key={ev} className={g.quote}>
                  <span className="sr-only">Found: </span>
                  {ev}
                </p>
              ))}
            </li>
          ))}
        </ul>
      ) : null}
      {passed.length ? (
        <div className={s.section}>
          <h3 className={s.sectionTitle}>Checks passed</h3>
          <ul className={g.passed}>
            {passed.map((c) => (
              <li key={c.id}>
                <span className="tag tag--ok">OK</span> {c.okTitle}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="btn-row">
        <CopyButton text={textResultToText(result)} label="Copy checklist" />
      </div>
      <p className="t-small muted">
        A rule-based check for common wording, not a judgement of the company. A ghost job is a post with no active hiring behind it; you cannot
        prove that from the text alone. If several signs show, ask the recruiter whether the role is open and when they plan to fill it.
      </p>
    </div>
  );
}
