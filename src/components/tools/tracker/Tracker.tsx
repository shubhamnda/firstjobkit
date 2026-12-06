"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { todayISO } from "@/lib/tools/tracker/dates";
import { sampleApplications } from "@/lib/tools/tracker/sample";
import {
  TRACKER_CHANGE_EVENT,
  TRACKER_KEY,
  TRACKER_STORAGE_KEY,
  cleanUrl,
  createApplication,
  findDuplicate,
  moveStage,
  normalizeApplication,
  readTracker,
} from "@/lib/tools/tracker/store";
import { type Application, STAGES, type StageId, stageName } from "@/lib/tools/tracker/types";
import { Board } from "./Board";
import { DataPanel } from "./DataPanel";
import { EditDialog } from "./EditDialog";
import { useMediaQuery, useToday } from "./hooks";
import { ListView } from "./ListView";
import { Overview } from "./Overview";
import s from "./tracker.module.css";

type View = "board" | "list";
interface UiState {
  view: View;
  collapsed: StageId[];
}

const normalizeList = (raw: unknown): Application[] =>
  Array.isArray(raw) ? raw.map(normalizeApplication).filter((a): a is Application => a !== null) : [];

export function Tracker() {
  const [raw, setRaw, loaded] = useLocalStorage<Application[]>(TRACKER_KEY, []);
  const [ui, setUi] = useLocalStorage<UiState>("tracker:ui:v1", { view: "board", collapsed: ["withdrawn"] });
  const apps = useMemo(() => normalizeList(raw), [raw]);
  const today = useToday();
  const mobile = useMediaQuery("(max-width: 767px)");

  const [editing, setEditing] = useState<{ id?: string; initial: Partial<Application> } | null>(null);
  const [announce, setAnnounce] = useState("");

  const update = useCallback((fn: (list: Application[]) => Application[]) => setRaw((prev) => fn(normalizeList(prev))), [setRaw]);

  // stay in step with other tabs and with addToTracker() calls from other pages
  useEffect(() => {
    const reload = () => setRaw(readTracker());
    const onStorage = (e: StorageEvent) => {
      if (e.key === TRACKER_STORAGE_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(TRACKER_CHANGE_EVENT, reload);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(TRACKER_CHANGE_EVENT, reload);
    };
  }, [setRaw]);

  const move = useCallback(
    (id: string, stage: StageId) => {
      const a = apps.find((x) => x.id === id);
      if (!a || a.stage === stage) return;
      update((list) => list.map((x) => (x.id === id ? moveStage(x, stage, todayISO()) : x)));
      setAnnounce(`Moved ${a.company} to ${stageName(stage)}.`);
    },
    [apps, update],
  );

  const open = useCallback((id: string) => setEditing({ id, initial: {} }), []);

  const save = (app: Application) => {
    update((list) => (list.some((x) => x.id === app.id) ? list.map((x) => (x.id === app.id ? app : x)) : [...list, app]));
    setAnnounce(`Saved ${app.company}.`);
  };

  const remove = (id: string) => {
    const a = apps.find((x) => x.id === id);
    update((list) => list.filter((x) => x.id !== id));
    if (a) setAnnounce(`Deleted ${a.company}, ${a.role}.`);
  };

  const toggleCollapse = (stage: StageId) =>
    setUi((u) => ({ ...u, collapsed: u.collapsed.includes(stage) ? u.collapsed.filter((c) => c !== stage) : [...u.collapsed, stage] }));

  const examples = apps.filter((a) => a.example).length;
  const editingApp = editing?.id ? apps.find((a) => a.id === editing.id) : undefined;
  const view: View = mobile ? "list" : ui.view;

  return (
    <>
      <p className="sr-only" aria-live="polite" role="status">
        {announce}
      </p>

      <QuickAdd
        apps={apps}
        onAdd={(app) => {
          update((list) => [...list, app]);
          setAnnounce(`Added ${app.company} to ${stageName(app.stage)}.`);
        }}
        onOpen={open}
        onMore={(initial) => setEditing({ initial })}
      />

      {!loaded ? (
        <div className="tool-panel" aria-busy="true">
          <p className="muted">Loading your applications…</p>
        </div>
      ) : apps.length === 0 ? (
        <div className="tool-panel tool-panel--surface">
          <div className={s.stack}>
            <h2 className="t-card">No applications yet</h2>
            <p className="measure">
              Add the jobs you have applied to, or want to. Move each one across the board as things change, and keep the next step and
              its date on the card so nothing slips. To see how it works first, load six example applications.
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn--secondary" onClick={() => update((list) => [...list, ...sampleApplications(todayISO())])}>
                Try an example
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {examples > 0 && (
            <div className="tool-panel tool-panel--surface">
              <div className={s.notice}>
                <p>
                  {examples === apps.length ? "These are" : `${examples} of these are`} made-up example applications. Remove them when you
                  start adding your own.
                </p>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => update((list) => list.filter((a) => !a.example))}>
                  Remove examples
                </button>
              </div>
            </div>
          )}
          <Overview apps={apps} today={today} onOpen={open} />
        </>
      )}

      {loaded && (
        <div className={s.stack}>
          <div className={s.toolbar}>
            <h2 className="t-h3">{view === "board" ? "Board" : "All applications"}</h2>
            {!mobile && (
              <div className="tabs" role="tablist" aria-label="View">
                {(["board", "list"] as View[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    className="tab"
                    id={`tab-${v}`}
                    aria-selected={view === v}
                    aria-controls="tracker-view"
                    onClick={() => setUi((u) => ({ ...u, view: v }))}
                  >
                    {v === "board" ? "Board" : "List"}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div id="tracker-view" role={mobile ? undefined : "tabpanel"} aria-labelledby={mobile ? undefined : `tab-${view}`}>
            {view === "board" ? (
              <>
                <p className={`t-small muted ${s.hint}`}>
                  Drag a card to another column, or use its stage menu. Select a company name to edit the details.
                </p>
                <Board apps={apps} today={today} collapsed={ui.collapsed} onToggleCollapse={toggleCollapse} onOpen={open} onMove={move} />
              </>
            ) : (
              <ListView apps={apps} today={today} mobile={mobile} onOpen={open} onMove={move} />
            )}
          </div>
        </div>
      )}

      {loaded && <DataPanel apps={apps} onReplace={(list) => setRaw(list)} />}

      {editing && (editing.id ? editingApp : true) && (
        <EditDialog
          key={editing.id ?? "new"}
          initial={editing.initial}
          existing={editingApp}
          apps={apps}
          today={today || todayISO()}
          onSave={save}
          onDelete={remove}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------------- quick add */

function QuickAdd({
  apps,
  onAdd,
  onOpen,
  onMore,
}: {
  apps: Application[];
  onAdd: (app: Application) => void;
  onOpen: (id: string) => void;
  onMore: (initial: Partial<Application>) => void;
}) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [stage, setStage] = useState<StageId>("applied");
  const [url, setUrl] = useState("");
  const [tried, setTried] = useState(false);
  const [dup, setDup] = useState<Application | null>(null);
  const [added, setAdded] = useState<Application | null>(null);
  const companyRef = useRef<HTMLInputElement>(null);

  const missing = !company.trim() || !role.trim();

  const add = (force = false) => {
    setTried(true);
    if (missing) {
      (company.trim() ? document.getElementById("qa-role") : companyRef.current)?.focus();
      return;
    }
    const existing = findDuplicate(apps, company, role);
    if (existing && !force) {
      setDup(existing);
      return;
    }
    const app = createApplication({ company, role, stage, url: cleanUrl(url) }, todayISO());
    onAdd(app);
    setAdded(app);
    setDup(null);
    setTried(false);
    setCompany("");
    setRole("");
    setUrl("");
    companyRef.current?.focus();
  };

  return (
    <form
      className="tool-panel tool-panel--surface"
      onSubmit={(e) => {
        e.preventDefault();
        add();
      }}
      aria-labelledby="qa-h"
      noValidate
    >
      <div className={s.quick}>
        <h2 id="qa-h" className="t-card">
          Add an application
        </h2>
        <div className={s.quickFields}>
          <div className="field">
            <label htmlFor="qa-company">Company</label>
            <input
              ref={companyRef}
              id="qa-company"
              className="input"
              value={company}
              onChange={(e) => {
                setCompany(e.target.value);
                setDup(null);
              }}
              autoComplete="organization"
              aria-invalid={tried && !company.trim()}
              aria-describedby={tried && missing ? "qa-err" : undefined}
            />
          </div>
          <div className="field">
            <label htmlFor="qa-role">Role</label>
            <input
              id="qa-role"
              className="input"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setDup(null);
              }}
              autoComplete="off"
              aria-invalid={tried && !role.trim()}
              aria-describedby={tried && missing ? "qa-err" : undefined}
            />
          </div>
          <div className="field">
            <label htmlFor="qa-stage">Stage</label>
            <select id="qa-stage" className="select" value={stage} onChange={(e) => setStage(e.target.value as StageId)}>
              {STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="qa-url">Link (optional)</label>
            <input id="qa-url" className="input" type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
          </div>
          <button type="submit" className="btn btn--primary">
            Add application
          </button>
        </div>

        <div aria-live="polite">
          {tried && missing && (
            <p id="qa-err" className={s.error}>
              Add {!company.trim() && !role.trim() ? "a company and a role" : !company.trim() ? "the company" : "the role"} first.
            </p>
          )}
          {dup && (
            <div className={s.notice}>
              <p className={s.warnNote}>
                You already track {dup.company}, {dup.role} ({stageName(dup.stage)}).
              </p>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => onOpen(dup.id)}>
                Open that one
              </button>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => add(true)}>
                Add anyway
              </button>
            </div>
          )}
          {added && !dup && !(tried && missing) && (
            <div className={s.notice}>
              <p className="t-small">
                Added {added.company} to {stageName(added.stage)}.
              </p>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => onOpen(added.id)}>
                Add details
              </button>
            </div>
          )}
        </div>
        {!added && !dup && (
          <p className="t-small muted">
            Need dates, salary, a contact or notes now?{" "}
            <button
              type="button"
              className={s.inlineLink}
              onClick={() => onMore({ company, role, stage, url })}
            >
              Open the full form
            </button>
          </p>
        )}
      </div>
    </form>
  );
}
