"use client";

import { formatShort, relativeDay } from "@/lib/tools/tracker/dates";
import { computeStats, upcoming } from "@/lib/tools/tracker/stats";
import type { Application } from "@/lib/tools/tracker/types";
import s from "./tracker.module.css";

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function Overview({ apps, today, onOpen }: { apps: Application[]; today: string; onOpen: (id: string) => void }) {
  const st = computeStats(apps);
  const all = today ? upcoming(apps, today) : [];
  const soon = all.filter((u) => u.inDays <= 14);
  const later = all.length - soon.length;

  return (
    <div className={s.overview}>
      <div className="tool-panel">
        <h2 className={`t-card ${s.panelTitle}`}>
          Your numbers
        </h2>
        <dl className={s.stats}>
          <div>
            <dt>Applications</dt>
            <dd className={s.statNum}>{st.total}</dd>
            <dd className={s.statSub}>{st.applied} sent, {st.total - st.applied} saved</dd>
          </div>
          <div>
            <dt>Response rate</dt>
            <dd className={s.statNum}>{st.responseRate === null ? "–" : pct(st.responseRate)}</dd>
            <dd className={s.statSub}>
              {st.applied ? `${st.replied} of ${st.applied} sent got a reply` : "Shows once you apply"}
            </dd>
          </div>
          <div>
            <dt>Interviews</dt>
            <dd className={s.statNum}>{st.interviews}</dd>
            <dd className={s.statSub}>reached interview stage</dd>
          </div>
          <div>
            <dt>Offers</dt>
            <dd className={s.statNum}>{st.offers}</dd>
            <dd className={s.statSub}>{st.active} still open</dd>
          </div>
        </dl>
        <p className={`t-small muted ${s.after}`}>
          A reply is a test, an interview, an offer or a rejection. Worked out only from what you track here.
        </p>
      </div>

      <div className="tool-panel" aria-labelledby="upcoming-h">
        <h2 id="upcoming-h" className={`t-card ${s.panelTitleSm}`}>
          Next steps
        </h2>
        {soon.length === 0 ? (
          <p className="muted">
            {all.length ? "Nothing due in the next two weeks." : "Add a next step and a due date to an application and it shows here."}
          </p>
        ) : (
          <ul className={s.upList}>
            {soon.slice(0, 6).map(({ app, inDays }) => (
              <li key={app.id} className={s.upItem}>
                <div className={s.upDate}>
                  <span className="num">{formatShort(app.nextStepDue)}</span>
                  <span className={inDays < 0 ? "tag tag--bad" : inDays <= 1 ? "tag tag--warn" : "tag"}>
                    {inDays < 0 ? "Overdue" : relativeDay(app.nextStepDue, today)}
                  </span>
                </div>
                <div className={s.upWhat}>
                  <button type="button" className={s.cardTitle} onClick={() => onOpen(app.id)} aria-label={`Edit ${app.company}, ${app.role}`}>
                    {app.nextStep || "Next step"}
                  </button>
                  <span className="t-small muted">
                    {app.company}, {app.role}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        {(soon.length > 6 || later > 0) && (
          <p className={`t-small muted ${s.afterSm}`}>
            {soon.length > 6 ? `${soon.length - 6} more in the next two weeks. ` : ""}
            {later > 0 ? `${later} later.` : ""} See them all in the list view, sorted by next step.
          </p>
        )}
      </div>
    </div>
  );
}
