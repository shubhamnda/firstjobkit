import { withBase } from "@/lib/site";
import { jobEngine } from "./client";
import type { SuggestFile, SuggestKind } from "./suggest-format";

export interface Suggestion {
  kind: SuggestKind;
  label: string;
  n: number;
}

let file: Promise<SuggestFile | null> | null = null;

/** The build's suggest.json, fetched once per visit (null for builds without one). */
export function loadSuggestions(): Promise<SuggestFile | null> {
  file ??= (async () => {
    try {
      const m = await jobEngine().manifest();
      if (!m.suggest) return null;
      const res = await fetch(withBase(`/data/v2/${m.base}${m.suggest}`));
      return res.ok ? ((await res.json()) as SuggestFile) : null;
    } catch {
      return null;
    }
  })();
  file.then((f) => {
    if (!f) file = null; // try again next time
  });
  return file;
}

/**
 * Suggestions for what was typed: every typed word must start a word of the label.
 * Labels that start with the whole query rank first, then by job count; at most `max`,
 * and at most 4 of one kind so titles, skills, companies and places all show.
 */
export function matchSuggestions(data: SuggestFile, query: string, max = 8): Suggestion[] {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];
  const words = q.split(/\s+/);
  const out: (Suggestion & { rank: number })[] = [];
  for (const kind of ["t", "s", "c", "l"] as SuggestKind[]) {
    for (const [label, n] of data[kind]) {
      const low = label.toLowerCase();
      if (low === q) continue;
      const parts = low.split(/[\s/(),.-]+/);
      if (!words.every((w) => parts.some((p) => p.startsWith(w)))) continue;
      out.push({ kind, label, n, rank: (low.startsWith(q) ? 2 : 0) + (kind === "t" ? 0.5 : 0) });
    }
  }
  out.sort((a, b) => b.rank - a.rank || b.n - a.n);
  const perKind: Record<string, number> = {};
  const picked: Suggestion[] = [];
  for (const s of out) {
    if ((perKind[s.kind] = (perKind[s.kind] ?? 0) + 1) > 4) continue;
    picked.push({ kind: s.kind, label: s.label, n: s.n });
    if (picked.length >= max) break;
  }
  return picked;
}
