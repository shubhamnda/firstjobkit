"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DEFAULT_TITLES, emptyEntry, newId, type Basics, type EntryOf, type Resume, type SectionKey } from "@/lib/resume/schema";
import { wordCount } from "@/lib/tools/resume-builder/tips";
import { BulletList } from "./BulletList";
import { AreaField, DateField, IconButton, IconChevron, IconDown, IconPlus, IconRemove, IconUp, ListField, TextField } from "./fields";
import styles from "./resume-builder.module.css";

/* ------------------------------------------------------------------ field definitions per section */

type FieldKind = "text" | "url" | "area" | "date" | "list" | "bullets";
interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  hint?: string;
  wide?: boolean;
}

const FIELDS: Record<SectionKey, FieldDef[]> = {
  education: [
    { key: "institution", label: "School, college or university", kind: "text", wide: true, placeholder: "University of Northbridge" },
    { key: "studyType", label: "Degree or qualification", kind: "text", placeholder: "BSc, B.Tech, BA, A levels" },
    { key: "area", label: "Field of study", kind: "text", placeholder: "Computer Science" },
    { key: "score", label: "Grade", kind: "text", placeholder: "GPA 3.7/4.0, CGPA 8.6/10, 2:1" },
    { key: "location", label: "Location", kind: "text", placeholder: "City, country" },
    { key: "startDate", label: "Start", kind: "date" },
    { key: "endDate", label: "End or expected", kind: "date", hint: "A future date shows as Expected" },
    { key: "courses", label: "Relevant coursework", kind: "list", placeholder: "Databases, Statistics, Marketing" },
  ],
  work: [
    { key: "position", label: "Job title", kind: "text", placeholder: "Software Engineering Intern" },
    { key: "name", label: "Organisation", kind: "text", placeholder: "Company name" },
    { key: "location", label: "Location", kind: "text", placeholder: "City, country or Remote" },
    { key: "url", label: "Website (optional)", kind: "url", placeholder: "company.com" },
    { key: "startDate", label: "Start", kind: "date" },
    { key: "endDate", label: "End", kind: "date", hint: "Leave empty if you still work here" },
    { key: "highlights", label: "What you did and what changed", kind: "bullets" },
  ],
  projects: [
    { key: "name", label: "Project name", kind: "text", placeholder: "Study Room Finder" },
    { key: "url", label: "Link", kind: "url", placeholder: "github.com/you/project" },
    { key: "keywords", label: "Tools and skills used", kind: "list", placeholder: "Python, React, Figma" },
    { key: "description", label: "One-line description (optional)", kind: "text", wide: true, placeholder: "A web app that shows free study rooms on campus" },
    { key: "startDate", label: "Start", kind: "date" },
    { key: "endDate", label: "End", kind: "date", hint: "Leave empty if ongoing" },
    { key: "highlights", label: "What you built and the result", kind: "bullets" },
  ],
  skills: [
    { key: "name", label: "Group", kind: "text", placeholder: "Languages, Tools, Design, Lab" },
    { key: "keywords", label: "Skills", kind: "list", placeholder: "Python, SQL, Excel" },
  ],
  awards: [
    { key: "title", label: "Award or achievement", kind: "text", wide: true, placeholder: "Dean's list, hackathon winner, scholarship" },
    { key: "awarder", label: "Awarded by", kind: "text", placeholder: "University, organiser" },
    { key: "date", label: "Date", kind: "date" },
    { key: "summary", label: "One line of context (optional)", kind: "text", wide: true, placeholder: "Top 5% of 400 students" },
  ],
  certificates: [
    { key: "name", label: "Certification", kind: "text", wide: true, placeholder: "AWS Certified Cloud Practitioner" },
    { key: "issuer", label: "Issuer", kind: "text", placeholder: "Amazon Web Services" },
    { key: "date", label: "Date", kind: "date" },
    { key: "url", label: "Verification link (optional)", kind: "url", wide: true, placeholder: "credly.com/badges/..." },
  ],
  volunteer: [
    { key: "position", label: "Role", kind: "text", placeholder: "Volunteer mentor, Society president" },
    { key: "organization", label: "Organisation", kind: "text", placeholder: "Code Club, student society" },
    { key: "startDate", label: "Start", kind: "date" },
    { key: "endDate", label: "End", kind: "date", hint: "Leave empty if ongoing" },
    { key: "highlights", label: "What you did and what changed", kind: "bullets" },
  ],
  languages: [
    { key: "language", label: "Language", kind: "text", placeholder: "Spanish" },
    { key: "fluency", label: "Level", kind: "text", placeholder: "Native, Fluent, B2" },
  ],
};

