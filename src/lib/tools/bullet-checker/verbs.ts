/**
 * Action verbs for resume bullets, by what they show, with their forms.
 * British and American spellings are both listed where they differ.
 */

export type VerbCategory = "lead" | "build" | "analyse" | "improve" | "communicate" | "support";

export const VERB_CATEGORIES: { id: VerbCategory; name: string; line: string }[] = [
  { id: "lead", name: "Lead", line: "You ran something or guided people." },
  { id: "build", name: "Build", line: "You made something that did not exist." },
  { id: "analyse", name: "Analyse", line: "You found something out." },
  { id: "improve", name: "Improve", line: "You made something better, faster or cheaper." },
  { id: "communicate", name: "Communicate", line: "You wrote, presented or persuaded." },
  { id: "support", name: "Support", line: "You helped people or kept things running." },
];

/** base -> past for irregular verbs */
const IRREGULAR: Record<string, string> = {
  lead: "led", build: "built", run: "ran", oversee: "oversaw", write: "wrote", grow: "grew", cut: "cut", win: "won",
  teach: "taught", set: "set", make: "made", sell: "sold", speak: "spoke", draw: "drew", take: "took", give: "gave",
  bring: "brought", find: "found", rebuild: "rebuilt", rewrite: "rewrote", drive: "drove", begin: "began", undertake: "undertook",
};

/** verbs whose final consonant doubles (plan -> planned, planning) */
const DOUBLE = new Set(["plan", "ship", "map", "scan", "spot", "prep", "top", "admit", "commit", "submit", "refer", "control", "program", "step"]);

export const VERBS: Record<VerbCategory, string[]> = {
  lead: ["lead", "direct", "coordinate", "manage", "organise", "organize", "oversee", "run", "chair", "head", "mentor", "supervise", "delegate", "spearhead", "launch", "initiate", "recruit", "train", "guide", "captain", "steer", "mobilise", "mobilize", "champion", "orchestrate"],
  build: ["build", "create", "design", "develop", "engineer", "implement", "establish", "found", "program", "code", "prototype", "deploy", "automate", "produce", "write", "draft", "introduce", "assemble", "configure", "integrate", "architect", "publish", "launch", "set", "compose", "invent", "pilot", "rebuild", "rewrite"],
  analyse: ["analyse", "analyze", "assess", "evaluate", "research", "investigate", "measure", "model", "forecast", "audit", "calculate", "identify", "examine", "test", "survey", "map", "quantify", "review", "compare", "diagnose", "interpret", "track", "benchmark", "validate", "verify", "discover", "find"],
  improve: ["improve", "increase", "reduce", "cut", "grow", "streamline", "optimise", "optimize", "accelerate", "boost", "expand", "raise", "save", "simplify", "redesign", "upgrade", "strengthen", "transform", "restructure", "modernise", "modernize", "lower", "eliminate", "fix", "consolidate", "standardise", "standardize", "revamp", "achieve", "exceed", "surpass", "win", "earn", "secure", "double", "triple", "shorten", "speed", "refine", "enhance"],
  communicate: ["present", "negotiate", "persuade", "pitch", "author", "edit", "translate", "collaborate", "partner", "liaise", "convince", "advise", "consult", "advocate", "promote", "report", "brief", "interview", "facilitate", "host", "moderate", "demonstrate", "explain", "teach", "speak", "influence", "summarise", "summarize", "document"],
  support: ["support", "resolve", "serve", "coach", "tutor", "onboard", "maintain", "schedule", "prepare", "administer", "answer", "respond", "process", "deliver", "troubleshoot", "triage", "volunteer", "arrange", "handle", "organise", "coordinate", "sell", "reconcile", "update", "monitor", "inspect", "file", "distribute", "welcome", "care"],
};

export function pastOf(base: string): string {
  if (IRREGULAR[base]) return IRREGULAR[base];
  if (base.endsWith("e")) return base + "d";
  if (/[^aeiou]y$/.test(base)) return base.slice(0, -1) + "ied";
  if (DOUBLE.has(base)) return base + base.slice(-1) + "ed";
  return base + "ed";
}

export function ingOf(base: string): string {
  if (base === "die") return "dying";
  if (/[^e]e$/.test(base) && base !== "be") return base.slice(0, -1) + "ing";
  if (DOUBLE.has(base)) return base + base.slice(-1) + "ing";
  return base + "ing";
}

export function thirdOf(base: string): string {
  if (/(?:s|sh|ch|x|z)$/.test(base)) return base + "es";
  if (/[^aeiou]y$/.test(base)) return base.slice(0, -1) + "ies";
  return base + "s";
}

export type VerbForm = "base" | "past" | "third" | "ing";

export interface VerbInfo {
  base: string;
  past: string;
  form: VerbForm;
  categories: VerbCategory[];
}

let LOOKUP: Map<string, VerbInfo> | null = null;

function lookup(): Map<string, VerbInfo> {
  if (LOOKUP) return LOOKUP;
  const m = new Map<string, VerbInfo>();
  const cats = new Map<string, VerbCategory[]>();
  for (const [cat, list] of Object.entries(VERBS) as [VerbCategory, string[]][]) {
    for (const v of list) cats.set(v, [...(cats.get(v) ?? []), cat]);
  }
  for (const [base, categories] of cats) {
    const past = pastOf(base);
    const entries: [string, VerbForm][] = [
      [base, "base"],
      [thirdOf(base), "third"],
      [ingOf(base), "ing"],
      [past, "past"],
    ];
    for (const [form, kind] of entries) {
      // past wins over base for verbs like "cut", "set"
      const prev = m.get(form);
      if (prev && prev.form === "past") continue;
      m.set(form, { base, past, form: kind, categories });
    }
  }
  LOOKUP = m;
  return m;
}

/** Look up a word as a known action verb, in any form. */
export function verbInfo(word: string): VerbInfo | null {
  return lookup().get(word.toLowerCase()) ?? null;
}

/** Past-tense verbs of a category, capitalised, for the picker. */
export function pickerVerbs(cat: VerbCategory): string[] {
  return [...new Set(VERBS[cat].map((b) => pastOf(b)))].map((v) => v[0].toUpperCase() + v.slice(1));
}

/** Present-tense verbs of a category, capitalised (for a current role). */
export function pickerVerbsPresent(cat: VerbCategory): string[] {
  return [...new Set(VERBS[cat])].map((v) => v[0].toUpperCase() + v.slice(1));
}
