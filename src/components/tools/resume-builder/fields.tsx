"use client";

import { useId } from "react";
import styles from "./resume-builder.module.css";

/* ------------------------------------------------------------------ icons (stroke, currentColor) */

const svgProps = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const IconUp = () => (<svg {...svgProps}><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" /></svg>);
export const IconDown = () => (<svg {...svgProps}><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" /></svg>);
export const IconRemove = () => (<svg {...svgProps}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></svg>);
export const IconPlus = () => (<svg {...svgProps}><path d="M8 3v10M3 8h10" /></svg>);
export const IconChevron = ({ className }: { className?: string }) => (<svg {...svgProps} className={className}><path d="M4 6l4 4 4-4" /></svg>);

export function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" className={styles.iconBtn} onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ fields */

interface BaseProps {
  label: string;
  hint?: string;
  wide?: boolean;
  placeholder?: string;
}

export function TextField({ label, hint, wide, placeholder, value, onChange, type = "text", autoComplete, inputMode }: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "email" | "tel" | "url";
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}) {
  const id = useId();
  return (
    <div className={`field ${wide ? styles.wide : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete ?? "off"}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint ? <span id={`${id}-hint`} className={styles.hint}>{hint}</span> : null}
    </div>
  );
}

export function AreaField({ label, hint, wide = true, placeholder, value, onChange }: BaseProps & { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className={`field ${wide ? styles.wide : ""}`}>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className={`textarea ${styles.shortArea}`} rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint ? <span id={`${id}-hint`} className={styles.hint}>{hint}</span> : null}
    </div>
  );
}

/** A comma-separated list kept as an array. Splitting on "," only keeps typing natural. */
export function ListField({ label, hint = "Separate with commas", wide = true, placeholder, value, onChange }: BaseProps & { value: string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  return (
    <div className={`field ${wide ? styles.wide : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="input"
        value={value.join(",")}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value === "" ? [] : e.target.value.split(","))}
        aria-describedby={`${id}-hint`}
      />
      <span id={`${id}-hint`} className={styles.hint}>{hint}</span>
    </div>
  );
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** A JSON Resume date ("YYYY" or "YYYY-MM") as a month select plus a year box. */
export function DateField({ label, hint, value, onChange }: { label: string; hint?: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const m = value.match(/^(\d{0,4})(?:-(\d{2}))?/);
  const year = m?.[1] ?? "";
  const month = m?.[2] ?? "";
  const emit = (y: string, mo: string) => {
    if (!y && !mo) return onChange("");
    onChange(mo ? `${y}-${mo}` : y);
  };
  return (
    <fieldset className={styles.fieldset} aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.date}>
        <select className="select" aria-label={`${label}: month`} value={month} onChange={(e) => emit(year, e.target.value)}>
          <option value="">Month</option>
          {MONTH_NAMES.map((n, i) => (
            <option key={n} value={String(i + 1).padStart(2, "0")}>
              {n}
            </option>
          ))}
        </select>
        <input
          className="input num"
          aria-label={`${label}: year`}
          inputMode="numeric"
          maxLength={4}
          placeholder="Year"
          value={year}
          onChange={(e) => emit(e.target.value.replace(/\D/g, "").slice(0, 4), month)}
        />
      </div>
      {hint ? <span id={`${id}-hint`} className={styles.hint}>{hint}</span> : null}
    </fieldset>
  );
}
