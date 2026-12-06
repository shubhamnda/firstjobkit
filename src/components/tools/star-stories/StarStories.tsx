"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  COMPETENCIES,
  EXAMPLE_STORY,
  SECTIONS,
  TARGET_SECONDS,
  WPM,
  competencyName,
  countWords,
  formatDuration,
  lengthState,
  newStory,
  parseBackup,
  sectionState,
  secondsFor,
  speakingText,
  storyNudges,
  storyToText,
  type Competency,
  type LengthState,
  type SectionGuide,
  type Story,
} from "@/lib/tools/star-stories/stories";
import { escapeHtml, printDocument } from "@/lib/tools/questions-to-ask/print";
import { copyText, downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { useFlash } from "@/components/tools/interview-questions/useFlash";
import styles from "./star-stories.module.css";

const makeId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const STATE_TAG: Record<Exclude<LengthState, "empty">, { cls: string; label: string }> = {
  short: { cls: "tag", label: "Short" },
  good: { cls: "tag tag--ok", label: "In range" },
  long: { cls: "tag tag--warn", label: "Long" },
};

export function StarStories() {
  const [stories, setStories, loaded] = useLocalStorage<Story[]>("star-stories:v1", []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [flashMsg, flash] = useFlash();
  const titleRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingFocus = useRef(false);
  const ids = useId();

  const current = stories.find((s) => s.id === selectedId) ?? stories[0];

  const coverage = useMemo(
    () =>
      COMPETENCIES.map((c) => ({
        ...c,
        count: stories.filter((s) => s.competencies.includes(c.id)).length,
      })),
    [stories],
  );
  const missing = coverage.filter((c) => c.count === 0);

  useEffect(() => {
    if (!pendingFocus.current || !current) return;
    pendingFocus.current = false;
    titleRef.current?.focus();
  }, [current]);

  function select(id: string, focus = false) {
    setSelectedId(id);
    setConfirmDelete(false);
    if (focus) pendingFocus.current = true;
    if (window.matchMedia("(max-width: 1023px)").matches) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.setTimeout(() => editorRef.current?.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" }), 0);
    }
  }

  function addStory(competencies: Competency[] = []) {
    const s = newStory(makeId(), competencies);
    setStories((prev) => [s, ...prev]);
    select(s.id, true);
  }

  function addExample() {
    const s: Story = { ...newStory(makeId()), ...EXAMPLE_STORY, competencies: [...EXAMPLE_STORY.competencies] };
    setStories((prev) => [s, ...prev]);
    select(s.id);
    flash("Example story added. Replace it with your own experience.");
  }

  function update(id: string, patch: Partial<Story>) {
    setStories((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s)));
  }

  function toggleCompetency(story: Story, c: Competency) {
    const has = story.competencies.includes(c);
    update(story.id, { competencies: has ? story.competencies.filter((x) => x !== c) : [...story.competencies, c] });
  }

  function remove(id: string) {
    setStories((prev) => prev.filter((s) => s.id !== id));
    setSelectedId(null);
    setConfirmDelete(false);
    flash("Story deleted");
  }

  function downloadText() {
    const text = stories.map(storyToText).join("\n\n----------------------------------------\n\n");
    downloadFile("star-stories.txt", `${text}\n`);
    flash("Downloaded");
  }

  function downloadBackup() {
    downloadFile("star-stories.json", JSON.stringify({ version: 1, stories }, null, 2), "application/json");
    flash("Backup downloaded");
  }

  async function importBackup(file: File) {
    try {
      const incoming = parseBackup(await file.text());
      setStories((prev) => {
        const have = new Set(prev.map((s) => s.id));
        const fresh = incoming.map((s) => (have.has(s.id) ? { ...s, id: makeId() } : s));
        return [...fresh, ...prev];
      });
      flash(`Imported ${incoming.length} ${incoming.length === 1 ? "story" : "stories"}`);
    } catch {
      flash("That file could not be read. Choose a backup downloaded from this tool.");
    }
  }

  function printAll() {
    const body = stories
      .map((s) => {
        const words = countWords(speakingText(s));
        const parts = SECTIONS.filter((g) => s[g.key].trim()).map(
          (g) => `<p><span class="label">${g.name}:</span> ${escapeHtml(s[g.key].trim())}</p>`,
        );
        return `<section><h2>${escapeHtml(s.title.trim() || "Untitled story")}</h2><p class="meta">${escapeHtml(
          [s.competencies.map(competencyName).join(", "), `about ${formatDuration(secondsFor(words))} spoken`].filter(Boolean).join(" · "),
        )}</p>${parts.join("")}</section>`;
      })
      .join("");
    printDocument("My STAR stories", `<h1>My STAR stories</h1>${body}`);
  }

  if (!loaded) {
    return <div className="tool-panel" aria-busy="true"><p className="muted">Loading your stories…</p></div>;
  }

  if (!stories.length) {
    return (
      <>
        <div className={`tool-panel tool-panel--surface ${styles.empty}`}>
          <h2 className="t-card">Build your first story</h2>
          <p>
            Behavioural questions (&ldquo;Tell me about a time&hellip;&rdquo;) are easier when you have five to eight stories ready.
            Each story follows four steps, plus a short reflection:
          </p>
          <ol className={styles.starList}>
            <li><strong>Situation:</strong> the context, in a sentence or two.</li>
            <li><strong>Task:</strong> what you had to do, and why it was hard.</li>
            <li><strong>Action:</strong> what you did. This is most of the answer.</li>
            <li><strong>Result:</strong> what changed, ideally with a number.</li>
          </ol>
          <p>One story can answer several questions. Tag each one, and the coverage list shows which common topics still have no story.</p>
          <div className="btn-row">
            <button type="button" className="btn btn--primary" onClick={() => addStory()}>Add a story</button>
            <button type="button" className="btn btn--secondary" onClick={addExample}>Try an example</button>
            <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>Import a backup</button>
          </div>
        </div>
        <ImportInput fileRef={fileRef} onFile={importBackup} />
        <p className="t-small muted" aria-live="polite">{flashMsg ?? ""}</p>
      </>
    );
  }

  return (
    <>
      <p className="t-small muted" aria-live="polite">{flashMsg ?? ""}</p>
      <div className="grid">
        <div className={`span-4 ${styles.col}`}>
          <div className={`tool-panel ${styles.panel}`}>
            <div className={styles.panelHead}>
              <h2 className="t-card">Your stories</h2>
              <span className="t-small muted num">{stories.length}</span>
            </div>
            <ul className={styles.storyList}>
              {stories.map((s) => {
                const secs = secondsFor(countWords(speakingText(s)));
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      className={styles.storyBtn}
                      aria-current={current?.id === s.id ? "true" : undefined}
                      onClick={() => select(s.id)}
                    >
                      <span className={styles.storyTitle}>{s.title.trim() || "Untitled story"}</span>
                      <span className={styles.storyMeta}>
                        <span className="num">{secs ? formatDuration(secs) : "Empty"}</span>
                        {s.competencies.length ? <span>· {s.competencies.map(competencyName).join(", ")}</span> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="btn-row">
              <button type="button" className="btn btn--primary" onClick={() => addStory()}>Add a story</button>
            </div>
          </div>

          <div className={`tool-panel tool-panel--surface ${styles.panel}`}>
            <div className={styles.panelHead}>
              <h2 className="t-card">Coverage</h2>
              <span className="t-small muted" aria-live="polite">
                <span className="num">{COMPETENCIES.length - missing.length}</span> of <span className="num">{COMPETENCIES.length}</span> covered
              </span>
            </div>
            <ul className={styles.coverage}>
              {coverage.map((c) => (
                <li key={c.id}>
                  <span className={styles.covName}>{c.name}</span>
                  {c.count ? (
                    <span className="tag tag--ok num">{c.count} {c.count === 1 ? "story" : "stories"}</span>
                  ) : (
                    <span className="tag tag--warn">No story yet</span>
                  )}
                  {c.count === 0 ? (
                    <>
                      <span className={styles.covQ}>{c.question}</span>
                      <span className={styles.covAction}>
                        <button type="button" className={styles.miniBtn} onClick={() => addStory([c.id])}>
                          Start a {c.name.toLowerCase()} story
                        </button>
                      </span>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <div className={`tool-panel ${styles.panel}`}>
            <h2 className="t-card">Export</h2>
            <div className="btn-row">
              <button type="button" className="btn btn--secondary" onClick={downloadText}>Download stories (TXT)</button>
              <button type="button" className="btn btn--secondary" onClick={printAll}>Print stories</button>
              <button type="button" className="btn btn--secondary" onClick={downloadBackup}>Download backup (JSON)</button>
              <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>Import a backup</button>
            </div>
            <ImportInput fileRef={fileRef} onFile={importBackup} />
            <p className="t-small muted">Stories are saved in this browser only. Download a backup to move them to another device.</p>
          </div>
        </div>

        {current ? (
          <div ref={editorRef} className={`span-8 ${styles.col}`}>
            <div className={`tool-panel ${styles.panel}`}>
              <div className="field">
                <label htmlFor={`${ids}-title`}>Story title</label>
                <input
                  ref={titleRef}
                  id={`${ids}-title`}
                  className="input"
                  value={current.title}
                  onChange={(e) => update(current.id, { title: e.target.value })}
                  placeholder="For example: Rescued a group project after a teammate left"
                />
              </div>

              <div role="group" aria-labelledby={`${ids}-comp`}>
                <p id={`${ids}-comp`} className={styles.groupLabel}>Competencies this story shows</p>
                <div className={styles.chips}>
                  {COMPETENCIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="chip"
                      aria-pressed={current.competencies.includes(c.id)}
                      onClick={() => toggleCompetency(current, c.id)}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {SECTIONS.map((g) => (
                <SectionField key={g.key} guide={g} value={current[g.key]} baseId={ids} onChange={(v) => update(current.id, { [g.key]: v })} />
              ))}

              <div className="btn-row">
                {confirmDelete ? (
                  <>
                    <button type="button" className="btn btn--secondary" onClick={() => remove(current.id)}>Delete this story</button>
                    <button type="button" className="btn btn--secondary" onClick={() => setConfirmDelete(false)}>Keep it</button>
                  </>
                ) : (
                  <button type="button" className="btn btn--secondary" onClick={() => setConfirmDelete(true)}>Delete story</button>
                )}
              </div>
            </div>

            <SpeakingVersion story={current} onCopy={async (text) => flash((await copyText(text)) ? "Speaking version copied" : "Copy failed. Select the text and copy it instead.")} />
          </div>
        ) : null}
      </div>
    </>
  );
}

function ImportInput({ fileRef, onFile }: { fileRef: React.RefObject<HTMLInputElement | null>; onFile: (f: File) => void }) {
  return (
    <input
      ref={fileRef}
      type="file"
      accept="application/json,.json"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFile(f);
        e.target.value = "";
      }}
    />
  );
}

function SectionField({ guide, value, baseId, onChange }: { guide: SectionGuide; value: string; baseId: string; onChange: (v: string) => void }) {
  const id = `${baseId}-${guide.key}`;
  const words = countWords(value);
  const state = sectionState(words, guide);
  const tall = guide.key === "action";
  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <label htmlFor={id} className={styles.sectionName}>{guide.name}</label>
      </div>
      <p id={`${id}-hint`} className={styles.hint}>
        {guide.hint} <span>Ask yourself: {guide.prompts.join(" ")}</span>
      </p>
      <textarea
        id={id}
        className={`textarea ${tall ? styles.long : styles.short}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={`${id}-hint ${id}-count`}
      />
      <p id={`${id}-count`} className={styles.count}>
        <span><span className="num">{words}</span> {words === 1 ? "word" : "words"} · aim for {guide.min}–{guide.max}</span>
        {state !== "empty" ? <span className={STATE_TAG[state].cls}>{STATE_TAG[state].label}</span> : null}
      </p>
    </div>
  );
}

function SpeakingVersion({ story, onCopy }: { story: Story; onCopy: (text: string) => void }) {
  const text = speakingText(story);
  const words = countWords(text);
  const secs = secondsFor(words);
  const state = lengthState(secs);
  const nudges = storyNudges(story);
  const scaleMax = 150;
  const pct = (n: number) => `${Math.min(100, (n / scaleMax) * 100)}%`;
  const verdict =
    state === "empty"
      ? "Write the sections above to see how long the story takes to say."
      : state === "short"
        ? "Under a minute. Add detail to the action and the result."
        : state === "long"
          ? "Over 90 seconds. Trim the situation first, then any action steps that don't change the outcome."
          : "Between 60 and 90 seconds: a good length for most interviews.";

  return (
    <div className={`tool-panel tool-panel--surface ${styles.speak}`}>
      <h2 className="t-card">Speaking version</h2>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className="t-label muted">Words</span>
          <span className={styles.statValue}>{words}</span>
        </div>
        <div className={styles.stat}>
          <span className="t-label muted">Time to say it</span>
          <span className={styles.statValue}>{secs ? formatDuration(secs) : "0 s"}</span>
        </div>
        {state !== "empty" ? <span className={STATE_TAG[state].cls}>{STATE_TAG[state].label}</span> : null}
      </div>
      <div>
        <div className={styles.meter} aria-hidden="true">
          <div className={styles.meterBand} style={{ left: pct(TARGET_SECONDS.min), width: `calc(${pct(TARGET_SECONDS.max)} - ${pct(TARGET_SECONDS.min)})` }} />
          <div className={styles.meterFill} style={{ width: pct(secs) }} />
        </div>
        <div className={`${styles.meterScale} num`} aria-hidden="true">
          <span style={{ left: 0 }}>0 s</span>
          <span style={{ left: pct(TARGET_SECONDS.min) }}>{TARGET_SECONDS.min} s</span>
          <span style={{ left: pct(TARGET_SECONDS.max) }}>{TARGET_SECONDS.max} s</span>
          <span style={{ right: 0 }}>{scaleMax} s</span>
        </div>
      </div>
      <p>{verdict} <span className="muted">Estimated at {WPM} words a minute, a calm interview pace.</span></p>
      {nudges.length ? (
        <ul className={styles.nudges} aria-label="Suggestions">
          {nudges.map((n) => <li key={n}>{n}</li>)}
        </ul>
      ) : null}
      {text ? (
        <>
          <div className={styles.speakText}>
            {text.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={() => onCopy(text)}>Copy speaking version</button>
          </div>
        </>
      ) : null}
    </div>
  );
}
