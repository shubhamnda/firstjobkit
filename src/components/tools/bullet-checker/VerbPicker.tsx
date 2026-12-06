"use client";

import { useRef, useState } from "react";
import { copyText } from "@/lib/useLocalStorage";
import { VERB_CATEGORIES, pickerVerbs, pickerVerbsPresent } from "@/lib/tools/bullet-checker/verbs";
import type { VerbCategory } from "@/lib/tools/bullet-checker/verbs";
import type { Tense } from "@/lib/tools/bullet-checker/check";
import s from "./bullet-checker.module.css";

/** Action verbs by what they show. Pressing a verb copies it. */
export function VerbPicker({ tense }: { tense: Tense }) {
  const [cat, setCat] = useState<VerbCategory>("lead");
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const info = VERB_CATEGORIES.find((c) => c.id === cat)!;
  const verbs = tense === "past" ? pickerVerbs(cat) : pickerVerbsPresent(cat);

  const copy = async (v: string) => {
    if (await copyText(v)) {
      setCopied(v);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 2000);
    }
  };

  return (
    <section className={`tool-panel ${s.picker}`} aria-labelledby="verb-h">
      <div>
        <h2 id="verb-h" className={s.h3}>
          Action verbs
        </h2>
        <p className="muted t-small">Pick what the bullet shows, then press a verb to copy it ({tense === "past" ? "past tense" : "present tense"}).</p>
      </div>
      <div className={s.chips} role="group" aria-label="Verb category">
        {VERB_CATEGORIES.map((c) => (
          <button key={c.id} type="button" className="chip" aria-pressed={c.id === cat} onClick={() => setCat(c.id)}>
            {c.name}
          </button>
        ))}
      </div>
      <p>{info.line}</p>
      <ul className={s.chips} aria-label={`${info.name} verbs`}>
        {verbs.map((v) => (
          <li key={v}>
            <button type="button" className={s.verb} onClick={() => void copy(v)} aria-label={`Copy ${v}`}>
              {v}
            </button>
          </li>
        ))}
      </ul>
      <p className={s.status} aria-live="polite">
        {copied ? `Copied "${copied}"` : ""}
      </p>
    </section>
  );
}
