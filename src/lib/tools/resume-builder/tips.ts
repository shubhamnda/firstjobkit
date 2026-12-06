/**
 * Writing help for the resume builder. Rules only, no AI: action verbs, weak phrases, bullet checks,
 * whole-resume checks and short regional notes.
 */
import type { Resume } from "@/lib/resume/schema";
import type { ResumeDoc } from "@/lib/resume/format";

/* ------------------------------------------------------------------ action verbs */

export interface VerbGroup {
  name: string;
  verbs: string[];
}

/** shown in the past tense (what you did); the base form is accepted too (current roles) */
export const VERB_GROUPS: VerbGroup[] = [
  { name: "Built", verbs: ["Built", "Designed", "Developed", "Created", "Implemented", "Launched", "Prototyped", "Engineered", "Automated", "Deployed"] },
  { name: "Improved", verbs: ["Improved", "Reduced", "Increased", "Optimised", "Streamlined", "Simplified", "Accelerated", "Upgraded", "Refactored", "Fixed"] },
  { name: "Led", verbs: ["Led", "Organised", "Coordinated", "Managed", "Mentored", "Trained", "Founded", "Directed", "Delegated", "Recruited"] },
  { name: "Analysed", verbs: ["Analysed", "Researched", "Evaluated", "Measured", "Tested", "Investigated", "Modelled", "Surveyed", "Identified", "Forecast"] },
  { name: "Communicated", verbs: ["Presented", "Wrote", "Published", "Explained", "Negotiated", "Persuaded", "Documented", "Edited", "Pitched", "Taught"] },
  { name: "Delivered", verbs: ["Delivered", "Achieved", "Completed", "Won", "Raised", "Sold", "Secured", "Exceeded", "Shipped", "Served"] },
];

/** base forms for the past forms above that do not follow "-ed"/"-d" */
const IRREGULAR_BASE: Record<string, string> = {
  built: "build", led: "lead", wrote: "write", won: "win", sold: "sell", taught: "teach", forecast: "forecast",
  ran: "run", made: "make", drove: "drive", grew: "grow", cut: "cut", set: "set", drew: "draw", spoke: "speak",
  gave: "give", took: "take", brought: "bring", found: "find", held: "hold", began: "begin", chose: "choose",
  oversaw: "oversee", undertook: "undertake", shipped: "ship",
};

const EXTRA_VERBS = [
  "achieved", "adapted", "administered", "advised", "applied", "arranged", "assembled", "assessed", "audited", "authored",
  "balanced", "boosted", "briefed", "budgeted", "calculated", "captured", "chaired", "championed", "cleaned", "coached",
  "collaborated", "collected", "compiled", "composed", "conducted", "configured", "consolidated", "constructed", "consulted",
  "contributed", "converted", "curated", "debugged", "defined", "demonstrated", "derived", "devised", "diagnosed", "doubled",
  "drafted", "drove", "earned", "enabled", "enhanced", "established", "estimated", "executed", "expanded", "facilitated",
  "formulated", "generated", "guided", "halved", "handled", "headed", "hosted", "illustrated", "initiated", "innovated",
  "inspected", "installed", "integrated", "interviewed", "introduced", "invented", "launched", "lowered", "maintained",
  "mapped", "marketed", "migrated", "monitored", "motivated", "navigated", "operated", "orchestrated", "oversaw", "partnered",
  "performed", "piloted", "planned", "prepared", "prioritised", "prioritized", "produced", "programmed", "promoted", "proposed",
  "provided", "ran", "rebuilt", "recommended", "reconciled", "redesigned", "replaced", "reported", "represented", "resolved",
  "restructured", "revamped", "reviewed", "revised", "rewrote", "saved", "scaled", "scheduled", "scripted", "selected",
  "shaped", "solved", "spearheaded", "standardised", "standardized", "started", "steered", "structured", "supervised",
  "supported", "synthesised", "synthesized", "tracked", "transformed", "translated", "tripled", "troubleshot", "tutored",
  "uncovered", "unified", "validated", "verified", "visualised", "visualized", "volunteered", "organized", "optimized",
  "analyzed", "modeled", "utilised", "utilized", "used",
];

