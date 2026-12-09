"use client";

import Link from "next/link";
import { useState } from "react";
import w from "@/components/tools/cover-letter/writer.module.css";
import { ChoiceChips, SelectField } from "@/components/tools/take-home-pay/fields";
import {
  INITIAL_STATE,
  MAX_CUSTOM,
  MAX_CUSTOM_LENGTH,
  addCustom,
  cleanTitle,
  groupItems,
  itemsFor,
  nextCustomId,
  normalizeState,
  progress,
  toCSV,
  toPrintHtml,
  toText,
  type ChecklistState,
} from "@/lib/tools/joining-documents/checklist";
import { COUNTRIES, COUNTRY_BY_ID, PRIVACY_TIPS, SITUATIONS, STATUS_NAME, type CountryId, type Situation, type Status } from "@/lib/tools/joining-documents/data";
import { printDocument } from "@/lib/tools/questions-to-ask/print";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import s from "./joining-documents.module.css";

const STATUS_TAG: Record<Status, string> = { law: "tag tag--warn", often: "tag", some: "tag" };

export function JoiningDocuments() {
  const [raw, setRaw, loaded] = useLocalStorage<ChecklistState>("joining-documents:v1", INITIAL_STATE);
  const st = normalizeState(raw);
  const update = (fn: (prev: ChecklistState) => ChecklistState) => setRaw((prev) => fn(normalizeState(prev)));
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");

  const country = COUNTRY_BY_ID.get(st.country)!;
  const items = itemsFor(st.country, st.situation);
  const groups = groupItems(items);
  const all = [...items, ...st.custom];
  const prog = progress(all, st.done);
  const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
  const file = `joining-documents-${st.country}-${st.situation}`;

  const toggle = (id: string, on: boolean) =>
    update((p) => {
      const done = { ...p.done };
      if (on) done[id] = true;
      else delete done[id];
      return { ...p, done };
    });

  const add = () => {
    const title = cleanTitle(draft);
    if (!title) {
      setNote("Type the name of a document first.");
      return;
    }
    if (st.custom.length >= MAX_CUSTOM) {
      setNote(`You can add up to ${MAX_CUSTOM} documents.`);
      return;
    }
    if (st.custom.some((c) => c.title.toLowerCase() === title.toLowerCase())) {
      setNote("That document is already on your list.");
      return;
    }
    update((p) => ({ ...p, custom: addCustom(p.custom, title, nextCustomId(p.custom)) }));
    setDraft("");
    setNote(`Added ${title}.`);
  };

  const remove = (id: string) =>
    update((p) => {
      const done = { ...p.done };
      delete done[id];
      return { ...p, done, custom: p.custom.filter((c) => c.id !== id) };
    });

  const clearTicks = () => update((p) => ({ ...p, done: {} }));

  return (
    <div className={s.root} aria-busy={!loaded}>
      <div className={`tool-panel tool-panel--surface ${s.controls} no-print`}>
        <div className={s.controlsRow}>
          <SelectField<CountryId>
            label="Country you will work in"
            value={st.country}
            options={COUNTRIES.map((c) => ({ value: c.id, label: c.name }))}
            onChange={(v) => update((p) => ({ ...p, country: v }))}
          />
          <ChoiceChips<Situation>
            label="Your situation"
            value={st.situation}
            options={SITUATIONS.map((x) => ({ value: x.id, label: x.name }))}
            onChange={(v) => update((p) => ({ ...p, situation: v }))}
          />
        </div>
      </div>

      <div className="tool-panel">
        <div className={w.stack}>
          <div className={s.bar}>
            <p aria-live="polite">
              <span className="num">
                {prog.done} of {prog.total}
              </span>{" "}
              ready
            </p>
            <div className="btn-row no-print">
              <button type="button" className="btn btn--primary" onClick={() => downloadFile(`${file}.txt`, toText(st), "text/plain;charset=utf-8")}>
                Download TXT
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => downloadFile(`${file}.csv`, toCSV(st), "text/csv;charset=utf-8")}>
                Download CSV
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => printDocument("Joining documents checklist", toPrintHtml(st))}>
                Print checklist
              </button>
              {prog.done > 0 && (
                <button type="button" className="btn btn--secondary" onClick={clearTicks}>
                  Clear ticks
                </button>
              )}
            </div>
          </div>
          <div className={s.meter} aria-hidden="true">
            <div className={s.meterFill} style={{ width: `${pct}%` }} />
          </div>
          <p className={w.hint}>
            Tick each document once you have a copy ready. Ticks are saved in this browser only. Ask HR for their exact list: employers differ.
          </p>
        </div>
      </div>

      <div className={s.groups}>
        {groups.map((g) => (
          <div key={g.category} className={`tool-panel ${s.group}`}>
            <h2 className="t-card">{g.name}</h2>
            {g.category === "receive" && <p className={s.detail}>Not for you to hand in: check that you get these from your employer.</p>}
            <ul className={s.list}>
              {g.items.map((i) => {
                const done = !!st.done[i.id];
                return (
                  <li key={i.id}>
                    <label className={`${s.item} ${done ? s.done : ""}`}>
                      <input type="checkbox" checked={done} onChange={(e) => toggle(i.id, e.target.checked)} aria-describedby={`${i.id}-d`} />
                      <span className={s.itemText}>
                        <span className={s.itemHead}>
                          <span className={s.itemTitle}>{i.title}</span>
                          <span className={STATUS_TAG[i.status]}>{STATUS_NAME[i.status]}</span>
                        </span>
                        <span id={`${i.id}-d`} className={s.detail}>
                          {i.detail}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className={`tool-panel ${s.group}`}>
          <h2 className="t-card">Your own items</h2>
          {st.custom.length > 0 && (
            <ul className={s.list}>
              {st.custom.map((c) => {
                const done = !!st.done[c.id];
                return (
                  <li key={c.id} className={s.customRow}>
                    <label className={`${s.item} ${done ? s.done : ""}`}>
                      <input type="checkbox" checked={done} onChange={(e) => toggle(c.id, e.target.checked)} />
                      <span className={s.itemText}>
                        <span className={s.itemTitle}>{c.title}</span>
                      </span>
                    </label>
                    <button type="button" className={`${w.textBtn} no-print`} onClick={() => remove(c.id)} aria-label={`Remove ${c.title}`}>
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form
            className={`${s.addRow} no-print`}
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <div className="field">
              <label htmlFor="jd-add">Add a document HR asked for</label>
              <input
                id="jd-add"
                className="input"
                value={draft}
                maxLength={MAX_CUSTOM_LENGTH}
                placeholder="e.g. Signed confidentiality agreement"
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (note) setNote("");
                }}
                aria-describedby="jd-add-note"
              />
            </div>
            <button type="submit" className="btn btn--secondary">
              Add document
            </button>
          </form>
          <p id="jd-add-note" className={w.hint} aria-live="polite">
            {note}
          </p>
        </div>
      </div>

      <div className="tool-panel tool-panel--surface">
        <div className={w.stackSm}>
          <h2 className="t-card">Keep your documents safe</h2>
          <ul className={s.tips}>
            {PRIVACY_TIPS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p>
            Asked to pay, or something feels off? Paste the message into the <Link className="link" href="/tools/scam-checker/">job scam checker</Link>.
          </p>
        </div>
      </div>

      <div className="tool-panel">
        <div className={w.stackSm}>
          <h2 className="t-card">Sources for {country.name}</h2>
          <p className="muted">{country.source}</p>
          <p className={w.hint}>
            &ldquo;Required by law&rdquo; marks only checks or documents a law or official body clearly requires. Everything else is common practice. General guidance,
            not legal advice; reviewed December 2026.
          </p>
        </div>
      </div>
    </div>
  );
}
