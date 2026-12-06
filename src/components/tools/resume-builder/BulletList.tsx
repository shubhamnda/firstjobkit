"use client";

import { useEffect, useId, useRef, useState } from "react";
import { VERB_GROUPS, bulletTips, startsWithActionVerb } from "@/lib/tools/resume-builder/tips";
import { IconButton, IconDown, IconPlus, IconRemove, IconUp } from "./fields";
import styles from "./resume-builder.module.css";

const WEAK_START = /^(responsible for|helped (with|to)?|assisted (with|in)|worked on|involved in|participated in|tasked with|in charge of|duties included)\s*/i;

/** Put a verb at the start of a bullet, replacing a weak opening or an existing first verb. */
export function withVerb(text: string, verb: string): string {
  let rest = text.trim();
  if (WEAK_START.test(rest)) rest = rest.replace(WEAK_START, "");
  else if (startsWithActionVerb(rest)) rest = rest.replace(/^\S+\s*/, "");
  if (rest && /^[A-Z][a-z]/.test(rest)) rest = rest[0].toLowerCase() + rest.slice(1);
  return rest ? `${verb} ${rest}` : `${verb} `;
}

export function BulletList({ label, bullets, onChange }: { label: string; bullets: string[]; onChange: (next: string[]) => void }) {
  const baseId = useId();
  const refs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const pendingFocus = useRef<number | null>(null);
  const lastFocused = useRef<number | null>(null);
  const [showVerbs, setShowVerbs] = useState(false);

  useEffect(() => {
    const i = pendingFocus.current;
    if (i == null) return;
    pendingFocus.current = null;
    const el = refs.current[i];
    if (el) {
      el.focus();
      const end = el.value.length;
      el.setSelectionRange(end, end);
    }
  });

  const set = (i: number, v: string) => onChange(bullets.map((b, j) => (j === i ? v : b)));
  const insertAfter = (i: number) => {
    const next = [...bullets];
    next.splice(i + 1, 0, "");
    pendingFocus.current = i + 1;
    onChange(next);
  };
  const remove = (i: number) => {
    pendingFocus.current = Math.max(0, i - 1);
    onChange(bullets.filter((_, j) => j !== i));
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= bullets.length) return;
    const next = [...bullets];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const insertVerb = (verb: string) => {
    if (bullets.length === 0) {
      pendingFocus.current = 0;
      onChange([`${verb} `]);
      return;
    }
    const i = lastFocused.current != null && lastFocused.current < bullets.length ? lastFocused.current : bullets.length - 1;
    pendingFocus.current = i;
    set(i, withVerb(bullets[i], verb));
  };

  return (
    <div className={`${styles.bullets} ${styles.wide}`}>
      <div className={styles.bulletsHead}>
        <span className="t-label">{label}</span>
        <button type="button" className={styles.inlineBtn} aria-expanded={showVerbs} aria-controls={`${baseId}-verbs`} onClick={() => setShowVerbs((s) => !s)}>
          {showVerbs ? "Hide action verbs" : "Show action verbs"}
        </button>
      </div>

      {showVerbs ? (
        <div id={`${baseId}-verbs`} className={styles.verbs}>
          <p className="t-small muted">Pick a verb to start the bullet you last clicked into. It replaces a weak opening such as &ldquo;Responsible for&rdquo;.</p>
          {VERB_GROUPS.map((g) => (
            <div key={g.name} className={styles.verbGroup}>
              <span className="t-label muted">{g.name}</span>
              <div className={styles.verbList}>
                {g.verbs.map((v) => (
                  <button key={v} type="button" className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => insertVerb(v)}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {bullets.map((b, i) => {
        const tips = bulletTips(b);
        const tipsId = `${baseId}-tips-${i}`;
        return (
          <div key={i} className={styles.bullet}>
            <textarea
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={`textarea ${styles.bulletInput}`}
              rows={2}
              value={b}
              aria-label={`${label}, bullet ${i + 1} of ${bullets.length}`}
              aria-describedby={tips.length ? tipsId : undefined}
              placeholder={i === 0 ? "Built a … that … , used by 200 students" : "Start with a verb, add a number"}
              onFocus={() => {
                lastFocused.current = i;
              }}
              onChange={(e) => set(i, e.target.value.replace(/\n/g, " "))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  insertAfter(i);
                } else if (e.key === "Backspace" && b === "" && bullets.length > 1) {
                  e.preventDefault();
                  remove(i);
                }
              }}
            />
            <div className={styles.bulletTools}>
              <IconButton label={`Move bullet ${i + 1} up`} onClick={() => move(i, -1)} disabled={i === 0}>
                <IconUp />
              </IconButton>
              <IconButton label={`Move bullet ${i + 1} down`} onClick={() => move(i, 1)} disabled={i === bullets.length - 1}>
                <IconDown />
              </IconButton>
              <IconButton label={`Remove bullet ${i + 1}`} onClick={() => remove(i)}>
                <IconRemove />
              </IconButton>
            </div>
            {tips.length ? (
              <div id={tipsId} className={styles.tips}>
                {tips.map((t) => (
                  <span key={t.text} className={`tag ${t.ok ? "tag--ok" : "tag--warn"}`}>
                    {t.text}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}

      <div className={styles.addRow}>
        <button type="button" className={styles.addBtn} onClick={() => insertAfter(bullets.length - 1)}>
          <IconPlus />
          Add bullet
        </button>
      </div>
      <p className={styles.hint}>Enter adds a new bullet. Three to five bullets per role is plenty.</p>
    </div>
  );
}