/** Possible base forms of a past-tense verb ("created" -> create, "launched" -> launch). Over-generating is harmless. */
function basesOf(past: string): string[] {
  const p = past.toLowerCase();
  if (IRREGULAR_BASE[p]) return [IRREGULAR_BASE[p]];
  if (p.endsWith("ied")) return [p.slice(0, -3) + "y"];
  if (!p.endsWith("ed")) return [p];
  const out = [p.slice(0, -1), p.slice(0, -2)];
  const stem = p.slice(0, -2);
  if (/([bdgmnprt])\1$/.test(stem)) out.push(stem.slice(0, -1)); // planned -> plan
  return out;
}

const VERB_SET: Set<string> = (() => {
  const s = new Set<string>();
  const add = (w: string) => {
    const l = w.toLowerCase();
    s.add(l);
    for (const b of basesOf(l)) {
      s.add(b);
      s.add(b + "s");
      s.add(b + "ing");
      if (b.endsWith("e")) s.add(b.slice(0, -1) + "ing");
    }
  };
  for (const g of VERB_GROUPS) g.verbs.forEach(add);
  EXTRA_VERBS.forEach(add);
  return s;
})();

/* ------------------------------------------------------------------ weak phrases */

export const WEAK_PHRASES: { phrase: RegExp; label: string; hint: string }[] = [
  { phrase: /\bresponsible for\b/i, label: "responsible for", hint: "say what you did instead" },
  { phrase: /\bhelped (with|to)?\b/i, label: "helped", hint: "name your part of the work" },
  { phrase: /\bassisted (with|in)\b/i, label: "assisted with", hint: "name your part of the work" },
  { phrase: /\bworked on\b/i, label: "worked on", hint: "use a specific verb: built, wrote, tested" },
  { phrase: /\bduties included\b/i, label: "duties included", hint: "list results, not duties" },
  { phrase: /\binvolved in\b/i, label: "involved in", hint: "say what you did" },
  { phrase: /\bparticipated in\b/i, label: "participated in", hint: "say what you contributed" },
  { phrase: /\btasked with\b/i, label: "tasked with", hint: "say what you did" },
  { phrase: /\bin charge of\b/i, label: "in charge of", hint: "try led or managed, with a number" },
  { phrase: /\b(various|several|many|multiple) (tasks|things|projects|duties)\b/i, label: "vague amount", hint: "name them or count them" },
  { phrase: /\betc\.?/i, label: "etc.", hint: "list the items that matter, drop the rest" },
  { phrase: /\b(hard[- ]?working|team player|go-getter|self-starter|detail[- ]oriented|passionate|synergy|dynamic)\b/i, label: "buzzword", hint: "show it with an example instead" },
];

/* ------------------------------------------------------------------ bullet checks */

export interface BulletTip {
  ok: boolean;
  text: string;
}

const NUMBER_RE = /\d|%|\b(one|two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand|million|half|double|twice|triple)\b/i;

export function wordCount(s: string): number {
  return s.trim() ? s.trim().split(/\s+/).length : 0;
}

export function startsWithActionVerb(s: string): boolean {
  const first = s.trim().replace(/^[-•*–\s]+/, "").split(/[\s,;:]+/)[0]?.toLowerCase().replace(/[^a-z-]/g, "") ?? "";
  if (!first) return false;
  if (VERB_SET.has(first)) return true;
  // most other past-tense verbs end in -ed; exclude words that only look like it
  return first.length >= 5 && first.endsWith("ed") && !["need", "speed", "seed", "feed", "breed"].some((w) => first.endsWith(w));
}

