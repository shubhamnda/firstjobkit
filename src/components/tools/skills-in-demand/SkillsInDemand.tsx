"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import { BarList, IndexError, Progress, Skeleton, crawlDate, useJobIndex } from "@/components/tools/job-index/IndexParts";
import s from "@/components/tools/job-index/job-index.module.css";
import { jobEngine, loadErrorMessage } from "@/lib/jobs/client";
import { CATEGORY_LABEL, LEVEL_LABEL, REGION_LABEL } from "@/lib/jobs/labels";
import { EARLY_LEVELS, type Category, type Level, type Region } from "@/lib/jobs/schema";
import { collectJobs, type CollectProgress, type CollectResult } from "@/lib/tools/job-index/collect";
import {
  DEFAULT_INPUT,
  EXAMPLE_INPUT,
  SAMPLE_MAX,
  TOP_SKILLS,
  countSkills,
  formatShare,
  inputFilters,
  inputQuery,
  skillSearchHref,
  skillsToCsv,
  type LevelChoice,
  type SkillsInput,
  type SkillsResult,
} from "@/lib/tools/skills-in-demand/count";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";

const CATEGORIES = (Object.keys(CATEGORY_LABEL) as Category[]).filter((c) => c !== "other");
const REGIONS = Object.keys(REGION_LABEL) as Region[];
const EXPERIENCED: Level[] = ["mid", "senior", "lead"];
/** Record files one count may read (a few hundred jobs each): keeps a sparse filter quick on a large index. */
const FILE_BUDGET = 30;

interface Done {
  input: SkillsInput;
  read: Omit<CollectResult, "jobs">;
  skills: SkillsResult;
}

/** "Data and analytics · Early career · India · “react”" */
function describe(input: SkillsInput): string {
  const parts = [input.category ? CATEGORY_LABEL[input.category] : "Every field"];
  if (input.level === "early") parts.push("Early career");
  else if (input.level !== "any") parts.push(LEVEL_LABEL[input.level]);
  if (input.region) parts.push(REGION_LABEL[input.region]);
  if (input.keyword.trim()) parts.push(`“${input.keyword.trim()}”`);
  return parts.join(" · ");
}

