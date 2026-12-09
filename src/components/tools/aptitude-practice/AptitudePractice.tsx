"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import {
  COUNTS,
  DEFAULT_SETTINGS,
  DIFFICULTIES,
  IDLE,
  TIMERS,
  addHistory,
  filterQuestions,
  historyEntry,
  missedIds,
  newSeed,
  pickQuestions,
  reducer,
  scoreSession,
  type HistoryEntry,
  type Settings,
} from "@/lib/tools/aptitude-practice/practice";
import { SECTIONS, TOPICS } from "@/lib/tools/aptitude-practice/types";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { History } from "./History";
import { Results } from "./Results";
import { Runner } from "./Runner";
import { Setup } from "./Setup";

/** Settings from storage, with anything unknown or missing replaced by the defaults. */
function sane(raw: Partial<Settings> | null | undefined): Settings {
  const r = raw ?? {};
  const sections = Array.isArray(r.sections) ? r.sections.filter((s) => SECTIONS.some((x) => x.id === s)) : DEFAULT_SETTINGS.sections;
  return {
    sections: sections.length ? sections : DEFAULT_SETTINGS.sections,
    topics: Array.isArray(r.topics) ? r.topics.filter((t) => TOPICS.some((x) => x.id === t)) : [],
    difficulties: Array.isArray(r.difficulties) ? r.difficulties.filter((d) => DIFFICULTIES.includes(d)) : [],
    count: COUNTS.includes(r.count as Settings["count"]) ? (r.count as Settings["count"]) : DEFAULT_SETTINGS.count,
    perQuestionSec: TIMERS.includes(r.perQuestionSec as Settings["perQuestionSec"]) ? (r.perQuestionSec as Settings["perQuestionSec"]) : DEFAULT_SETTINGS.perQuestionSec,
  };
}

export function AptitudePractice() {
  const [rawSettings, setRawSettings, loaded] = useLocalStorage<Settings>("aptitude-practice:settings:v1", DEFAULT_SETTINGS);
  const [rawHistory, setHistory] = useLocalStorage<HistoryEntry[]>("aptitude-practice:history:v1", []);
  const settings = sane(rawSettings);
  const history = Array.isArray(rawHistory) ? rawHistory : [];
  const [session, dispatch] = useReducer(reducer, IDLE);
  const [now, setNow] = useState(0);
  const savedRef = useRef<number | null>(null);

  const stage: "setup" | "run" | "results" = !session.ids.length ? "setup" : session.finishedAt === null ? "run" : "results";

  // the clock: drives the display and ends a timed test
  useEffect(() => {
    if (stage !== "run") return;
    const t = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      dispatch({ type: "tick", now: n });
    }, 250);
    return () => window.clearInterval(t);
  }, [stage]);

  // save each finished test to the history once
  useEffect(() => {
    if (session.finishedAt === null || savedRef.current === session.startedAt) return;
    savedRef.current = session.startedAt;
    const entry = historyEntry(scoreSession(session), session, new Date(session.finishedAt));
    setHistory((prev) => addHistory(prev, entry));
  }, [session, setHistory]);

  const update = (patch: Partial<Settings>) => setRawSettings((prev) => ({ ...sane(prev), ...patch }));

  function begin(ids: string[], retry = false) {
    const t = Date.now();
    setNow(t);
    dispatch({ type: "start", ids, now: t, limitMs: settings.perQuestionSec ? settings.perQuestionSec * 1000 * ids.length : null, retry });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startNew() {
    const pool = filterQuestions(settings);
    begin(pickQuestions(pool, settings.count, newSeed(Date.now())).map((q) => q.id));
  }

  if (stage === "run") {
    return <Runner session={session} now={now || session.startedAt} dispatch={dispatch} />;
  }

  if (stage === "results") {
    const result = scoreSession(session);
    return (
      <>
        <Results
          result={result}
          retry={session.retry}
          onRetry={() => begin(missedIds(result), true)}
          onNew={startNew}
          onSettings={() => dispatch({ type: "reset" })}
          finishedAt={session.finishedAt ?? 0}
        />
        <History entries={history} onClear={() => setHistory([])} />
      </>
    );
  }

  return (
    <>
      <Setup settings={settings} loaded={loaded} onChange={update} onStart={startNew} />
      <History entries={history} onClear={() => setHistory([])} />
    </>
  );
}
