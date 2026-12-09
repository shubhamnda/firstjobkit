"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { JobRow } from "@/components/jobs/JobRow";
import jobsCss from "@/components/jobs/jobs.module.css";
import { BarList, IndexError, Progress, Skeleton, crawlDate, useJobIndex } from "@/components/tools/job-index/IndexParts";
import s from "@/components/tools/job-index/job-index.module.css";
import { jobEngine, loadErrorMessage } from "@/lib/jobs/client";
import { loadSuggestions } from "@/lib/jobs/suggest";
import type { SuggestFile } from "@/lib/jobs/suggest-format";
import { COMPANY_MAX, EXAMPLE_COMPANY, rolesToCsv, summarizeCompany, type Bucket, type CompanySummary } from "@/lib/tools/company-hiring/aggregate";
import { lookupCompany, type CompanyLookup } from "@/lib/tools/company-hiring/lookup";
import type { CollectProgress } from "@/lib/tools/job-index/collect";
import { companyMatches } from "@/lib/tools/job-index/names";
import { formatDate } from "@/lib/tools/tracker/dates";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";

interface Done {
  typed: string;
  lookup: CompanyLookup;
  summary: CompanySummary | null;
}

const bars = (list: Bucket[]) => list.map((b) => ({ key: b.key, label: b.label, n: b.n }));

