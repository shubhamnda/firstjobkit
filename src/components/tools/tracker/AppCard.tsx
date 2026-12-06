"use client";

import { formatShort, relativeDay } from "@/lib/tools/tracker/dates";
import { type Application, STAGES, type StageId } from "@/lib/tools/tracker/types";
import s from "./tracker.module.css";

export function DueTag({ due, today, closed }: { due: string; today: string; closed?: boolean }) {
  if (!due || !today) return null;
  const rel = relativeDay(due, today);
  const n = due < today ? -1 : due === today ? 0 : 1;
  const cls = closed ? "tag" : n < 0 ? "tag tag--bad" : n === 0 || rel === "tomorrow" ? "tag tag--warn" : "tag";
  return (
    <span className={cls}>
      {n < 0 && !closed ? `Overdue, ${formatShort(due)}` : `${formatShort(due)}, ${rel}`}
    </span>
  );
}

export function AppCard({
  app,
  today,
  onOpen,
  onMove,
  draggable = false,
  dragging = false,
  onDragStart,
  onDragEnd,
  showStage = false,
}: {
  app: Application;
  today: string;
  onOpen: (id: string) => void;
  onMove: (id: string, stage: StageId) => void;
  draggable?: boolean;
  dragging?: boolean;
  onDragStart?: (id: string) => void;
  onDragEnd?: () => void;
  showStage?: boolean;
}) {
  const closed = app.stage === "rejected" || app.stage === "withdrawn";
  const selectId = `move-${app.id}`;
  return (
    <article
      className={`${s.card} ${dragging ? s.dragging : ""}`}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", app.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart?.(app.id);
      }}
      onDragEnd={() => onDragEnd?.()}
      aria-label={`${app.company}, ${app.role}`}
    >
      <div>
        <button type="button" className={s.cardTitle} onClick={() => onOpen(app.id)} aria-label={`Edit ${app.company}, ${app.role}`}>
          {app.company}
        </button>
        <div className={s.cardRole}>{app.role}</div>
      </div>
      {(app.location || showStage) && (
        <div className={s.meta}>
          {showStage && <span className="tag">{STAGES.find((x) => x.id === app.stage)?.short}</span>}
          {app.location}
        </div>
      )}
      {app.nextStep || app.nextStepDue ? (
        <div className={s.due}>
          {app.nextStep && <span>{app.nextStep}</span>}
          <DueTag due={app.nextStepDue} today={today} closed={closed} />
        </div>
      ) : null}
      {app.tags.length > 0 && (
        <div className={s.tags}>
          {app.tags.slice(0, 4).map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
          {app.tags.length > 4 && <span className="tag">+{app.tags.length - 4}</span>}
        </div>
      )}
      <div className={s.cardFoot}>
        <label htmlFor={selectId} className="sr-only">
          Move {app.company} to stage
        </label>
        <select
          id={selectId}
          className={s.miniSelect}
          value={app.stage}
          onChange={(e) => onMove(app.id, e.target.value as StageId)}
        >
          {STAGES.map((st) => (
            <option key={st.id} value={st.id}>
              {st.id === app.stage ? st.name : `Move to ${st.name}`}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}
