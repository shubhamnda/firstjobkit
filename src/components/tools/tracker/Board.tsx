"use client";

import { useState } from "react";
import { type Application, STAGES, type StageId } from "@/lib/tools/tracker/types";
import { AppCard } from "./AppCard";
import s from "./tracker.module.css";

/** Cards in a column: the soonest next step first, then the most recently changed. */
export function columnOrder(a: Application, b: Application): number {
  if (a.nextStepDue && b.nextStepDue) return a.nextStepDue.localeCompare(b.nextStepDue);
  if (a.nextStepDue) return -1;
  if (b.nextStepDue) return 1;
  return b.updatedAt.localeCompare(a.updatedAt);
}

export function Board({
  apps,
  today,
  collapsed,
  onToggleCollapse,
  onOpen,
  onMove,
}: {
  apps: Application[];
  today: string;
  collapsed: StageId[];
  onToggleCollapse: (stage: StageId) => void;
  onOpen: (id: string) => void;
  onMove: (id: string, stage: StageId) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<StageId | null>(null);

  return (
    <div className={s.board} role="list" aria-label="Applications by stage">
      {STAGES.map((st) => {
        const cards = apps.filter((a) => a.stage === st.id).sort(columnOrder);
        const isCollapsed = collapsed.includes(st.id);
        const headId = `col-${st.id}`;
        const dropProps = {
          onDragOver: (e: React.DragEvent) => {
            if (!dragId) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (over !== st.id) setOver(st.id);
          },
          onDragLeave: (e: React.DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver((o) => (o === st.id ? null : o));
          },
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain") || dragId;
            if (id) onMove(id, st.id);
            setDragId(null);
            setOver(null);
          },
        };

        if (isCollapsed) {
          return (
            <div key={st.id} role="listitem" className={`${s.col} ${s.colCollapsed} ${over === st.id ? s.colOver : ""}`} {...dropProps}>
              <button
                type="button"
                className={s.iconBtn}
                onClick={() => onToggleCollapse(st.id)}
                aria-expanded={false}
                aria-label={`Show ${st.name}, ${cards.length} ${cards.length === 1 ? "application" : "applications"}`}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <span className={s.colCount}>{cards.length}</span>
                <span className={s.vertical}>{st.name}</span>
              </button>
            </div>
          );
        }

        return (
          <section key={st.id} role="listitem" aria-labelledby={headId} className={`${s.col} ${over === st.id ? s.colOver : ""}`} {...dropProps}>
            <div className={s.colHead}>
              <h3 id={headId} className={s.colName}>
                {st.name}
              </h3>
              <span className={s.colCount} aria-label={`${cards.length} ${cards.length === 1 ? "application" : "applications"}`}>
                {cards.length}
              </span>
              <button type="button" className={s.iconBtn} onClick={() => onToggleCollapse(st.id)} aria-expanded={true} aria-label={`Collapse ${st.name}`}>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
            <div className={s.colCards}>
              {cards.length === 0 && <p className={s.colEmpty}>{dragId ? "Drop here" : "Nothing here yet"}</p>}
              {cards.map((a) => (
                <AppCard
                  key={a.id}
                  app={a}
                  today={today}
                  onOpen={onOpen}
                  onMove={onMove}
                  draggable
                  dragging={dragId === a.id}
                  onDragStart={setDragId}
                  onDragEnd={() => {
                    setDragId(null);
                    setOver(null);
                  }}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