/** Checks for one bullet. Returns an empty list for an empty bullet. */
export function bulletTips(text: string): BulletTip[] {
  const s = text.trim();
  if (!s) return [];
  const tips: BulletTip[] = [];
  const first = s.split(/\s+/)[0].toLowerCase().replace(/[^a-z']/g, "");
  if (["i", "my", "we", "our", "i'm", "i've"].includes(first)) tips.push({ ok: false, text: `Drop "${s.split(/\s+/)[0]}": start with the verb` });
  else if (!startsWithActionVerb(s)) tips.push({ ok: false, text: "Start with an action verb" });

  for (const w of WEAK_PHRASES) if (w.phrase.test(s)) tips.push({ ok: false, text: `"${w.label}": ${w.hint}` });

  if (!NUMBER_RE.test(s)) tips.push({ ok: false, text: "Add a number (how many, how much, how fast)" });
  const n = wordCount(s);
  if (n < 8) tips.push({ ok: false, text: `Short (${n} words): add the result or scale` });
  else if (n > 30) tips.push({ ok: false, text: `Long (${n} words): aim for 8 to 30` });

  if (tips.length === 0) tips.push({ ok: true, text: "Strong: verb, number, right length" });
  return tips;
}

/* ------------------------------------------------------------------ characters the built-in PDF fonts can show */

// Windows-1252 (WinAnsi), the encoding of the standard PDF fonts used for the download
const WIN_ANSI_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

/** Characters in the text that Helvetica/Times in a PDF cannot show (they would be dropped or garbled). */
export function unsupportedPdfChars(text: string): string[] {
  const bad = new Set<string>();
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (c === 10 || c === 13 || c === 9) continue;
    if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_ANSI_EXTRA.has(ch)) continue;
    bad.add(ch);
  }
  return [...bad];
}

/* ------------------------------------------------------------------ whole-resume checks */

export interface ResumeCheck {
  id: string;
  level: "ok" | "warn" | "bad";
  text: string;
}

export function resumeChecks(r: Resume, doc: ResumeDoc, pages: number): ResumeCheck[] {
  const out: ResumeCheck[] = [];
  const b = r.basics;
  out.push(b.name.trim() ? { id: "name", level: "ok", text: "Name at the top" } : { id: "name", level: "bad", text: "Add your name" });
  out.push(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())
      ? { id: "email", level: "ok", text: "Email address" }
      : { id: "email", level: "bad", text: b.email.trim() ? "Check the email address format" : "Add an email address" },
  );
  out.push(b.phone.replace(/\D/g, "").length >= 7 ? { id: "phone", level: "ok", text: "Phone number" } : { id: "phone", level: "warn", text: "Add a phone number with country code" });
  const hasLink = b.profiles.some((p) => p.url.trim()) || b.url.trim();
  out.push(hasLink ? { id: "links", level: "ok", text: "Profile link (LinkedIn, GitHub or portfolio)" } : { id: "links", level: "warn", text: "Add a LinkedIn, GitHub or portfolio link" });
  out.push(r.education.some((e) => e.institution.trim()) ? { id: "edu", level: "ok", text: "Education" } : { id: "edu", level: "bad", text: "Add your education" });
  out.push(r.skills.some((s) => s.keywords.some((k) => k.trim())) ? { id: "skills", level: "ok", text: "Skills listed" } : { id: "skills", level: "warn", text: "Add a skills section with the tools you know" });

  const bullets = [...r.work, ...r.projects, ...r.volunteer].flatMap((e) => e.highlights).map((h) => h.trim()).filter(Boolean);
  if (bullets.length) {
    const withNum = bullets.filter((h) => NUMBER_RE.test(h)).length;
    const strongStart = bullets.filter(startsWithActionVerb).length;
    out.push(
      withNum / bullets.length >= 0.5
        ? { id: "nums", level: "ok", text: `${withNum} of ${bullets.length} bullets have a number` }
        : { id: "nums", level: "warn", text: `Only ${withNum} of ${bullets.length} bullets have a number` },
    );
    out.push(
      strongStart === bullets.length
        ? { id: "verbs", level: "ok", text: "Every bullet starts with an action verb" }
        : { id: "verbs", level: "warn", text: `${bullets.length - strongStart} bullet${bullets.length - strongStart === 1 ? "" : "s"} could start with a stronger verb` },
    );
  } else if (r.work.length || r.projects.length) {
    out.push({ id: "nums", level: "warn", text: "Add bullet points to your experience or projects" });
  }

  const sw = wordCount(b.summary);
  if (sw > 60) out.push({ id: "summary", level: "warn", text: `Summary is ${sw} words: keep it under 60` });

  if (pages > 1.02) out.push({ id: "pages", level: "warn", text: `About ${pages.toFixed(1)} pages: most student resumes fit on one` });
  else if (doc.name) out.push({ id: "pages", level: "ok", text: "Fits on one page" });

  const allText = JSON.stringify(doc);
  const bad = unsupportedPdfChars(allText);
  if (bad.length)
    out.push({ id: "chars", level: "warn", text: `The PDF fonts cannot show ${bad.slice(0, 6).join(" ")}. Replace them, or use Print and save as PDF.` });
  return out;
}

