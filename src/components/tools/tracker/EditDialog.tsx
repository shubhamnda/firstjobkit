"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate } from "@/lib/tools/tracker/dates";
import { cleanUrl, createApplication, findDuplicate, moveStage, splitTags } from "@/lib/tools/tracker/store";
import { type Application, SOURCES, STAGES, type SourceId, type StageId, stageName } from "@/lib/tools/tracker/types";
import s from "./tracker.module.css";

interface Draft {
  company: string;
  role: string;
  location: string;
  url: string;
  stage: StageId;
  dateApplied: string;
  source: SourceId | "";
  salary: string;
  contact: string;
  nextStep: string;
  nextStepDue: string;
  resumeVersion: string;
  tags: string;
  notes: string;
}

const toDraft = (a: Partial<Application>): Draft => ({
  company: a.company ?? "",
  role: a.role ?? "",
  location: a.location ?? "",
  url: a.url ?? "",
  stage: a.stage ?? "applied",
  dateApplied: a.dateApplied ?? "",
  source: a.source ?? "",
  salary: a.salary ?? "",
  contact: a.contact ?? "",
  nextStep: a.nextStep ?? "",
  nextStepDue: a.nextStepDue ?? "",
  resumeVersion: a.resumeVersion ?? "",
  tags: (a.tags ?? []).join(", "),
  notes: a.notes ?? "",
});

