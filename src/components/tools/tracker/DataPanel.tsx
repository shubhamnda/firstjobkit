"use client";

import { useRef, useState } from "react";
import { downloadFile } from "@/lib/useLocalStorage";
import { todayISO } from "@/lib/tools/tracker/dates";
import { type ImportResult, fromCSV, fromJSON, mergeApps, toCSV, toJSON } from "@/lib/tools/tracker/io";
import type { Application } from "@/lib/tools/tracker/types";
import s from "./tracker.module.css";

export function DataPanel({ apps, onReplace }: { apps: Application[]; onReplace: (apps: Application[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const stamp = () => todayISO();

  const onFile = async (file: File) => {
    try {
      const text = await file.text();
      const isJSON = file.name.toLowerCase().endsWith(".json") || text.trim().startsWith("{") || text.trim().startsWith("[");
      const res: ImportResult = isJSON ? fromJSON(text) : fromCSV(text);
      if (!res.apps.length) {
        setMsg({ text: "No applications found in that file.", bad: true });
        return;
      }
      const merged = mergeApps(apps, res.apps);
      onReplace(merged.apps);
      const parts = [`Imported ${merged.added} new`];
      if (merged.updated) parts.push(`updated ${merged.updated}`);
      if (res.skipped) parts.push(`skipped ${res.skipped} empty ${res.skipped === 1 ? "row" : "rows"}`);
      setMsg({ text: `${parts.join(", ")}.` });
    } catch (e) {
      setMsg({ text: `Could not read that file. ${e instanceof Error ? e.message : ""}`.trim(), bad: true });
    }
  };

  return (
    <div className="tool-panel" aria-labelledby="data-h">
      <div className={s.stack}>
        <div className={s.stackSm}>
          <h2 id="data-h" className="t-card">
            Your data
          </h2>
          <p className="muted">
            Everything is saved in this browser only. Export a copy now and then, or to move to another device. A CSV opens in Excel,
            Google Sheets or Numbers, and imports back here.
          </p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" disabled={!apps.length} onClick={() => downloadFile(`applications-${stamp()}.csv`, toCSV(apps), "text/csv;charset=utf-8")}>
            Download CSV
          </button>
          <button type="button" className="btn btn--secondary" disabled={!apps.length} onClick={() => downloadFile(`applications-${stamp()}.json`, toJSON(apps), "application/json")}>
            Download JSON
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>
            Import CSV or JSON
          </button>
          <input
            ref={fileRef}
            className={s.fileInput}
            type="file"
            accept=".csv,.json,text/csv,application/json"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
              e.target.value = "";
            }}
          />
          {confirmClear ? (
            <span className={s.confirm} role="group" aria-label="Confirm clear all">
              <span className="t-small">
                Delete all {apps.length} {apps.length === 1 ? "application" : "applications"}? This cannot be undone.
              </span>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  onReplace([]);
                  setConfirmClear(false);
                  setMsg({ text: "All applications deleted." });
                }}
              >
                <span className={s.dangerText}>Delete all</span>
              </button>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setConfirmClear(false)}>
                Keep them
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn--secondary" disabled={!apps.length} onClick={() => setConfirmClear(true)}>
              Clear all
            </button>
          )}
        </div>
        <p className={`t-small ${msg?.bad ? s.bad : ""}`} aria-live="polite" role="status">
          {msg?.text ?? ""}
        </p>
        <p className="t-small muted">
          Importing adds new rows and updates rows with the same ID. Columns it reads: Company, Role, Stage, Location, Link, Date
          applied (YYYY-MM-DD), Source, Salary or stipend, Contact, Next step, Next step due, Resume version, Tags, Notes.
        </p>
      </div>
    </div>
  );
}