export function SkillsInDemand() {
  const ids = useId();
  const { manifest, error: indexError } = useJobIndex();
  const [raw, setInput, loaded] = useLocalStorage<SkillsInput>("skills-in-demand:v1", DEFAULT_INPUT);
  const input = { ...DEFAULT_INPUT, ...raw };
  const [progress, setProgress] = useState<CollectProgress | null>(null);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const seq = useRef(0);
  const resultRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => void ++seq.current, []);
  useEffect(() => {
    if (done) resultRef.current?.focus();
  }, [done]);

  const set = <K extends keyof SkillsInput>(k: K, v: SkillsInput[K]) => setInput((prev) => ({ ...DEFAULT_INPUT, ...prev, [k]: v }));

  async function run(what: SkillsInput = input) {
    const id = ++seq.current;
    setRunning(true);
    setError(null);
    setDone(null);
    setShowAll(false);
    setProgress(null);
    try {
      const read = await collectJobs(jobEngine(), inputQuery(what), inputFilters(what), {
        max: SAMPLE_MAX,
        maxRecordFiles: FILE_BUDGET,
        onProgress: (p) => id === seq.current && setProgress(p),
        cancelled: () => id !== seq.current,
      });
      if (id !== seq.current) return;
      const { jobs, ...meta } = read;
      setDone({ input: what, read: meta, skills: countSkills(jobs) });
    } catch (e) {
      if (id === seq.current) setError(loadErrorMessage(e));
    } finally {
      if (id === seq.current) setRunning(false);
    }
  }

  const example = () => {
    setInput(EXAMPLE_INPUT);
    void run(EXAMPLE_INPUT);
  };

  const result = done?.skills;
  const shown = result ? (showAll ? result.skills : result.skills.slice(0, TOP_SKILLS)) : [];
  const date = crawlDate(manifest);
  const changed = !!done && JSON.stringify(done.input) !== JSON.stringify(input);
  const listText = result
    ? [`Skills in demand: ${describe(done.input)}`, `In the ${result.sample.toLocaleString("en")} newest matching posts (job list of ${date})`, "", ...result.skills.slice(0, TOP_SKILLS).map((k, i) => `${i + 1}. ${k.label}: ${formatShare(k.share)} (${k.jobs})`)].join("\n")
    : "";

  if (indexError) return <IndexError error={indexError} />;

  return (
    <>
      <form
        className={`tool-panel tool-panel--surface ${s.form}`}
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <div className={s.fields}>
          <div className="field">
            <label htmlFor={`${ids}-ca`}>Field</label>
            <select id={`${ids}-ca`} className="select" value={input.category} disabled={!loaded} onChange={(e) => set("category", e.target.value as Category | "")}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
              ))}
              <option value="other">{CATEGORY_LABEL.other}</option>
              <option value="">Every field</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-lv`}>Level</label>
            <select id={`${ids}-lv`} className="select" value={input.level} disabled={!loaded} onChange={(e) => set("level", e.target.value as LevelChoice)}>
              <option value="any">Any level</option>
              <option value="early">Early career (all four levels below)</option>
              <optgroup label="Early career">
                {EARLY_LEVELS.map((l) => (
                  <option key={l} value={l}>{LEVEL_LABEL[l]}</option>
                ))}
              </optgroup>
              <optgroup label="Experienced">
                {EXPERIENCED.map((l) => (
                  <option key={l} value={l}>{LEVEL_LABEL[l]}</option>
                ))}
              </optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-r`}>Region</label>
            <select id={`${ids}-r`} className="select" value={input.region} disabled={!loaded} onChange={(e) => set("region", e.target.value as Region | "")}>
              <option value="">Anywhere</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>{REGION_LABEL[r]}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-q`}>Keyword (optional)</label>
            <input id={`${ids}-q`} className="input" type="text" autoComplete="off" value={input.keyword} disabled={!loaded} onChange={(e) => set("keyword", e.target.value)} placeholder="For example react, finance or marketing" aria-describedby={`${ids}-q-hint`} />
            <p id={`${ids}-q-hint`} className={s.hint}>Only posts with this word in the title, company, place or skills are counted.</p>
          </div>
        </div>
        <div className="btn-row">
          <button type="submit" className="btn btn--primary" disabled={running || !loaded}>
            {running ? "Counting skills…" : "Show skills"}
          </button>
          <button type="button" className="btn btn--secondary" disabled={running} onClick={example}>
            Try an example
          </button>
        </div>
        <p className={s.hint}>Reads the newest posts on this site’s job list{date ? ` (updated ${date})` : ""}, up to {SAMPLE_MAX.toLocaleString("en")} of them, in your browser.</p>
      </form>

      <div aria-live="polite" className="sr-only">
        {running ? "Counting skills" : result ? `${result.skills.length} skills found in ${result.sample} posts.` : ""}
      </div>

      {running ? (
        <div className="tool-panel">
          <div className={s.result}>
            <Progress
              label={progress ? `Reading the newest matching posts: ${progress.read.toLocaleString("en")} of ${progress.target.toLocaleString("en")}` : "Loading the job list…"}
              done={progress?.read}
              target={progress?.target}
            />
            <Skeleton />
          </div>
        </div>
      ) : null}

      {error ? <IndexError error={error} /> : null}

      {done && result && !running ? (
        <div className={`tool-panel ${s.result}`}>
          <div className={s.resultHead}>
            <h2 ref={resultRef} tabIndex={-1} className={s.resultTitle}>Skills in demand</h2>
            <p>{describe(done.input)}</p>
            {result.sample > 0 ? (
              <p className={s.meta}>
                Counted in the <strong className="num">{result.sample.toLocaleString("en")}</strong> newest matching posts
                {done.read.complete
                  ? " (every match)"
                  : ` of ${done.read.exact ? "" : "about "}${done.read.total.toLocaleString("en")} matching`}
                {date ? `, from the job list updated ${date}` : ""}. {result.withSkills.toLocaleString("en")} of them list at least one skill tag.
              </p>
            ) : null}
            {done.read.sizeLimited ? (
              <p className={s.meta}>These posts are spread thinly through the list, so the count stopped early to stay quick. Widen the filters for a larger sample.</p>
            ) : null}
            {changed ? <p className={s.meta}>You changed the filters since this count. Show skills again to update it.</p> : null}
          </div>

          {result.sample === 0 ? (
            <div className={s.notice}>
              <p><strong>No posts match these filters.</strong> Try another region, a broader level, or remove the keyword.</p>
              <p>
                <button type="button" className="btn btn--secondary" onClick={() => { const next = { ...done.input, region: "" as const, keyword: "" }; setInput(next); void run(next); }}>
                  Count without region and keyword
                </button>
              </p>
            </div>
          ) : result.skills.length === 0 ? (
            <p>None of these posts list a skill tag. Try a broader field or level.</p>
          ) : (
            <>
              {result.sample < 30 ? <p className={s.meta}>This is a small sample, so one or two posts change the shares a lot.</p> : null}
              <BarList
                label="Skills by share of posts"
                ranked
                of={result.sample}
                items={shown.map((k) => ({
                  key: k.skill,
                  n: k.jobs,
                  note: formatShare(k.share),
                  label: (
                    <Link className={s.link} href={skillSearchHref(k.skill, done.input)} aria-label={`${k.label}: see jobs that list it`}>
                      {k.label}
                    </Link>
                  ),
                }))}
              />
              <p className={s.meta}>
                Percent of the counted posts that list the skill, then the number of posts. Select a skill to see those jobs.
              </p>
              <div className="btn-row">
                {result.skills.length > TOP_SKILLS ? (
                  <button type="button" className="btn btn--secondary" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
                    {showAll ? `Show the top ${TOP_SKILLS}` : `Show all ${result.skills.length} skills`}
                  </button>
                ) : null}
                <CopyButton text={listText} label="Copy list" />
                <button type="button" className="btn btn--secondary" onClick={() => downloadFile("skills-in-demand.csv", skillsToCsv(result), "text/csv;charset=utf-8")}>
                  Download CSV
                </button>
              </div>
            </>
          )}

          <p className="t-small muted">
            Skill tags are read from each post’s text when the job list is built, up to 8 per post, from a fixed list of common skills. A post can
            name a skill without requiring it, and skills outside that list are not counted. The list covers jobs on company career pages this
            site collects, not every job.
          </p>
        </div>
      ) : null}
    </>
  );
}