const ADD_LABEL: Record<SectionKey, string> = {
  education: "Add education",
  work: "Add experience",
  projects: "Add project",
  skills: "Add skill group",
  awards: "Add achievement",
  certificates: "Add certification",
  volunteer: "Add role",
  languages: "Add language",
};

const SECTION_HELP: Record<SectionKey, string> = {
  education: "Newest first. Add your grade if it helps you; leave it out if not.",
  work: "Internships, part-time jobs, research assistant roles and freelance work all count.",
  projects: "Coursework, personal and hackathon projects. Say what you built and what it achieved.",
  skills: "Group them so they scan fast. List tools you could be asked about in an interview.",
  awards: "Scholarships, competitions, rankings, dean's lists.",
  certificates: "Only ones that matter for the jobs you want.",
  volunteer: "Societies, clubs, volunteering and leadership roles.",
  languages: "Use the CEFR scale (A1 to C2) if you know it.",
};

type AnyEntry = { id: string } & Record<string, unknown>;

export function entryLabel(key: SectionKey, e: AnyEntry): string {
  const s = (k: string) => (typeof e[k] === "string" ? (e[k] as string).trim() : "");
  switch (key) {
    case "education": return [s("studyType"), s("institution")].filter(Boolean).join(", ");
    case "work": return [s("position"), s("name")].filter(Boolean).join(", ");
    case "projects": return s("name");
    case "skills": return s("name") || (Array.isArray(e.keywords) ? (e.keywords as string[]).filter((k) => k.trim()).slice(0, 3).join(", ") : "");
    case "awards": return s("title");
    case "certificates": return s("name");
    case "volunteer": return [s("position"), s("organization")].filter(Boolean).join(", ");
    case "languages": return [s("language"), s("fluency")].filter(Boolean).join(", ");
  }
}

/* ------------------------------------------------------------------ panels */

function PanelHead({ title, count, open, onToggle, controls, children }: { title: string; count?: string; open: boolean; onToggle: () => void; controls: string; children?: React.ReactNode }) {
  return (
    <div className={styles.panelHead}>
      <button type="button" className={styles.panelToggle} aria-expanded={open} aria-controls={controls} onClick={onToggle}>
        <span className={styles.panelTitle}>{title}</span>
        {count ? <span className={styles.count}>{count}</span> : null}
        <IconChevron className={styles.chev} />
      </button>
      {children}
    </div>
  );
}