/* ------------------------------------------------------------------ regional notes */

export interface RegionNote {
  id: string;
  name: string;
  notes: string[];
}

export const REGION_NOTES: RegionNote[] = [
  {
    id: "global",
    name: "Anywhere",
    notes: [
      "Leave out a photo, date of birth and marital status unless the job ad asks for them.",
      "Reverse-chronological order: newest first in every section.",
      "Match the words in the job ad where they are true for you.",
    ],
  },
  {
    id: "us-ca",
    name: "United States and Canada",
    notes: [
      "Called a resume. A CV there usually means a longer academic CV.",
      "No photo, age, date of birth, marital status or nationality: employers avoid them because of anti-discrimination rules.",
      "One page is the norm for students and new graduates. US Letter paper.",
    ],
  },
  {
    id: "uk-ie",
    name: "United Kingdom and Ireland",
    notes: [
      "Called a CV. Up to two pages is normal; one page is fine for students.",
      "No photo or date of birth. A short personal statement at the top is common.",
      "A4 paper. Grades can be given as a classification (First, 2:1) or a percentage.",
    ],
  },
  {
    id: "in",
    name: "India",
    notes: [
      "Resume and CV are used for the same thing. One page is usual for freshers.",
      "A photo, date of birth, marital status and father's name are not needed.",
      "Give CGPA or percentage and your graduation year. Projects and internships carry weight.",
    ],
  },
  {
    id: "de",
    name: "Germany, Austria and Switzerland",
    notes: [
      "Called a Lebenslauf. A tabular, reverse-chronological CV is standard; often one to two pages.",
      "A photo and date of birth are optional, not required. Many applicants now leave them out.",
      "Give language levels on the CEFR scale (A1 to C2).",
    ],
  },
  {
    id: "eu",
    name: "Rest of Europe",
    notes: [
      "Called a CV. Photo customs vary by country, so check local job ads.",
      "Give language levels on the CEFR scale (A1 to C2).",
      "The Europass format exists, but a clean one-page CV is widely accepted.",
    ],
  },
  {
    id: "au-nz",
    name: "Australia and New Zealand",
    notes: [
      "Resume and CV are both used. One to two pages for students.",
      "No photo, age or marital status.",
      "Referees are often listed at the end, or noted as available on request.",
    ],
  },
  {
    id: "sg",
    name: "Singapore",
    notes: [
      "Usually called a resume. A photo is optional.",
      "Employers often ask about citizenship or work pass status, so you may state it.",
      "One page for fresh graduates; include grades (GPA or class of honours).",
    ],
  },
  {
    id: "gulf",
    name: "Gulf states (UAE, Saudi Arabia, Qatar)",
    notes: [
      "Called a CV. A photo, nationality and visa status are commonly included.",
      "Give your current location and notice period or availability.",
      "Two pages are common; one page is fine for fresh graduates.",
    ],
  },
];