export function CompanyHiring() {
  const ids = useId();
  const { manifest, error: indexError } = useJobIndex();
  const [name, setName, loaded] = useLocalStorage<string>("company-hiring:v1", "");
  const [suggest, setSuggest] = useState<SuggestFile | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<CollectProgress | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useLocalStorage<string[]>("jobs:saved:v1", []);
  const seq = useRef(0);
  const resultRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => void ++seq.current, []);
  useEffect(() => {
    let live = true;
    void loadSuggestions().then((d) => live && setSuggest(d));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (done) resultRef.current?.focus();
  }, [done]);

  /** Company names from the search suggestions that match what is typed (the biggest employers in the list). */
  const options = useMemo(() => {
    const q = (name ?? "").trim();
    if (!suggest || q.length < 2) return [];
    return suggest.c.filter(([label]) => companyMatches(q, label)).slice(0, 8);
  }, [suggest, name]);

  async function run(what: string = name) {
    const typed = what.trim();
    if (!typed) {
      setFormError("Type a company name first.");
      return;
    }
    setFormError(null);
    const id = ++seq.current;
    setRunning(true);
    setError(null);
    setDone(null);
    setProgress(null);
    try {
      const engine = jobEngine();
      const m = await engine.manifest();
      const lookup = await lookupCompany(engine, typed, {
        onProgress: (p) => id === seq.current && setProgress(p),
        cancelled: () => id !== seq.current,
      });
      if (id !== seq.current) return;
      const r = lookup.resolution;
      const summary = r.kind === "one" ? summarizeCompany(r.company.name, lookup.jobs, m.updatedAt.slice(0, 10)) : null;
      setDone({ typed, lookup, summary });
    } catch (e) {
      if (id === seq.current) setError(loadErrorMessage(e));
    } finally {
      if (id === seq.current) setRunning(false);
    }
  }

  const pick = (company: string) => {
    setName(company);
    void run(company);
  };

  if (indexError) return <IndexError error={indexError} />;

  const date = crawlDate(manifest);
  const today = manifest?.updatedAt.slice(0, 10) ?? "";
  const res = done?.lookup.resolution;
  const sum = done?.summary;
  const savedSet = new Set(saved);

  return (
    <>
      <form
        className={`tool-panel tool-panel--surface ${s.form}`}
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <div className="field">
          <label htmlFor={`${ids}-name`}>Company name</label>
          <input
            id={`${ids}-name`}
            className="input"
            type="text"
            autoComplete="off"
            list={`${ids}-list`}
            value={name}
            disabled={!loaded}
            onChange={(e) => setName(e.target.value)}
            placeholder="For example Canonical, Bosch or Red Bull"
            aria-describedby={formError ? `${ids}-err` : `${ids}-hint`}
            aria-invalid={formError ? true : undefined}
          />
          <datalist id={`${ids}-list`}>
            {options.map(([label, n]) => (
              <option key={label} value={label}>{`${n.toLocaleString("en")} jobs`}</option>
            ))}
          </datalist>
          {formError ? (
            <p id={`${ids}-err`} className="t-small" style={{ color: "var(--bad)" }}>{formError}</p>
          ) : (
            <p id={`${ids}-hint`} className={s.hint}>Use the name the company hires under. Capitals, accents and “Inc.” or “GmbH” do not matter.</p>
          )}
        </div>
        <div className="btn-row">
          <button type="submit" className="btn btn--primary" disabled={running || !loaded}>
            {running ? "Checking…" : "Check company"}
          </button>
          <button type="button" className="btn btn--secondary" disabled={running} onClick={() => pick(EXAMPLE_COMPANY)}>
            Try an example
          </button>
        </div>
        <p className={s.hint}>Searches this site’s job list{date ? ` (updated ${date})` : ""}, collected from company career pages. Runs in your browser.</p>
      </form>

      <div aria-live="polite" className="sr-only">
        {running ? "Checking the job list" : sum ? `${sum.name}: ${sum.total} open roles.` : res?.kind === "choose" ? "Several companies match. Choose one." : res?.kind === "none" ? "No open roles found." : ""}
      </div>

      {running ? (
        <div className="tool-panel">
          <div className={s.result}>
            <Progress
              label={progress ? `Reading matching jobs: ${progress.read.toLocaleString("en")} of ${progress.exact ? "" : "about "}${progress.target.toLocaleString("en")}` : "Loading the job list…"}
              done={progress?.read}
              target={progress?.target}
            />
            <Skeleton />
          </div>
        </div>
      ) : null}

      {error ? <IndexError error={error} /> : null}

      {done && res && !running ? (
        res.kind === "none" ? (
          <div className={`tool-panel ${s.notice}`}>
            <h2 ref={resultRef} tabIndex={-1} className={s.resultTitle}>No open roles found for “{done.typed}”</h2>
            <p>
              This job list{date ? ` (updated ${date})` : ""} has no roles under that name. The company may not be hiring right now, may post on a
              careers site this list does not collect, or may hire under another name (a parent company or a local entity).
            </p>
            <p className="muted">Check the spelling, try a shorter name, or search the job list for it.</p>
            <p>
              <Link className="btn btn--secondary" href={`/jobs/?q=${encodeURIComponent(done.typed)}`}>
                Search jobs for “{done.typed}”
              </Link>
            </p>
          </div>
        ) : res.kind === "choose" ? (
          <div className={`tool-panel ${s.notice}`}>
            <h2 ref={resultRef} tabIndex={-1} className={s.resultTitle}>Which company did you mean?</h2>
            <p>Several companies in the job list match “{done.typed}”. Choose one.</p>
            <div className={s.choices}>
              {res.choices.map((c) => (
                <button key={c.key} type="button" className={`chip ${s.choice}`} onClick={() => pick(c.name)}>
                  {c.name} <small className="num">{c.jobs.toLocaleString("en")}</small>
                </button>
              ))}
            </div>
            {!done.lookup.read.complete ? <p className={s.meta}>From the newest {COMPANY_MAX.toLocaleString("en")} jobs that mention these words.</p> : null}
          </div>
        ) : sum ? (
          <div className={`tool-panel ${s.result}`}>
            <div className={s.resultHead}>
              <h2 ref={resultRef} tabIndex={-1} className={s.resultTitle}>{sum.name}</h2>
              <p className={s.meta}>
                Open roles in this site’s job list{date ? `, updated ${date}` : ""}. A company’s own careers page may list more.
              </p>
              {done.lookup.read.capped || done.lookup.read.sizeLimited ? (
                <p className={s.meta}>
                  This name matches many jobs, so the check read only the newest matches to stay quick. The counts below cover the roles found
                  in them and may miss older ones.
                </p>
              ) : null}
              {res.others.length ? (
                <div className={s.choices}>
                  <span className={s.meta}>Did you mean</span>
                  {res.others.map((c) => (
                    <button key={c.key} type="button" className={`chip ${s.choice}`} onClick={() => pick(c.name)}>
                      {c.name} <small className="num">{c.jobs.toLocaleString("en")}</small>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <dl className={s.stats}>
              <div className={s.stat}>
                <dt>Open roles</dt>
                <dd>{sum.total.toLocaleString("en")}</dd>
              </div>
              <div className={s.stat}>
                <dt>Early-career roles</dt>
                <dd>{sum.earlyCareer.toLocaleString("en")}</dd>
              </div>
              <div className={s.stat}>
                <dt>Posted in the last 7 days</dt>
                <dd>{sum.last7.toLocaleString("en")}</dd>
              </div>
              <div className={s.stat}>
                <dt>Posted in the last 30 days</dt>
                <dd>{sum.last30.toLocaleString("en")}</dd>
              </div>
            </dl>
            <p className={s.meta}>
              Newest posting: {formatDate(sum.newest)}. Oldest still listed: {formatDate(sum.oldest)}. Days count back
              from {today ? formatDate(today) : "the list’s update"}, and a date is when the post was published or last updated.
              {sum.withSalary ? ` ${sum.withSalary.toLocaleString("en")} state pay.` : ""}
              {sum.visaYes ? ` ${sum.visaYes.toLocaleString("en")} mention visa sponsorship.` : ""}
            </p>

            <div className={s.columns}>
              <section className={s.section} aria-labelledby={`${ids}-lv`}>
                <h3 id={`${ids}-lv`} className={s.sectionTitle}>By level</h3>
                <BarList label="Roles by level" of={sum.total} items={bars(sum.byLevel)} />
              </section>
              <section className={s.section} aria-labelledby={`${ids}-w`}>
                <h3 id={`${ids}-w`} className={s.sectionTitle}>By work mode</h3>
                <BarList label="Roles by work mode" of={sum.total} items={bars(sum.byMode)} />
              </section>
              <section className={s.section} aria-labelledby={`${ids}-co`}>
                <h3 id={`${ids}-co`} className={s.sectionTitle}>Top countries</h3>
                <BarList label="Roles by country" of={sum.total} items={bars(sum.byCountry)} />
                <p className={s.meta}>A role open in several countries counts in each.</p>
              </section>
              <section className={s.section} aria-labelledby={`${ids}-l`}>
                <h3 id={`${ids}-l`} className={s.sectionTitle}>Top locations</h3>
                <BarList label="Roles by location" of={sum.total} items={bars(sum.byLocation)} />
              </section>
              <section className={s.section} aria-labelledby={`${ids}-ca`}>
                <h3 id={`${ids}-ca`} className={s.sectionTitle}>By field</h3>
                <BarList label="Roles by field" of={sum.total} items={bars(sum.byCategory)} />
              </section>
            </div>

            <section className={s.section} aria-labelledby={`${ids}-new`}>
              <h3 id={`${ids}-new`} className={s.sectionTitle}>Newest roles</h3>
              <ul className={jobsCss.list}>
                {sum.newestRoles.map((j) => (
                  <JobRow key={j.i} job={j} saved={savedSet.has(j.i)} onSave={() => setSaved((list) => (list.includes(j.i) ? list.filter((x) => x !== j.i) : [j.i, ...list]))} />
                ))}
              </ul>
              <div className="btn-row">
                <Link className="btn btn--secondary" href={`/jobs/?q=${encodeURIComponent(sum.name)}`}>
                  Search all {sum.name} jobs
                </Link>
                <button type="button" className="btn btn--secondary" onClick={() => downloadFile(`${sum.name.replace(/[^\w-]+/g, "-").toLowerCase() || "company"}-roles.csv`, rolesToCsv(done.lookup.jobs), "text/csv;charset=utf-8")}>
                  Download all roles (CSV)
                </button>
              </div>
            </section>
          </div>
        ) : null
      ) : null}
    </>
  );
}