export function BasicsPanel({ basics, onChange, open, onToggle }: { basics: Basics; onChange: (b: Basics) => void; open: boolean; onToggle: () => void }) {
  const bodyId = useId();
  const set = <K extends keyof Basics>(k: K, v: Basics[K]) => onChange({ ...basics, [k]: v });
  const setLoc = (k: keyof Basics["location"], v: string) => onChange({ ...basics, location: { ...basics.location, [k]: v } });
  const setProfile = (i: number, k: "network" | "url", v: string) =>
    onChange({ ...basics, profiles: basics.profiles.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });
  const sw = wordCount(basics.summary);

  return (
    <div className={`tool-panel ${styles.panel}`}>
      <PanelHead title="Name and contact" open={open} onToggle={onToggle} controls={bodyId} count={basics.name.trim() ? undefined : "Start here"} />
      <div id={bodyId} className={styles.panelBody} hidden={!open}>
        <div className={styles.fields}>
          <TextField label="Full name" value={basics.name} onChange={(v) => set("name", v)} autoComplete="name" placeholder="Alex Morgan" wide />
          <TextField label="Headline (optional)" value={basics.label} onChange={(v) => set("label", v)} placeholder="Computer science student, graduating 2026" wide />
          <TextField label="Email" type="email" value={basics.email} onChange={(v) => set("email", v)} autoComplete="email" placeholder="name@example.com" />
          <TextField label="Phone" type="tel" value={basics.phone} onChange={(v) => set("phone", v)} autoComplete="tel" placeholder="+44 7700 900123" hint="Include the country code if you apply abroad" />
          <TextField label="City" value={basics.location.city} onChange={(v) => setLoc("city", v)} autoComplete="address-level2" placeholder="Manchester" />
          <TextField label="Country or state" value={basics.location.region} onChange={(v) => setLoc("region", v)} placeholder="UK" />
          <TextField label="Website or portfolio (optional)" type="url" value={basics.url} onChange={(v) => set("url", v)} placeholder="yourname.dev" wide />
        </div>

        <div className={styles.bullets}>
          <span className="t-label">Profile links</span>
          {basics.profiles.map((p, i) => (
            <div key={p.id} className={styles.profile}>
              <TextField label="Site" value={p.network} onChange={(v) => setProfile(i, "network", v)} placeholder="LinkedIn" />
              <TextField label="Link" type="url" value={p.url} onChange={(v) => setProfile(i, "url", v)} placeholder={p.network.toLowerCase() === "github" ? "github.com/yourname" : "linkedin.com/in/yourname"} />
              <IconButton label={`Remove ${p.network || "link"}`} onClick={() => onChange({ ...basics, profiles: basics.profiles.filter((_, j) => j !== i) })}>
                <IconRemove />
              </IconButton>
            </div>
          ))}
          <div className={styles.addRow}>
            <button type="button" className={styles.addBtn} onClick={() => onChange({ ...basics, profiles: [...basics.profiles, { id: newId(), network: "", username: "", url: "" }] })}>
              <IconPlus />
              Add link
            </button>
          </div>
          <p className={styles.hint}>Write links out in full so an applicant tracking system can read them.</p>
        </div>

        <AreaField
          label="Summary (optional)"
          value={basics.summary}
          onChange={(v) => set("summary", v)}
          placeholder="Two lines: what you study or do, what you are good at, what you want next."
          hint={sw ? `${sw} words${sw > 60 ? ": aim for under 60" : ""}` : "Two or three sentences at most. Skip it if space is tight."}
        />
      </div>
    </div>
  );
}

