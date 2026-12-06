"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { copyText } from "@/lib/useLocalStorage";
import { parseAmount } from "@/lib/text/money";
import s from "./fields.module.css";

const show = (n: number) => (Number.isFinite(n) && n !== 0 ? String(n) : n === 0 ? "0" : "");

/**
 * A number box that accepts what people type (12,00,000 or 12 lakh or 65k) and reports a number.
 * Keeps the typed text while focused so separators and decimals are not fought over.
 */
export function NumberField({
  label,
  value,
  onChange,
  hint,
  prefix,
  suffix,
  placeholder,
  min = 0,
  max,
  id: givenId,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  hint?: React.ReactNode;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  id?: string;
}) {
  const autoId = useId();
  const id = givenId ?? autoId;
  const [text, setText] = useState(show(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    if (parseAmount(text) !== value && !(text === "" && value === 0)) setText(show(value));
  }
  const handle = (t: string) => {
    setText(t);
    const n = parseAmount(t);
    let next = Number.isFinite(n) ? n : 0;
    if (next < min) next = min;
    if (max != null && next > max) next = max;
    setPrev(next);
    onChange(next);
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className={s.affix}>
        {prefix && <span className={s.prefix} aria-hidden="true">{prefix}</span>}
        <input
          id={id}
          className={`input num ${prefix ? s.withPrefix : ""} ${suffix ? s.withSuffix : ""}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          onChange={(e) => handle(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        {suffix && <span className={s.suffix} aria-hidden="true">{suffix}</span>}
      </span>
      {hint && (
        <p id={`${id}-hint`} className={s.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  hint?: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value as T)} aria-describedby={hint ? `${id}-hint` : undefined}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && (
        <p id={`${id}-hint`} className={s.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

/** A set of chips where exactly one is on (a segmented choice). */
export function ChoiceChips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <span id={id} className="field__label">
        {label}
      </span>
      <div className={s.chips} role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button key={o.value} type="button" className="chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CheckField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: React.ReactNode;
}) {
  return (
    <label className={s.check}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={s.checkText}>
        <span>{label}</span>
        {hint && <span className={s.hint}>{hint}</span>}
      </span>
    </label>
  );
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  placeholder,
  multiline = false,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: React.ReactNode;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}) {
  const id = useId();
  const describedBy = hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          className="textarea"
          style={{ minHeight: rows * 28 + 24 }}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={describedBy}
        />
      ) : (
        <input id={id} className="input" type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-describedby={describedBy} />
      )}
      {hint && (
        <p id={`${id}-hint`} className={s.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

export const fieldStyles = s;

/**
 * Copy text and remember which button did it for about two seconds, so that button can say "Copied".
 * Returns [key of the button that just copied (or "" / "failed:key"), copy(key, text)].
 */
export function useCopy(): [string, (key: string, text: string) => void] {
  const [done, setDone] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const copy = useCallback((key: string, text: string) => {
    void copyText(text).then((ok) => {
      setDone(ok ? key : `failed:${key}`);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(""), 2000);
    });
  }, []);
  return [done, copy];
}
