"use client";

import { useSyncExternalStore } from "react";
import { formatDuration, type HistoryEntry } from "@/lib/tools/aptitude-practice/practice";
import { sectionName } from "@/lib/tools/aptitude-practice/types";
import s from "./aptitude-practice.module.css";

const noop = () => () => {};

/** Past attempts, newest first. Dates are formatted only in the browser, in the user's locale. */
export function History({ entries, onClear }: { entries: HistoryEntry[]; onClear: () => void }) {
  const client = useSyncExternalStore(noop, () => true, () => false);
  if (!client || entries.length === 0) return null;
  const fmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const best = Math.max(...entries.filter((e) => !e.retry).map((e) => e.percent), -1);

  return (
    <div className="tool-panel">
      <div className={s.reviewHead}>
        <h2 className="t-card">Past attempts</h2>
        <button type="button" className={s.textBtn} onClick={onClear}>
          Clear history
        </button>
      </div>
      <p className="t-small muted" style={{ marginTop: "var(--s-2)" }}>
        The last 20 tests, kept in this browser only.
        {best >= 0 ? ` Best full test: ${best}%.` : ""}
      </p>
      <div className={s.tableWrap} style={{ marginTop: "var(--s-4)" }}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Sections</th>
              <th scope="col">Score</th>
              <th scope="col">Time</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => {
              const d = new Date(e.at);
              return (
                <tr key={`${e.at}-${i}`}>
                  <td className="num">{Number.isNaN(d.getTime()) ? "" : fmt.format(d)}</td>
                  <td>
                    {(e.sections ?? []).map(sectionName).join(", ")}
                    {e.retry ? <span className="muted"> (retry)</span> : null}
                  </td>
                  <td className="num">
                    {e.correct} of {e.total} ({e.percent}%)
                  </td>
                  <td className="num">
                    {formatDuration(e.durationMs)}
                    {e.perQuestionSec ? <span className="muted"> · timed</span> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