export function EditDialog({
  initial,
  existing,
  apps,
  today,
  onSave,
  onDelete,
  onClose,
}: {
  /** starting values (a partial draft for a new application) */
  initial: Partial<Application>;
  /** the stored application when editing; undefined when adding */
  existing?: Application;
  apps: Application[];
  today: string;
  onSave: (app: Application) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [d, setD] = useState<Draft>(() => toDraft(existing ?? initial));
  const [tried, setTried] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const errs = {
    company: !d.company.trim() ? "Add the company name." : "",
    role: !d.role.trim() ? "Add the role or job title." : "",
    url: d.url.trim() && !cleanUrl(d.url) ? "This does not look like a web link." : "",
  };
  const dup = findDuplicate(apps, d.company, d.role, existing?.id);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (errs.company || errs.role || errs.url) return;
    const fields = {
      company: d.company.trim(),
      role: d.role.trim(),
      location: d.location.trim(),
      url: cleanUrl(d.url),
      dateApplied: d.dateApplied,
      source: d.source,
      salary: d.salary.trim(),
      contact: d.contact.trim(),
      nextStep: d.nextStep.trim(),
      nextStepDue: d.nextStepDue,
      resumeVersion: d.resumeVersion.trim(),
      tags: splitTags(d.tags),
      notes: d.notes.trim(),
    };
    if (existing) {
      const moved = moveStage({ ...existing, ...fields }, d.stage, today);
      onSave({ ...moved, dateApplied: fields.dateApplied || moved.dateApplied, updatedAt: new Date().toISOString(), example: undefined });
    } else {
      onSave(createApplication({ ...fields, stage: d.stage, dateApplied: fields.dateApplied || (d.stage !== "saved" ? today : "") }, today));
    }
    ref.current?.close();
  };

  const fieldErr = (k: "company" | "role" | "url") =>
    tried && errs[k] ? (
      <p id={`ed-${k}-err`} className={s.error}>
        {errs[k]}
      </p>
    ) : null;

  const title = existing ? `${existing.company}, ${existing.role}` : "New application";

  return (
    <dialog ref={ref} className={s.dialog} aria-labelledby="ed-title" onClose={onClose}>
      <form className={s.dialogForm} onSubmit={save} noValidate>
        <div className={s.dialogHead}>
          <h2 id="ed-title">{existing ? "Edit application" : "New application"}</h2>
          <button type="button" className={s.iconBtn} onClick={() => ref.current?.close()} aria-label="Close without saving">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
        </div>

        <div className={s.dialogBody}>
          <p className="sr-only">{title}</p>
          <div className={s.formGrid}>
            <div className="field">
              <label htmlFor="ed-company">Company</label>
              <input id="ed-company" className="input" value={d.company} onChange={(e) => set("company", e.target.value)} autoComplete="off" required aria-invalid={tried && !!errs.company} aria-describedby={tried && errs.company ? "ed-company-err" : undefined} />
              {fieldErr("company")}
            </div>
            <div className="field">
              <label htmlFor="ed-role">Role</label>
              <input id="ed-role" className="input" value={d.role} onChange={(e) => set("role", e.target.value)} autoComplete="off" required aria-invalid={tried && !!errs.role} aria-describedby={tried && errs.role ? "ed-role-err" : undefined} />
              {fieldErr("role")}
            </div>
            {dup && (
              <p className={`${s.wideField} ${s.warnNote}`} role="status">
                You already track {dup.company}, {dup.role} ({stageName(dup.stage)}).
              </p>
            )}
            <div className="field">
              <label htmlFor="ed-stage">Stage</label>
              <select id="ed-stage" className="select" value={d.stage} onChange={(e) => set("stage", e.target.value as StageId)}>
                {STAGES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ed-applied">Date applied</label>
              <input id="ed-applied" className="input" type="date" value={d.dateApplied} onChange={(e) => set("dateApplied", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ed-location">Location</label>
              <input id="ed-location" className="input" value={d.location} onChange={(e) => set("location", e.target.value)} placeholder="City, country or Remote" />
            </div>
            <div className="field">
              <label htmlFor="ed-source">Source</label>
              <select id="ed-source" className="select" value={d.source} onChange={(e) => set("source", e.target.value as SourceId | "")}>
                <option value="">Not set</option>
                {SOURCES.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div className={`field ${s.wideField}`}>
              <label htmlFor="ed-url">Link to the job post</label>
              <input id="ed-url" className="input" type="url" inputMode="url" value={d.url} onChange={(e) => set("url", e.target.value)} placeholder="https://" aria-invalid={tried && !!errs.url} aria-describedby={tried && errs.url ? "ed-url-err" : undefined} />
              {fieldErr("url")}
            </div>
            <div className="field">
              <label htmlFor="ed-salary">Salary or stipend</label>
              <input id="ed-salary" className="input" value={d.salary} onChange={(e) => set("salary", e.target.value)} placeholder="e.g. €1,900 / month" />
            </div>
            <div className="field">
              <label htmlFor="ed-contact">Contact person</label>
              <input id="ed-contact" className="input" value={d.contact} onChange={(e) => set("contact", e.target.value)} placeholder="Name, role, email" />
            </div>
            <div className="field">
              <label htmlFor="ed-next">Next step</label>
              <input id="ed-next" className="input" value={d.nextStep} onChange={(e) => set("nextStep", e.target.value)} placeholder="e.g. Follow up with recruiter" />
            </div>
            <div className="field">
              <label htmlFor="ed-due">Next step due</label>
              <input id="ed-due" className="input" type="date" value={d.nextStepDue} onChange={(e) => set("nextStepDue", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ed-resume">Resume version</label>
              <input id="ed-resume" className="input" value={d.resumeVersion} onChange={(e) => set("resumeVersion", e.target.value)} placeholder="e.g. Data v3" />
            </div>
            <div className="field">
              <label htmlFor="ed-tags">Tags</label>
              <input id="ed-tags" className="input" value={d.tags} onChange={(e) => set("tags", e.target.value)} placeholder="Separate with commas" />
            </div>
            <div className={`field ${s.wideField}`}>
              <label htmlFor="ed-notes">Notes</label>
              <textarea id="ed-notes" className={`textarea ${s.notesArea}`} rows={4} value={d.notes} onChange={(e) => set("notes", e.target.value)} />
            </div>
          </div>

          {existing && existing.history.length > 0 && (
            <div className="field">
              <span className="field__label">Stage history</span>
              <ol className={s.history}>
                {existing.history.map((h, i) => (
                  <li key={i} className="tag">
                    {stageName(h.stage)}, {formatDate(h.date)}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className={s.dialogFoot}>
          {existing ? (
            confirmDelete ? (
              <div className={s.confirm} role="group" aria-label="Confirm delete">
                <span className="t-small">Delete this application?</span>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => { onDelete(existing.id); ref.current?.close(); }}>
                  <span className={s.dangerText}>Delete it</span>
                </button>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setConfirmDelete(true)}>
                Delete application
              </button>
            )
          ) : (
            <span />
          )}
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={() => ref.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              {existing ? "Save changes" : "Add application"}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
