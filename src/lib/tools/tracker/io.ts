/**
 * Import and export for the tracker: CSV (opens in Excel, Google Sheets, Numbers) and JSON.
 * Both round-trip: exporting and importing again gives the same applications.
 */
import { normalizeApplication } from "./store";
import { type Application, sourceName, stageName, toStageId } from "./types";

const COLUMNS: { key: keyof Application; head: string }[] = [
  { key: "company", head: "Company" },
  { key: "role", head: "Role" },
  { key: "stage", head: "Stage" },
  { key: "location", head: "Location" },
  { key: "url", head: "Link" },
  { key: "dateApplied", head: "Date applied" },
  { key: "source", head: "Source" },
  { key: "salary", head: "Salary or stipend" },
  { key: "contact", head: "Contact" },
  { key: "nextStep", head: "Next step" },
  { key: "nextStepDue", head: "Next step due" },
  { key: "resumeVersion", head: "Resume version" },
  { key: "tags", head: "Tags" },
  { key: "notes", head: "Notes" },
  { key: "history", head: "Stage history" },
  { key: "createdAt", head: "Created" },
  { key: "updatedAt", head: "Updated" },
  { key: "id", head: "ID" },
];

/* --------------------------------------------------------------------------------------- CSV */

/**
 * A cell that starts with = + - @ (or a tab/CR) can run as a formula in a spreadsheet. Such cells are
 * written with a leading apostrophe, which spreadsheets hide; the importer removes it again.
 */
const FORMULA = /^[=+\-@\t\r]/;

function cell(v: string): string {
  const safe = FORMULA.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) || safe !== safe.trim() ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function uncell(v: string): string {
  return v.startsWith("'") && FORMULA.test(v.slice(1)) ? v.slice(1) : v;
}

function historyToText(h: Application["history"]): string {
  return h.map((e) => `${e.stage}:${e.date}`).join(" | ");
}

function historyFromText(s: string): Application["history"] {
  return s
    .split("|")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const i = p.lastIndexOf(":");
      const stage = toStageId(p.slice(0, i));
      const date = p.slice(i + 1).trim();
      return stage ? { stage, date } : null;
    })
    .filter((e): e is Application["history"][number] => e !== null);
}

export function toCSV(apps: Application[]): string {
  const lines = [COLUMNS.map((c) => c.head).join(",")];
  for (const a of apps) {
    lines.push(
      COLUMNS.map(({ key }) => {
        const v = a[key];
        if (key === "stage") return cell(stageName(a.stage));
        if (key === "source") return cell(a.source ? sourceName(a.source) : "");
        if (key === "tags") return cell(a.tags.join("; "));
        if (key === "history") return cell(historyToText(a.history));
        return cell(typeof v === "string" ? v : "");
      }).join(","),
    );
  }
  // a byte-order mark so Excel opens UTF-8 (₹, €, accented names) correctly
  return `﻿${lines.join("\r\n")}\r\n`;
}

/** RFC 4180 parser: quoted fields, doubled quotes, commas and line breaks inside quotes. */
export function parseCSV(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"' && field === "") quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const HEAD_ALIASES: Record<string, keyof Application> = {
  company: "company", employer: "company", organisation: "company", organization: "company",
  role: "role", position: "role", title: "role", "job title": "role",
  stage: "stage", status: "stage",
  location: "location", city: "location",
  link: "url", url: "url", "job link": "url",
  "date applied": "dateApplied", applied: "dateApplied", "applied on": "dateApplied",
  source: "source",
  "salary or stipend": "salary", salary: "salary", stipend: "salary", pay: "salary",
  contact: "contact", "contact person": "contact",
  "next step": "nextStep",
  "next step due": "nextStepDue", due: "nextStepDue", deadline: "nextStepDue",
  "resume version": "resumeVersion", "cv version": "resumeVersion",
  tags: "tags",
  notes: "notes",
  "stage history": "history",
  created: "createdAt",
  updated: "updatedAt",
  id: "id",
};

export interface ImportResult {
  apps: Application[];
  skipped: number;
}

export function fromCSV(text: string): ImportResult {
  const rows = parseCSV(text);
  if (rows.length < 2) return { apps: [], skipped: 0 };
  const keys = rows[0].map((h) => HEAD_ALIASES[h.trim().toLowerCase()]);
  if (!keys.includes("company") && !keys.includes("role")) throw new Error("No Company or Role column found.");
  const apps: Application[] = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const o: Record<string, unknown> = {};
    keys.forEach((k, i) => {
      if (!k) return;
      const v = uncell(r[i] ?? "");
      o[k] = k === "history" ? historyFromText(v) : v;
    });
    const a = normalizeApplication(o);
    if (a) apps.push(a);
    else skipped++;
  }
  return { apps, skipped };
}

/* -------------------------------------------------------------------------------------- JSON */

export function toJSON(apps: Application[]): string {
  return JSON.stringify(
    { format: "firstjobkit-tracker", version: 1, exportedAt: new Date().toISOString(), applications: apps },
    null,
    2,
  );
}

export function fromJSON(text: string): ImportResult {
  const data: unknown = JSON.parse(text);
  const list = Array.isArray(data)
    ? data
    : data && typeof data === "object" && Array.isArray((data as { applications?: unknown }).applications)
      ? (data as { applications: unknown[] }).applications
      : null;
  if (!list) throw new Error("This JSON file has no list of applications.");
  const apps: Application[] = [];
  let skipped = 0;
  for (const item of list) {
    const a = normalizeApplication(item);
    if (a) apps.push(a);
    else skipped++;
  }
  return { apps, skipped };
}

/** Merge imported rows into the current list: the same id is replaced, new ids are added. */
export function mergeApps(current: Application[], incoming: Application[]): { apps: Application[]; added: number; updated: number } {
  const byId = new Map(current.map((a) => [a.id, a]));
  let added = 0;
  let updated = 0;
  for (const a of incoming) {
    if (byId.has(a.id)) updated++;
    else added++;
    byId.set(a.id, a);
  }
  return { apps: [...byId.values()], added, updated };
}
