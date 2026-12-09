"use client";

import { useId } from "react";
import { BANK } from "@/lib/tools/aptitude-practice/bank";
import { COUNTS, DIFFICULTIES, TIMERS, filterQuestions, timerLabel, type Count, type Settings, type TimerSec } from "@/lib/tools/aptitude-practice/practice";
import { SECTIONS, TOPICS, type Difficulty, type Section, type TopicId } from "@/lib/tools/aptitude-practice/types";
import s from "./aptitude-practice.module.css";

const DIFF_NAME: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const countIn = (pred: (q: (typeof BANK)[number]) => boolean) => BANK.filter(pred).length;

export function Setup({ settings, loaded, onChange, onStart }: { settings: Settings; loaded: boolean; onChange: (p: Partial<Settings>) => void; onStart: () => void }) {
  const ids = useId();
  const pool = filterQuestions(settings);
  const size = Math.min(settings.count, pool.length);
  const chosenSections = new Set(settings.sections);
  const chosenTopics = new Set(settings.topics.filter((t) => TOPICS.some((x) => x.id === t && chosenSections.has(x.section))));

  function toggleSection(id: Section) {
    const next = chosenSections.has(id) ? settings.sections.filter((x) => x !== id) : [...settings.sections, id];
    if (!next.length) return;
    const keepTopics = settings.topics.filter((t) => next.includes(TOPICS.find((x) => x.id === t)!.section));
    onChange({ sections: SECTIONS.map((x) => x.id).filter((x) => next.includes(x)), topics: keepTopics });
  }
  function toggleTopic(id: TopicId) {
    const next = chosenTopics.has(id) ? [...chosenTopics].filter((x) => x !== id) : [...chosenTopics, id];
    onChange({ topics: next });
  }
  function toggleDiff(d: Difficulty) {
    const set = new Set(settings.difficulties);
    if (set.has(d)) set.delete(d);
    else set.add(d);
    onChange({ difficulties: set.size === DIFFICULTIES.length ? [] : DIFFICULTIES.filter((x) => set.has(x)) });
  }

  return (
    <div className={`tool-panel tool-panel--surface ${s.setup}`}>
      <div className={s.group}>
        <span className="t-label" id={`${ids}-sec`}>
          Sections
        </span>
        <div className={s.chips} role="group" aria-labelledby={`${ids}-sec`}>
          {SECTIONS.map((sec) => (
            <button key={sec.id} type="button" className="chip" aria-pressed={chosenSections.has(sec.id)} onClick={() => toggleSection(sec.id)}>
              {sec.name} <span className={s.chipCount}>{countIn((q) => q.section === sec.id)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={s.group}>
        <span className="t-label" id={`${ids}-top`}>
          Topics
        </span>
        <div className={s.chips} role="group" aria-labelledby={`${ids}-top`}>
          <button type="button" className="chip" aria-pressed={chosenTopics.size === 0} onClick={() => onChange({ topics: [] })}>
            All topics
          </button>
        </div>
        {SECTIONS.filter((sec) => chosenSections.has(sec.id)).map((sec) => (
          <div key={sec.id} className={s.topicRow}>
            <span className={s.topicSection}>{sec.name}</span>
            <div className={s.chips} role="group" aria-label={`${sec.name} topics`}>
              {TOPICS.filter((t) => t.section === sec.id).map((t) => (
                <button key={t.id} type="button" className="chip" aria-pressed={chosenTopics.has(t.id)} onClick={() => toggleTopic(t.id)}>
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className={s.group}>
        <span className="t-label" id={`${ids}-dif`}>
          Difficulty
        </span>
        <div className={s.chips} role="group" aria-labelledby={`${ids}-dif`}>
          <button type="button" className="chip" aria-pressed={settings.difficulties.length === 0} onClick={() => onChange({ difficulties: [] })}>
            Any
          </button>
          {DIFFICULTIES.map((d) => (
            <button key={d} type="button" className="chip" aria-pressed={settings.difficulties.includes(d)} onClick={() => toggleDiff(d)}>
              {DIFF_NAME[d]}
            </button>
          ))}
        </div>
      </div>

      <div className={s.fields}>
        <div className="field">
          <label htmlFor={`${ids}-count`}>Number of questions</label>
          <select id={`${ids}-count`} className="select" value={settings.count} onChange={(e) => onChange({ count: Number(e.target.value) as Count })}>
            {COUNTS.map((n) => (
              <option key={n} value={n}>
                {n} questions
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${ids}-timer`}>Timer</label>
          <select id={`${ids}-timer`} className="select" value={settings.perQuestionSec} onChange={(e) => onChange({ perQuestionSec: Number(e.target.value) as TimerSec })}>
            {TIMERS.map((n) => (
              <option key={n} value={n}>
                {timerLabel(n)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className={pool.length && pool.length < settings.count ? s.warnText : "muted"}>
        {pool.length === 0
          ? "No questions match. Pick more topics or another difficulty."
          : pool.length < settings.count
            ? `Only ${pool.length} questions match, so this test will have ${pool.length}.`
            : `${pool.length} questions match. Each test picks ${size} at random, spread across the topics.`}
        {pool.length && settings.perQuestionSec ? ` Time allowed: ${Math.round((size * settings.perQuestionSec) / 60)} minutes in total.` : ""}
      </p>

      <div className="btn-row">
        <button type="button" className="btn btn--primary" disabled={!loaded || pool.length === 0} onClick={onStart}>
          Start practice test
        </button>
      </div>
      <p className={s.keys}>
        During the test: <kbd className={s.kbd}>1</kbd>–<kbd className={s.kbd}>4</kbd> pick an answer, <kbd className={s.kbd}>Enter</kbd> next question. Use rough paper, as in a real
        test.
      </p>
    </div>
  );
}
