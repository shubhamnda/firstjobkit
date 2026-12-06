/** Numbers for the stats strip, computed only from the user's own applications. */
import { daysBetween } from "./dates";
import type { Application, StageId } from "./types";

const REPLY_STAGES: StageId[] = ["assessment", "interviewing", "offer", "rejected"];

const reached = (a: Application, stages: StageId[]) =>
  stages.includes(a.stage) || a.history.some((h) => stages.includes(h.stage));

/** Sent: anything that left "Saved", or has an applied date. */
export const hasApplied = (a: Application) =>
  !!a.dateApplied || a.stage !== "saved" || a.history.some((h) => h.stage !== "saved");

export interface TrackerStats {
  total: number;
  applied: number;
  /** applied applications that got any reply: a test, an interview, an offer or a rejection */
  replied: number;
  /** replied / applied, 0..1, or null when nothing has been sent yet */
  responseRate: number | null;
  interviews: number;
  offers: number;
  active: number;
}

export function computeStats(apps: Application[]): TrackerStats {
  const sent = apps.filter(hasApplied);
  const replied = sent.filter((a) => reached(a, REPLY_STAGES)).length;
  return {
    total: apps.length,
    applied: sent.length,
    replied,
    responseRate: sent.length ? replied / sent.length : null,
    interviews: apps.filter((a) => reached(a, ["interviewing", "offer"])).length,
    offers: apps.filter((a) => reached(a, ["offer"])).length,
    active: apps.filter((a) => !["rejected", "withdrawn"].includes(a.stage)).length,
  };
}

export interface UpcomingItem {
  app: Application;
  /** days from today; negative = overdue */
  inDays: number;
}

/** Next steps with a due date, open applications only, soonest first. */
export function upcoming(apps: Application[], today: string): UpcomingItem[] {
  return apps
    .filter((a) => a.nextStepDue && !["rejected", "withdrawn"].includes(a.stage))
    .map((a) => ({ app: a, inDays: daysBetween(today, a.nextStepDue) }))
    .sort((x, y) => x.inDays - y.inDays || x.app.company.localeCompare(y.app.company));
}
