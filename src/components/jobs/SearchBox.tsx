"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { loadSuggestions, matchSuggestions, type Suggestion } from "@/lib/jobs/suggest";
import { SUGGEST_KIND_LABEL, type SuggestFile } from "@/lib/jobs/suggest-format";
import s from "./jobs.module.css";

/** Marks every typed word in a label. */
export function Highlight({ text, words }: { text: string; words: string[] }) {
  const ws = words.filter((w) => w.length > 0);
  if (!ws.length) return <>{text}</>;
  const esc = ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${esc.join("|")})`, "gi"));
  return (
    <>
      {parts.map((p, i) => (ws.some((w) => p.toLowerCase() === w.toLowerCase()) ? <mark key={i} className={s.mark}>{p}</mark> : <span key={i}>{p}</span>))}
    </>
  );
}

/**
 * The job search box: suggests job titles, skills, companies and places as you type (with job
 * counts), and shows popular searches while it is empty. Arrow keys move, Enter picks, Esc closes.
 */
export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  const listId = `${id}-list`;
  const [data, setData] = useState<SuggestFile | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  // ~30 KB, loaded with the page so the popular searches show straight away
  useEffect(() => {
    let live = true;
    void loadSuggestions().then((d) => {
      if (live) setData(d);
    });
    return () => {
      live = false;
    };
  }, []);

  const items: Suggestion[] = useMemo(() => (data && value.trim() ? matchSuggestions(data, value) : []), [data, value]);
  const words = useMemo(() => value.trim().split(/\s+/).filter(Boolean), [value]);
  const showList = open && items.length > 0;
  const sel = Math.min(active, items.length - 1);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const pick = (label: string) => {
    onChange(label);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className={s.searchBox} ref={box}>
      <div className={s.searchInputWrap}>
        <Search size={18} className={s.searchIcon} aria-hidden="true" />
        <label htmlFor={`${id}-q`} className="sr-only">Search jobs</label>
        <input
          id={`${id}-q`}
          className={`input ${s.searchInput}`}
          type="search"
          placeholder="Role, company, skill or city"
          value={value}
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && sel >= 0 ? `${id}-o${sel}` : undefined}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && items.length) {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, items.length - 1));
            } else if (e.key === "ArrowUp" && items.length) {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, -1));
            } else if (e.key === "Enter") {
              if (showList && sel >= 0) {
                e.preventDefault();
                pick(items[sel].label);
              } else setOpen(false);
            } else if (e.key === "Escape") setOpen(false);
          }}
        />
      </div>

      {showList && (
        <ul id={listId} role="listbox" className={s.suggest} aria-label="Suggestions">
          {items.map((it, i) => (
            <li
              key={`${it.kind}-${it.label}`}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={i === sel}
              className={s.suggestItem}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pick(it.label)}
              onMouseMove={() => setActive(i)}
            >
              <span className={s.suggestLabel}>
                <Highlight text={it.label} words={words} />
              </span>
              <span className={s.suggestKind}>{SUGGEST_KIND_LABEL[it.kind]}</span>
              <span className={`${s.suggestCount} num`}>{it.n.toLocaleString("en")}</span>
            </li>
          ))}
        </ul>
      )}

      {!value.trim() && data && data.popular.length > 0 && (
        <div className={s.popular} aria-label="Popular searches">
          <span className={s.popularLabel}>Popular:</span>
          {data.popular.map((k) => (
            <button key={k} type="button" className="chip" onClick={() => pick(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