export function SectionPanel<K extends SectionKey>({
  sectionKey,
  entries,
  title,
  onTitle,
  onChange,
  open,
  onToggle,
  onMove,
  canUp,
  canDown,
  onRemoved,
}: {
  sectionKey: K;
  entries: Resume[K];
  title: string;
  onTitle: (t: string) => void;
  onChange: (next: Resume[K]) => void;
  open: boolean;
  onToggle: () => void;
  onMove: (d: -1 | 1) => void;
  canUp: boolean;
  canDown: boolean;
  onRemoved: (label: string) => void;
}) {
  const bodyId = useId();
  const [focusId, setFocusId] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusId) bodyRef.current?.querySelector<HTMLElement>(`[data-entry="${focusId}"] :is(input, select, textarea)`)?.focus();
  }, [focusId]);
  const list = entries as unknown as AnyEntry[];
  const fields = FIELDS[sectionKey];
  const shown = title.trim() || DEFAULT_TITLES[sectionKey];

  const update = (next: AnyEntry[]) => onChange(next as unknown as Resume[K]);
  const setField = (i: number, k: string, v: unknown) => update(list.map((e, j) => (j === i ? { ...e, [k]: v } : e)));
  const moveEntry = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
  };
  const add = () => {
    const e = emptyEntry(sectionKey) as EntryOf<K> & AnyEntry;
    setFocusId(e.id);
    update([...list, e]);
  };

  return (
    <div className={`tool-panel ${styles.panel}`}>
      <PanelHead title={shown} open={open} onToggle={onToggle} controls={bodyId} count={list.length ? String(list.length) : "Empty"}>
        <div className={styles.iconBtns}>
          <IconButton label={`Move ${shown} up`} onClick={() => onMove(-1)} disabled={!canUp}>
            <IconUp />
          </IconButton>
          <IconButton label={`Move ${shown} down`} onClick={() => onMove(1)} disabled={!canDown}>
            <IconDown />
          </IconButton>
        </div>
      </PanelHead>

      <div id={bodyId} ref={bodyRef} className={styles.panelBody} hidden={!open}>
        <p className="t-small muted">{SECTION_HELP[sectionKey]}</p>
        <div className={styles.fields}>
          <TextField label="Heading on the resume" value={title} onChange={onTitle} placeholder={DEFAULT_TITLES[sectionKey]} hint="Standard headings are easiest for software to read" wide />
        </div>

        <div className={styles.entries}>
          {list.map((e, i) => {
            const label = entryLabel(sectionKey, e);
            return (
              <div key={e.id} className={styles.entry}>
                <div className={styles.entryHead}>
                  <span className={styles.entryLabel} data-empty={!label}>
                    {label || `New ${ADD_LABEL[sectionKey].replace(/^Add /, "")}`}
                  </span>
                  <div className={styles.iconBtns}>
                    <IconButton label={`Move ${label || "entry"} up`} onClick={() => moveEntry(i, -1)} disabled={i === 0}>
                      <IconUp />
                    </IconButton>
                    <IconButton label={`Move ${label || "entry"} down`} onClick={() => moveEntry(i, 1)} disabled={i === list.length - 1}>
                      <IconDown />
                    </IconButton>
                    <IconButton
                      label={`Remove ${label || "entry"}`}
                      onClick={() => {
                        update(list.filter((_, j) => j !== i));
                        onRemoved(label || "Entry");
                      }}
                    >
                      <IconRemove />
                    </IconButton>
                  </div>
                </div>
                <div className={styles.fields} data-entry={e.id}>
                  {fields.map((f) => {
                    const v = e[f.key];
                    switch (f.kind) {
                      case "text":
                      case "url":
                        return <TextField key={f.key} label={f.label} type={f.kind === "url" ? "url" : "text"} value={typeof v === "string" ? v : ""} placeholder={f.placeholder} hint={f.hint} wide={f.wide} onChange={(nv) => setField(i, f.key, nv)} />;
                      case "area":
                        return <AreaField key={f.key} label={f.label} value={typeof v === "string" ? v : ""} placeholder={f.placeholder} hint={f.hint} onChange={(nv) => setField(i, f.key, nv)} />;
                      case "date":
                        return <DateField key={f.key} label={f.label} hint={f.hint} value={typeof v === "string" ? v : ""} onChange={(nv) => setField(i, f.key, nv)} />;
                      case "list":
                        return <ListField key={f.key} label={f.label} value={Array.isArray(v) ? (v as string[]) : []} placeholder={f.placeholder} wide={f.wide ?? true} onChange={(nv) => setField(i, f.key, nv)} />;
                      case "bullets":
                        return <BulletList key={f.key} label={f.label} bullets={Array.isArray(v) ? (v as string[]) : []} onChange={(nv) => setField(i, f.key, nv)} />;
                    }
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.addRow}>
          <button type="button" className={styles.addBtn} onClick={add}>
            <IconPlus />
            {ADD_LABEL[sectionKey]}
          </button>
        </div>
      </div>
    </div>
  );
}
