/**
 * Joining documents checklist: filter the data by country and situation, group by category, track
 * ticks and the user's own items, and export as TXT or CSV. Pure functions, no network.
 */
import { CATEGORIES, COUNTRIES, COUNTRY_BY_ID, PRIVACY_TIPS, SITUATIONS, STATUS_NAME, type Category, type CountryId, type DocItem, type Situation } from "./data";

export interface CustomItem {
  id: string;
  title: string;
}

export interface ChecklistState {
  country: CountryId;
  situation: Situation;
  /** ticked item ids (built-in and custom) */
  done: Record<string, boolean>;
  custom: CustomItem[];
}

export const INITIAL_STATE: ChecklistState = { country: "in", situation: "fresher", done: {}, custom: [] };

export const MAX_CUSTOM = 40;
export const MAX_CUSTOM_LENGTH = 160;

export function isCountryId(v: unknown): v is CountryId {
  return typeof v === "string" && COUNTRY_BY_ID.has(v as CountryId);
}

export function isSituation(v: unknown): v is Situation {
  return typeof v === "string" && SITUATIONS.some((s) => s.id === v);
}

/** The built-in items for one country and situation, in data order. Unknown ids fall back safely. */
export function itemsFor(country: CountryId, situation: Situation): DocItem[] {
  const c = COUNTRY_BY_ID.get(isCountryId(country) ? country : "other") ?? COUNTRIES[COUNTRIES.length - 1];
  const s: Situation = isSituation(situation) ? situation : "fresher";
  return c.items.filter((i) => i.for.includes(s));
}

export interface Group {
  category: Category;
  name: string;
  items: DocItem[];
}

/** Items grouped in the fixed category order; empty groups are left out. */
export function groupItems(items: DocItem[]): Group[] {
  return CATEGORIES.map((c) => ({ category: c.id, name: c.name, items: items.filter((i) => i.category === c.id) })).filter((g) => g.items.length > 0);
}

export function progress(items: { id: string }[], done: Record<string, boolean>): { done: number; total: number } {
  return { done: items.filter((i) => done[i.id]).length, total: items.length };
}

/** A tidy custom item title, or "" if it is empty. */
export function cleanTitle(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_CUSTOM_LENGTH);
}

/** The next free id for a custom item: "c1", "c2", ... (one more than the highest in use). */
export function nextCustomId(list: CustomItem[]): string {
  const max = list.reduce((m, c) => Math.max(m, Number(/^c(\d+)$/.exec(c.id)?.[1] ?? 0)), 0);
  return `c${max + 1}`;
}

/** Add a custom item unless it is empty, a repeat, or the list is full. Returns the new list. */
export function addCustom(list: CustomItem[], text: string, id: string): CustomItem[] {
  const title = cleanTitle(text);
  if (!title || list.length >= MAX_CUSTOM) return list;
  if (list.some((c) => c.title.toLowerCase() === title.toLowerCase())) return list;
  return [...list, { id, title }];
}

/** Read saved state defensively: anything malformed falls back to the defaults. */
export function normalizeState(raw: unknown): ChecklistState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<ChecklistState>;
  const done: Record<string, boolean> = {};
  if (r.done && typeof r.done === "object") {
    for (const [k, v] of Object.entries(r.done)) if (v === true) done[k] = true;
  }
  const custom = Array.isArray(r.custom)
    ? r.custom
        .filter((c): c is CustomItem => !!c && typeof c === "object" && typeof c.id === "string" && typeof c.title === "string" && cleanTitle(c.title) !== "")
        .slice(0, MAX_CUSTOM)
    : [];
  return {
    country: isCountryId(r.country) ? r.country : INITIAL_STATE.country,
    situation: isSituation(r.situation) ? r.situation : INITIAL_STATE.situation,
    done,
    custom,
  };
}

const situationName = (s: Situation) => SITUATIONS.find((x) => x.id === s)?.name ?? s;

/** Plain-text checklist with [x] / [ ] marks, grouped, with the source note and privacy tips. */
export function toText(state: ChecklistState): string {
  const s = normalizeState(state);
  const country = COUNTRY_BY_ID.get(s.country)!;
  const lines: string[] = [`Joining documents checklist: ${country.name}, ${situationName(s.situation).toLowerCase()}`, ""];
  for (const g of groupItems(itemsFor(s.country, s.situation))) {
    lines.push(g.name);
    for (const i of g.items) {
      lines.push(`[${s.done[i.id] ? "x" : " "}] ${i.title} (${STATUS_NAME[i.status]})`);
      lines.push(`    ${i.detail}`);
    }
    lines.push("");
  }
  if (s.custom.length) {
    lines.push("Your own items");
    for (const c of s.custom) lines.push(`[${s.done[c.id] ? "x" : " "}] ${c.title}`);
    lines.push("");
  }
  lines.push("Privacy tips");
  for (const t of PRIVACY_TIPS) lines.push(`- ${t}`);
  lines.push("", `Sources: ${country.source}`, "General guidance, not legal advice. Ask HR for their exact list.");
  return `${lines.join("\n")}\n`;
}

/** One CSV cell: quoted when needed; a leading =, +, - or @ is prefixed so spreadsheets do not run it. */
export function csvCell(v: string): string {
  let s = v.replace(/\r?\n/g, " ");
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(state: ChecklistState): string {
  const s = normalizeState(state);
  const rows: string[][] = [["Category", "Document", "Details", "Status", "Done"]];
  const catName = new Map(CATEGORIES.map((c) => [c.id, c.name]));
  for (const i of itemsFor(s.country, s.situation)) {
    rows.push([catName.get(i.category) ?? i.category, i.title, i.detail, STATUS_NAME[i.status], s.done[i.id] ? "Yes" : "No"]);
  }
  for (const c of s.custom) rows.push(["Your own items", c.title, "", "", s.done[c.id] ? "Yes" : "No"]);
  return `${rows.map((r) => r.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The checklist as escaped HTML for printing on a clean page. */
export function toPrintHtml(state: ChecklistState): string {
  const s = normalizeState(state);
  const country = COUNTRY_BY_ID.get(s.country)!;
  const box = (id: string) => (s.done[id] ? "&#9745;" : "&#9744;");
  const parts: string[] = [
    `<h1>Joining documents checklist</h1><p class="meta">${esc(country.name)}, ${esc(situationName(s.situation).toLowerCase())}</p>`,
  ];
  for (const g of groupItems(itemsFor(s.country, s.situation))) {
    parts.push(
      `<section><h2>${esc(g.name)}</h2><ul style="list-style:none;padding-left:0">${g.items
        .map((i) => `<li>${box(i.id)} <span class="label">${esc(i.title)}</span> (${esc(STATUS_NAME[i.status])})<br>${esc(i.detail)}</li>`)
        .join("")}</ul></section>`,
    );
  }
  if (s.custom.length) {
    parts.push(`<section><h2>Your own items</h2><ul style="list-style:none;padding-left:0">${s.custom.map((c) => `<li>${box(c.id)} ${esc(c.title)}</li>`).join("")}</ul></section>`);
  }
  parts.push(`<section><h2>Privacy tips</h2><ul>${PRIVACY_TIPS.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>`);
  parts.push(`<p class="meta">Sources: ${esc(country.source)} General guidance, not legal advice. Ask HR for their exact list.</p>`);
  return parts.join("");
}
