"use client";

import { useId, useState } from "react";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import {
  EMPTY_FORM,
  EMPTY_PROJECT,
  MAX_PROJECTS,
  MIN_PROJECTS,
  SAMPLE_FORM,
  SKILL_GROUPS,
  type Project,
  type ReadmeForm,
  buildReadme,
  cleanUsername,
} from "@/lib/tools/github-readme/readme";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { MarkdownPreview } from "./MarkdownPreview";
import s from "./github-readme.module.css";

type View = "preview" | "markdown";

export function GithubReadme() {
  const [raw, setState] = useLocalStorage<ReadmeForm>("github-readme:v1", EMPTY_FORM);
  const f: ReadmeForm = {
    ...EMPTY_FORM,
    ...raw,
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    projects: raw.projects?.length ? raw.projects : EMPTY_FORM.projects,
  };
  const [view, setView] = useState<View>("preview");
  const ids = useId();

  const set = <K extends keyof ReadmeForm>(k: K, v: ReadmeForm[K]) => setState((prev) => ({ ...EMPTY_FORM, ...prev, [k]: v }));
  const setProject = (i: number, patch: Partial<Project>) =>
    setState((prev) => {
      const projects = [...(prev.projects?.length ? prev.projects : EMPTY_FORM.projects)];
      projects[i] = { ...projects[i], ...patch };
      return { ...EMPTY_FORM, ...prev, projects };
    });
  const addProject = () => setState((prev) => ({ ...EMPTY_FORM, ...prev, projects: [...(prev.projects ?? []), EMPTY_PROJECT].slice(0, MAX_PROJECTS) }));
  const removeProject = (i: number) =>
    setState((prev) => {
      const projects = (prev.projects ?? []).filter((_, k) => k !== i);
      while (projects.length < MIN_PROJECTS) projects.push(EMPTY_PROJECT);
      return { ...EMPTY_FORM, ...prev, projects };
    });
  const toggleSkill = (name: string) =>
    setState((prev) => {
      const cur = Array.isArray(prev.skills) ? prev.skills : [];
      return { ...EMPTY_FORM, ...prev, skills: cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name] };
    });

  const result = buildReadme(f);
  const issue = (field: string) => result.issues.find((x) => x.field === field)?.message;
  const user = cleanUsername(f.username);

  const errId = (field: string) => `${ids}-${field}-err`;
  const err = (field: string) =>
    issue(field) ? (
      <p id={errId(field)} className={s.err}>
        {issue(field)}
      </p>
    ) : null;

  return (
    <div className={w.layout}>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Profile details" className={w.stackLg}>
        <div className="tool-panel tool-panel--surface">
          <div className={w.stack}>
            <div className={w.head}>
              <h2 className="t-card">About you</h2>
              <div className="btn-row">
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setState(SAMPLE_FORM)}>
                  Try an example
                </button>
                {!result.empty && (
                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => setState(EMPTY_FORM)}>
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className={w.row2}>
              <div className="field">
                <label htmlFor={`${ids}-name`}>Name</label>
                <input id={`${ids}-name`} className="input" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={`${ids}-user`}>
                  GitHub user name <span className="muted">(optional)</span>
                </label>
                <input id={`${ids}-user`} className="input" autoComplete="off" spellCheck={false} value={f.username} placeholder="your-username" onChange={(e) => set("username", e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor={`${ids}-intro`}>One line about you</label>
              <input id={`${ids}-intro`} className="input" value={f.intro} maxLength={160} placeholder="e.g. Final-year computer science student who builds accessible web apps." onChange={(e) => set("intro", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor={`${ids}-work`}>
                Working on <span className="muted">(optional)</span>
              </label>
              <input id={`${ids}-work`} className="input" value={f.workingOn} placeholder="e.g. a timetable app for my university" onChange={(e) => set("workingOn", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor={`${ids}-learn`}>
                Learning <span className="muted">(optional)</span>
              </label>
              <input id={`${ids}-learn`} className="input" value={f.learning} placeholder="e.g. TypeScript and testing" onChange={(e) => set("learning", e.target.value)} />
            </div>
          </div>
        </div>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">Skills</legend>
          <div className={w.stack}>
            <p className={w.hint}>Pick the ones you can talk about in an interview. A short, honest list reads better than a long one.</p>
            {SKILL_GROUPS.map((g) => (
              <div key={g.id} className={w.stackSm} role="group" aria-labelledby={`${ids}-g-${g.id}`}>
                <p id={`${ids}-g-${g.id}`} className={s.groupName}>
                  {g.name}
                </p>
                <div className={w.chips}>
                  {g.skills.map((sk) => (
                    <button key={sk} type="button" className="chip" aria-pressed={f.skills.includes(sk)} onClick={() => toggleSkill(sk)}>
                      {sk}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="field">
              <label htmlFor={`${ids}-other`}>Other skills, separated by commas</label>
              <input id={`${ids}-other`} className="input" value={f.otherSkills} placeholder="e.g. Accessibility (WCAG), REST APIs" onChange={(e) => set("otherSkills", e.target.value)} />
            </div>
            <label className={w.check}>
              <input type="checkbox" checked={f.badges} onChange={(e) => set("badges", e.target.checked)} />
              <span>
                Show skills as badges
                <span className={`${w.hint} ${s.block}`}>Small shields.io images. Off keeps a plain list, which is easier to read and search.</span>
              </span>
            </label>
          </div>
        </fieldset>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">Projects</legend>
          <div className={w.stack}>
            <p className={w.hint}>Two to six of your best. Empty rows are left out.</p>
            {f.projects.map((p, i) => (
              <div key={i} className={s.project} role="group" aria-labelledby={`${ids}-p-${i}`}>
                <div className={s.projectHead}>
                  <span id={`${ids}-p-${i}`} className="t-label">
                    Project {i + 1}
                  </span>
                  {f.projects.length > MIN_PROJECTS && (
                    <button type="button" className={w.textBtn} onClick={() => removeProject(i)} aria-label={`Remove project ${i + 1}`}>
                      Remove
                    </button>
                  )}
                </div>
                <div className={w.row2}>
                  <div className="field">
                    <label htmlFor={`${ids}-pn-${i}`}>Name</label>
                    <input id={`${ids}-pn-${i}`} className="input" value={p.name} onChange={(e) => setProject(i, { name: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${ids}-pu-${i}`}>Link</label>
                    <input
                      id={`${ids}-pu-${i}`}
                      className="input"
                      inputMode="url"
                      spellCheck={false}
                      value={p.url}
                      placeholder="github.com/you/project"
                      onChange={(e) => setProject(i, { url: e.target.value })}
                      aria-invalid={issue(`project-${i}-url`) ? true : undefined}
                      aria-describedby={issue(`project-${i}-url`) ? errId(`project-${i}-url`) : undefined}
                    />
                    {err(`project-${i}-url`)}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor={`${ids}-pl-${i}`}>What it does, in one line</label>
                  <input id={`${ids}-pl-${i}`} className="input" value={p.line} maxLength={160} placeholder="e.g. A React app that turns course codes into a weekly timetable" onChange={(e) => setProject(i, { line: e.target.value })} />
                </div>
              </div>
            ))}
            <div>
              <button type="button" className="btn btn--secondary" onClick={addProject} disabled={f.projects.length >= MAX_PROJECTS}>
                {f.projects.length >= MAX_PROJECTS ? `Up to ${MAX_PROJECTS} projects` : "Add a project"}
              </button>
            </div>
          </div>
        </fieldset>

        <fieldset className={`tool-panel ${w.fieldset}`}>
          <legend className="t-card">Contact</legend>
          <div className={w.stack}>
            <div className="field">
              <label htmlFor={`${ids}-li`}>
                LinkedIn <span className="muted">(optional)</span>
              </label>
              <input
                id={`${ids}-li`}
                className="input"
                spellCheck={false}
                value={f.linkedin}
                placeholder="linkedin.com/in/your-name"
                onChange={(e) => set("linkedin", e.target.value)}
                aria-invalid={issue("linkedin") ? true : undefined}
                aria-describedby={issue("linkedin") ? errId("linkedin") : undefined}
              />
              {err("linkedin")}
            </div>
            <div className="field">
              <label htmlFor={`${ids}-pf`}>
                Portfolio or website <span className="muted">(optional)</span>
              </label>
              <input
                id={`${ids}-pf`}
                className="input"
                inputMode="url"
                spellCheck={false}
                value={f.portfolio}
                placeholder="yourname.dev"
                onChange={(e) => set("portfolio", e.target.value)}
                aria-invalid={issue("portfolio") ? true : undefined}
                aria-describedby={issue("portfolio") ? errId("portfolio") : undefined}
              />
              {err("portfolio")}
            </div>
            <div className="field">
              <label htmlFor={`${ids}-em`}>
                Email <span className="muted">(optional)</span>
              </label>
              <input
                id={`${ids}-em`}
                className="input"
                type="email"
                spellCheck={false}
                value={f.email}
                placeholder="you@example.com"
                onChange={(e) => set("email", e.target.value)}
                aria-invalid={issue("email") ? true : undefined}
                aria-describedby={`${ids}-em-hint${issue("email") ? ` ${errId("email")}` : ""}`}
              />
              {err("email")}
              <p id={`${ids}-em-hint`} className={w.hint}>
                Your README is public. Use an address you are happy for anyone to see.
              </p>
            </div>
          </div>
        </fieldset>
      </form>

      <section aria-labelledby={`${ids}-out-h`} className={`${w.stackLg} ${w.sticky}`}>
        <div className={w.head}>
          <h2 id={`${ids}-out-h`} className="t-h3">
            Your README
          </h2>
          <div className={s.toggle} role="group" aria-label="Show">
            <button type="button" className="chip" aria-pressed={view === "preview"} onClick={() => setView("preview")}>
              Preview
            </button>
            <button type="button" className="chip" aria-pressed={view === "markdown"} onClick={() => setView("markdown")}>
              Markdown
            </button>
          </div>
        </div>

        {view === "preview" ? (
          <div className={s.frame} tabIndex={0} role="region" aria-label="README preview">
            <MarkdownPreview markdown={result.markdown} />
          </div>
        ) : (
          <pre className={s.raw} tabIndex={0} aria-label="README Markdown">
            {result.markdown}
          </pre>
        )}
        {f.badges && view === "preview" && <p className={w.hint}>Badges load from shields.io on GitHub. The preview shows their names instead, so this page contacts no other site.</p>}

        <div className="btn-row">
          <CopyButton text={result.markdown} label="Copy Markdown" className="btn btn--primary" />
          <button type="button" className="btn btn--secondary" onClick={() => downloadFile("README.md", result.markdown, "text/markdown;charset=utf-8")}>
            Download README.md
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {result.issues.length ? `${result.issues.length} ${result.issues.length === 1 ? "link needs" : "links need"} fixing.` : ""}
        </p>

        <div className="tool-panel tool-panel--surface">
          <div className={w.stackSm}>
            <h3 className="t-card">Add it to your profile</h3>
            <p>
              On GitHub, create a public repository named exactly like your user name
              {user ? (
                <>
                  {" "}
                  (<span className="mono">{user}</span>, so the address is <span className="mono">github.com/{user}/{user}</span>)
                </>
              ) : null}
              . Add this file to it as <span className="mono">README.md</span>. It then shows at the top of your profile page.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
