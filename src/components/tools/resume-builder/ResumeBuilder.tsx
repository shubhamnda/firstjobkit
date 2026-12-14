"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { buildDoc, docToPlainText } from "@/lib/resume/format";
import { sampleResume } from "@/lib/resume/sample";
import {
  DEFAULT_SETTINGS,
  emptyResume,
  fromJsonResume,
  repairResume,
  repairSettings,
  toJsonResume,
  type FontChoice,
  type PaperSize,
  type Resume,
  type ResumeSettings,
  type SectionKey,
  type TemplateId,
} from "@/lib/resume/schema";
import { PAPER, PT_TO_PX, TEMPLATE_LIST, TEMPLATES } from "@/lib/resume/templates";
import { REGION_NOTES, resumeChecks } from "@/lib/tools/resume-builder/tips";
import { copyText, downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { BasicsPanel, SectionPanel } from "./Editor";
import { Preview, printResume } from "./Preview";
import styles from "./resume-builder.module.css";

const INITIAL_RESUME = emptyResume();

/** Cheap shape check so data saved by this app is used as is (repair only runs on odd data). */
function looksValid(r: unknown): r is Resume {
  if (typeof r !== "object" || r === null) return false;
  const o = r as Record<string, unknown>;
  const b = o.basics as Record<string, unknown> | undefined;
  return (
    !!b && Array.isArray(b.profiles) && typeof b.location === "object" && b.location !== null &&
    ["education", "work", "projects", "skills", "awards", "certificates", "volunteer", "languages"].every((k) => Array.isArray(o[k])) &&
    typeof o.extra === "object" && o.extra !== null
  );
}

function isEmpty(r: Resume): boolean {
  const b = r.basics;
  return !b.name.trim() && !b.email.trim() && !b.summary.trim() && !r.education.length && !r.work.length && !r.projects.length && !r.skills.length;
}

function fileBase(name: string): string {
  const n = name.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return n ? `${n}-Resume` : "Resume";
}

type Confirm = "example" | "clear" | null;

export function ResumeBuilder() {
  const [rawResume, setRawResume, loaded] = useLocalStorage<Resume>("resume:v1", INITIAL_RESUME);
  const [rawSettings, setRawSettings] = useLocalStorage<ResumeSettings>("resume-builder:settings:v1", DEFAULT_SETTINGS);
  const resume = useMemo(() => (looksValid(rawResume) ? rawResume : repairResume(rawResume)), [rawResume]);
  const settings = useMemo(() => repairSettings(rawSettings), [rawSettings]);

  const setResume = useCallback(
    (fn: (r: Resume) => Resume) => setRawResume((prev) => fn(looksValid(prev) ? prev : repairResume(prev))),
    [setRawResume],
  );
  const setSettings = useCallback(
    (patch: Partial<ResumeSettings>) => setRawSettings((prev) => ({ ...repairSettings(prev), ...patch })),
    [setRawSettings],
  );

  const [view, setView] = useState<"edit" | "preview">("edit");
  const [open, setOpen] = useState<Record<string, boolean>>({ basics: true });
  const [status, setStatus] = useState("");
  const [undo, setUndo] = useState<Resume | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busy, setBusy] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((msg: string, keepUndo = false) => {
    setStatus(msg);
    if (!keepUndo) setUndo(null);
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => {
      setStatus("");
      setUndo(null);
      setConfirm(null);
    }, keepUndo ? 8000 : 4000);
  }, []);

  const doc = useMemo(() => buildDoc(resume, settings), [resume, settings]);
  const t = TEMPLATES[settings.template];
  const perPage = (PAPER[settings.paper].h - 2 * t.marginY) * PT_TO_PX;
  const pages = contentHeight ? contentHeight / perPage : 1;
  const checks = useMemo(() => resumeChecks(resume, doc, pages), [resume, doc, pages]);
  const region = REGION_NOTES.find((r) => r.id === settings.region) ?? REGION_NOTES[0];
  const empty = isEmpty(resume);

  /* ---------------------------------------------------------------- actions */

  const downloadPdf = async () => {
    setBusy(true);
    say("Making your PDF…");
    try {
      const { renderResumePdf } = await import("./ResumePdf");
      const blob = await renderResumePdf({ doc, template: settings.template, font: settings.font, paper: settings.paper });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileBase(resume.basics.name)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      say("PDF downloaded. Check it with the PDF readability test.");
    } catch {
      say("The PDF could not be made in this browser. Try Print and choose Save as PDF.");
    } finally {
      setBusy(false);
    }
  };

  const downloadJson = () => {
    downloadFile(`${fileBase(resume.basics.name)}.json`, JSON.stringify(toJsonResume(resume, settings), null, 2), "application/json");
    say("JSON Resume file downloaded. Keep it to edit your resume later.");
  };

  const importJson = async (file: File) => {
    try {
      const text = await file.text();
      const { resume: next, settings: s } = fromJsonResume(JSON.parse(text));
      setUndo(resume);
      setRawResume(next);
      if (Object.keys(s).length) setSettings(s);
      say(`Imported ${file.name}.`, true);
    } catch (e) {
      say(e instanceof SyntaxError ? "That file is not valid JSON." : e instanceof Error ? e.message : "That file could not be read.");
    }
  };

  const copyPlain = async () => {
    const ok = await copyText(docToPlainText(doc));
    say(ok ? "Copied as plain text" : "Copy failed: your browser blocked the clipboard.");
  };

  const print = () => {
    if (!printResume({ template: settings.template, paper: settings.paper, font: settings.font })) say("Open the preview first, then print.");
  };

  const loadExample = () => {
    if (!empty && confirm !== "example") {
      setConfirm("example");
      say("This replaces what you have written. Select Try an example again to confirm.");
      return;
    }
    setConfirm(null);
    setUndo(empty ? null : resume);
    setRawResume(sampleResume());
    setOpen({ basics: true, work: true });
    say("Example loaded: Alex Morgan is invented. Replace every detail with your own.", !empty);
  };

  const clearAll = () => {
    if (confirm !== "clear") {
      setConfirm("clear");
      say("This clears every field. Select Start over again to confirm.");
      return;
    }
    setConfirm(null);
    setUndo(resume);
    setRawResume(emptyResume());
    setOpen({ basics: true });
    say("Cleared.", true);
  };

  const moveSection = (key: SectionKey, d: -1 | 1) => {
    const order = [...settings.order];
    const i = order.indexOf(key);
    const j = i + d;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setSettings({ order });
    say(`Moved ${d < 0 ? "up" : "down"}.`);
  };

  /* ---------------------------------------------------------------- render */

  const chipGroup = <T extends string>(label: string, value: T, items: { id: T; name: string }[], onPick: (v: T) => void) => (
    <div className={styles.group} role="group" aria-label={label}>
      <span className={styles.groupLabel} aria-hidden="true">{label}</span>
      {items.map((it) => (
        <button key={it.id} type="button" className="chip" aria-pressed={value === it.id} onClick={() => onPick(it.id)}>
          {it.name}
        </button>
      ))}
    </div>
  );

  if (!loaded) {
    return (
      <div className="tool-panel tool-panel--surface" aria-busy="true">
        <p className="muted">Loading your saved resume…</p>
      </div>
    );
  }

  return (
    <>
      <div className={`tool-panel tool-panel--surface ${styles.toolbar}`}>
        <div className={styles.controls}>
          {chipGroup<TemplateId>("Template", settings.template, TEMPLATE_LIST.map((x) => ({ id: x.id, name: x.name })), (v) => setSettings({ template: v }))}
          {chipGroup<PaperSize>("Paper", settings.paper, [{ id: "A4", name: "A4" }, { id: "LETTER", name: "US Letter" }], (v) => setSettings({ paper: v }))}
          {chipGroup<FontChoice>("Font", settings.font, [{ id: "sans", name: "Sans (Helvetica)" }, { id: "serif", name: "Serif (Times)" }], (v) => setSettings({ font: v }))}
        </div>
        <p className="t-small muted">{t.description} Single column, real text, standard headings: safe for applicant tracking systems.</p>
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={print}>Print</button>
          <button type="button" className="btn btn--secondary" onClick={copyPlain}>Copy as plain text</button>
          <button type="button" className="btn btn--secondary" onClick={downloadJson}>Download JSON</button>
          <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>Import JSON</button>
          <button type="button" className="btn btn--secondary" onClick={loadExample}>Try an example</button>
          {!empty ? <button type="button" className="btn btn--secondary" onClick={clearAll}>Start over</button> : null}
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importJson(f);
              e.target.value = "";
            }}
          />
        </div>
        <div className={styles.status} aria-live="polite">
          {status ? <span>{status}</span> : <span>Saved in this browser as you type. Download JSON to keep a copy or move devices.</span>}
          {undo ? (
            <button
              type="button"
              className={styles.inlineBtn}
              onClick={() => {
                setRawResume(undo);
                setUndo(null);
                say("Restored.");
              }}
            >
              Undo
            </button>
          ) : null}
        </div>
      </div>

      <div className={styles.viewToggle} role="group" aria-label="Show">
        <button type="button" className="chip" aria-pressed={view === "edit"} onClick={() => setView("edit")}>Edit</button>
        <button type="button" className="chip" aria-pressed={view === "preview"} onClick={() => setView("preview")}>
          Preview{pages > 1.02 ? ` (${pages.toFixed(1)} pages)` : ""}
        </button>
        <button type="button" className={`btn btn--primary ${styles.toggleDl}`} onClick={downloadPdf} disabled={busy} aria-busy={busy}>
          {busy ? "Making PDF…" : "Download PDF"}
        </button>
      </div>

      <div className={styles.layout} data-view={view}>
        <div className={styles.editCol}>
          {empty ? (
            <div className="tool-panel tool-panel--surface">
              <p>Start with your name and education, then add projects and experience. Or load the example to see a finished one-page resume.</p>
              <div className="btn-row" style={{ marginTop: "var(--s-4)" }}>
                <button type="button" className="btn btn--secondary" onClick={loadExample}>Try an example</button>
              </div>
            </div>
          ) : null}

          <BasicsPanel
            basics={resume.basics}
            open={!!open.basics}
            onToggle={() => setOpen((o) => ({ ...o, basics: !o.basics }))}
            onChange={(b) => setResume((r) => ({ ...r, basics: b }))}
          />

          {settings.order.map((key, i) => (
            <SectionPanel
              key={key}
              sectionKey={key}
              entries={resume[key]}
              title={settings.titles[key] ?? ""}
              onTitle={(v) => setSettings({ titles: { ...settings.titles, [key]: v } })}
              onChange={(next) => setResume((r) => ({ ...r, [key]: next }))}
              open={!!open[key]}
              onToggle={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
              onMove={(d) => moveSection(key, d)}
              canUp={i > 0}
              canDown={i < settings.order.length - 1}
              onRemoved={(label) => {
                setUndo(resume);
                say(`Removed ${label}.`, true);
              }}
            />
          ))}
        </div>

        <div className={styles.previewCol} aria-label="Resume preview" role="region">
          <div className={styles.previewHead}>
            <div className={styles.pageInfo} aria-live="polite">
              {pages > 1.02 ? (
                <span className="tag tag--warn">About {pages.toFixed(1)} pages</span>
              ) : (
                <span className="tag tag--ok">1 page</span>
              )}
              <span>{pages > 1.02 ? "Trim to one page if you can." : `${PAPER[settings.paper].label}, ${t.name}`}</span>
            </div>
            <button type="button" className="btn btn--primary" onClick={downloadPdf} disabled={busy} aria-busy={busy}>
              {busy ? "Making PDF…" : "Download PDF"}
            </button>
          </div>

          <Preview doc={doc} options={{ template: settings.template, paper: settings.paper, font: settings.font }} contentHeight={contentHeight} onContentHeight={setContentHeight} />
          <p className="t-small muted">Page length is an estimate from the preview. The PDF uses the same sizes.</p>

          <div className="tool-panel">
            <h2 className="t-card" style={{ marginBottom: "var(--s-4)" }}>Resume checks</h2>
            <ul className={styles.checks}>
              {checks.map((c) => (
                <li key={c.id} className={styles.check}>
                  <span className={`tag tag--${c.level}`}>{c.level === "ok" ? "Done" : c.level === "warn" ? "Improve" : "Missing"}</span>
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="tool-panel">
            <h2 className="t-card" style={{ marginBottom: "var(--s-4)" }}>Regional notes</h2>
            <div className="field" style={{ marginBottom: "var(--s-4)" }}>
              <label htmlFor="rb-region">Where you are applying</label>
              <select id="rb-region" className="select" value={region.id} onChange={(e) => setSettings({ region: e.target.value })}>
                {REGION_NOTES.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <ul className={styles.notes}>
              {region.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
