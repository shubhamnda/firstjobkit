"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { Download, Monitor, Moon, Sun, Trash2, Upload } from "lucide-react";
import { useTheme, type Theme } from "@/lib/prefs";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { downloadFile } from "@/lib/useLocalStorage";

const PREFIX = "firstjobkit:";

function ourKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(PREFIX)) keys.push(k);
  }
  return keys.sort();
}

function usage(): string {
  try {
    const keys = ourKeys();
    const bytes = keys.reduce((n, k) => n + k.length + (localStorage.getItem(k)?.length ?? 0), 0) * 2;
    return `${keys.length} saved items · ${bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`}`;
  } catch {
    return "Storage is blocked in this browser";
  }
}

const noop = () => () => {};

export function SettingsView() {
  const [theme, setTheme] = useTheme();
  // stored as firstjobkit:analytics; the analytics loader in <head> reads it on the next page load
  const [analytics, setAnalytics] = useLocalStorage<boolean>("analytics", true);
  const [msg, setMsg] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [tick, setTick] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const summary = useSyncExternalStore(noop, () => `${usage()}#${tick}`, () => "").split("#")[0];

  const exportAll = () => {
    const data: Record<string, unknown> = {};
    for (const k of ourKeys()) {
      try {
        data[k] = JSON.parse(localStorage.getItem(k) ?? "null");
      } catch {
        data[k] = localStorage.getItem(k);
      }
    }
    downloadFile(`firstjobkit-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: "firstjobkit", version: 1, data }, null, 2), "application/json");
    setMsg("Backup downloaded.");
  };

  const importAll = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as { app?: string; data?: Record<string, unknown> };
      if (parsed.app !== "firstjobkit" || !parsed.data) throw new Error("not ours");
      let n = 0;
      for (const [k, v] of Object.entries(parsed.data)) {
        if (!k.startsWith(PREFIX)) continue;
        localStorage.setItem(k, JSON.stringify(v));
        n++;
      }
      setMsg(`Restored ${n} items. Reloading…`);
      setTimeout(() => window.location.reload(), 600);
    } catch {
      setMsg("That file is not a FirstJobKit backup.");
    }
  };

  const clearAll = () => {
    for (const k of ourKeys()) localStorage.removeItem(k);
    setConfirm(false);
    setTick((t) => t + 1);
    setMsg("Everything saved by FirstJobKit in this browser is gone. Reloading…");
    setTimeout(() => window.location.reload(), 600);
  };

  const themes: { id: Theme; label: string; icon: typeof Sun }[] = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "Match my device", icon: Monitor },
  ];

  return (
    <div style={{ display: "grid", gap: 20, maxWidth: 760 }}>
      <section className="tool-panel" aria-labelledby="theme-h" style={{ display: "grid", gap: 14 }}>
        <h2 id="theme-h" className="t-card">Theme</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }} role="radiogroup" aria-labelledby="theme-h">
          {themes.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" role="radio" aria-checked={theme === id} className="chip" aria-pressed={theme === id} onClick={() => setTheme(id)} style={{ minHeight: 42, padding: "0 16px", fontSize: 15 }}>
              <Icon size={17} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </section>

      <section className="tool-panel" aria-labelledby="stats-h" style={{ display: "grid", gap: 14 }}>
        <h2 id="stats-h" className="t-card">Anonymous usage statistics</h2>
        <p className="muted">
          We count page views and clicks with Google Analytics to see which tools help people. It never sees what you type
          or upload into a tool. Turn it off here and it stops loading on this browser.
        </p>
        <label style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 600 }}>
          <input type="checkbox" checked={analytics} onChange={(e) => {
            setAnalytics(e.target.checked);
            setMsg(e.target.checked ? "Usage statistics are on from the next page you open." : "Usage statistics are off for this browser.");
          }} style={{ width: 20, height: 20 }} />
          Share anonymous usage statistics
        </label>
      </section>

      <section className="tool-panel" aria-labelledby="data-h" style={{ display: "grid", gap: 14 }}>
        <h2 id="data-h" className="t-card">Your data</h2>
        <p className="muted">
          Your resume, tracker, stories, saved jobs and answers are kept in this browser only. Download a backup to move them
          to another device, then restore it there.
        </p>
        <p className="num" aria-live="polite">{summary}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="button" className="btn btn--primary" onClick={exportAll}>
            <Download size={18} aria-hidden="true" /> Download backup
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={18} aria-hidden="true" /> Restore a backup
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void importAll(f);
          }} />
        </div>
      </section>

      <section className="tool-panel" aria-labelledby="clear-h" style={{ display: "grid", gap: 14 }}>
        <h2 id="clear-h" className="t-card">Clear everything</h2>
        <p className="muted">Removes every resume, application, story and setting FirstJobKit saved in this browser. This cannot be undone.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {confirm ? (
            <>
              <button type="button" className="btn btn--primary" style={{ background: "var(--bad)", color: "#fff" }} onClick={clearAll}>
                <Trash2 size={18} aria-hidden="true" /> Yes, delete everything
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => setConfirm(false)}>Keep my data</button>
            </>
          ) : (
            <button type="button" className="btn btn--secondary" onClick={() => setConfirm(true)}>
              <Trash2 size={18} aria-hidden="true" /> Clear all saved data
            </button>
          )}
        </div>
      </section>
      {msg && <p role="status" className="tag tag--ok" style={{ width: "fit-content", padding: "8px 12px" }}>{msg}</p>}
    </div>
  );
}
