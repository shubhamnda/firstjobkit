"use client";

import { useMemo, useState } from "react";
import { formatDate } from "@/lib/tools/tracker/dates";
import { type Application, STAGES, type StageId, sourceName } from "@/lib/tools/tracker/types";
import { AppCard, DueTag } from "./AppCard";
import s from "./tracker.module.css";

type SortKey = "company" | "role" | "stage" | "dateApplied" | "nextStepDue" | "updatedAt";
const SORTS: { key: SortKey; name: string; dir: 1 | -1 }[] = [
  { key: "updatedAt", name: "Recently changed", dir: -1 },
  { key: "nextStepDue", name: "Next step due", dir: 1 },
  { key: "dateApplied", name: "Date applied", dir: -1 },
  { key: "company", name: "Company", dir: 1 },
  { key: "role", name: "Role", dir: 1 },
  { key: "stage", name: "Stage", dir: 1 },
];

const stageIndex = (id: StageId) => STAGES.findIndex((x) => x.id === id);

function compare(a: Application, b: Application, key: SortKey): number {
  if (key === "stage") return stageIndex(a.stage) - stageIndex(b.stage);
  const x = a[key];
  const y = b[key];
  // empty dates sort last whichever way
  if (!x && y) return 1;
  if (x && !y) return -1;
  return x.localeCompare(y, undefined, { sensitivity: "base", numeric: true });
}

export function matches(a: Application, q: string): boolean {
  if (!q) return true;
  const hay = [a.company, a.role, a.location, a.notes, a.contact, a.nextStep, a.resumeVersion, a.salary, ...a.tags].join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export function ListView({
  apps,
  today,
  mobile,
  onOpen,
  onMove,
}: {
  apps: Application[];
  today: string;
  mobile: boolean;
  onOpen: (id: string) => void;
  onMove: (id: string, stage: StageId) => void;
}) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<StageId | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "updatedAt", dir: -1 });

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of apps) c[a.stage] = (c[a.stage] ?? 0) + 1;
    return c;
  }, [apps]);

  const rows = useMemo(() => {
    const list = apps.filter((a) => (stage === "all" || a.stage === stage) && matches(a, query.trim()));
    return list.sort((a, b) => {
      const r = compare(a, b, sort.key);
      // keep empties last regardless of direction
      if ((sort.key === "dateApplied" || sort.key === "nextStepDue") && (!a[sort.key] || !b[sort.key])) return r;
      return r * sort.dir;
    });
  }, [apps, stage, query, sort]);

  const setSortKey = (key: SortKey) =>
    setSort((cur) => (cur.key === key ? { key, dir: cur.dir === 1 ? -1 : 1 } : { key, dir: SORTS.find((x) => x.key === key)!.dir }));

  const header = (key: SortKey, label: string) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" className={s.sortBtn} onClick={() => setSortKey(key)}>
        {label}
        {sort.key === key && (
          <svg viewBox="0 0 10 10" aria-hidden="true">
            <path d={sort.dir === 1 ? "M2 6.5 5 3.5l3 3" : "M2 3.5 5 6.5l3-3"} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        )}
      </button>
    </th>
  );

  return (
    <div className={s.stack}>
      {mobile && (
        <div className={s.chipRow} role="group" aria-label="Filter by stage">
          <button type="button" className="chip" aria-pressed={stage === "all"} onClick={() => setStage("all")}>
            All <span className="num">{apps.length}</span>
          </button>
          {STAGES.map((st) => (
            <button key={st.id} type="button" className="chip" aria-pressed={stage === st.id} onClick={() => setStage(st.id)}>
              {st.short} <span className="num">{counts[st.id] ?? 0}</span>
            </button>
          ))}
        </div>
      )}
      <div className={s.filters}>
        <div className="field">
          <label htmlFor="tracker-search">Search</label>
          <input
            id="tracker-search"
            className="input"
            type="search"
            placeholder="Company, role, tag, notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {!mobile && (
          <div className="field">
            <label htmlFor="tracker-stage">Stage</label>
            <select id="tracker-stage" className="select" value={stage} onChange={(e) => setStage(e.target.value as StageId | "all")}>
              <option value="all">All stages ({apps.length})</option>
              {STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({counts[st.id] ?? 0})
                </option>
              ))}
            </select>
          </div>
        )}
        {mobile && (
          <div className="field">
            <label htmlFor="tracker-sort">Sort by</label>
            <select
              id="tracker-sort"
              className="select"
              value={sort.key}
              onChange={(e) => {
                const key = e.target.value as SortKey;
                setSort({ key, dir: SORTS.find((x) => x.key === key)!.dir });
              }}
            >
              {SORTS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <p className="t-small muted" aria-live="polite">
        {rows.length === apps.length ? `${apps.length} ${apps.length === 1 ? "application" : "applications"}` : `Showing ${rows.length} of ${apps.length}`}
      </p>

      {rows.length === 0 ? (
        <p className="muted">No applications match. Try another word or stage.</p>
      ) : mobile ? (
        <div className={s.listCards}>
          {rows.map((a) => (
            <AppCard key={a.id} app={a} today={today} onOpen={onOpen} onMove={onMove} showStage={stage === "all"} />
          ))}
        </div>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="sr-only">Your applications. Select a column heading to sort.</caption>
            <thead>
              <tr>
                {header("company", "Company")}
                {header("role", "Role")}
                {header("stage", "Stage")}
                {header("dateApplied", "Applied")}
                {header("nextStepDue", "Next step")}
                <th scope="col">Source</th>
                {header("updatedAt", "Changed")}
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <button type="button" className={s.cardTitle} onClick={() => onOpen(a.id)} aria-label={`Edit ${a.company}, ${a.role}`}>
                      {a.company}
                    </button>
                    {a.location && <div className={s.meta}>{a.location}</div>}
                  </td>
                  <td>{a.role}</td>
                  <td>
                    <label htmlFor={`row-stage-${a.id}`} className="sr-only">
                      Stage for {a.company}
                    </label>
                    <select id={`row-stage-${a.id}`} className={s.miniSelect} value={a.stage} onChange={(e) => onMove(a.id, e.target.value as StageId)}>
                      {STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={`${s.nowrap} num`}>{a.dateApplied ? formatDate(a.dateApplied) : <span className="muted">Not yet</span>}</td>
                  <td>
                    <div className={s.due}>
                      {a.nextStep && <span>{a.nextStep}</span>}
                      <DueTag due={a.nextStepDue} today={today} closed={a.stage === "rejected" || a.stage === "withdrawn"} />
                    </div>
                  </td>
                  <td className={s.nowrap}>{a.source ? sourceName(a.source) : ""}</td>
                  <td className={`${s.nowrap} num`}>{formatDate(a.updatedAt.slice(0, 10))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
