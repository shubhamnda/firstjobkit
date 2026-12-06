/**
 * Phrases that make a cover letter (or any application text) sound like every other one,
 * each with a concrete alternative. Shared by the cover letter and outreach tools.
 */
export interface Cliche {
  id: string;
  pattern: RegExp;
  label: string;
  fix: string;
}

export const CLICHES: Cliche[] = [
  {
    id: "writing-to",
    pattern: /\bI(?: am|'m|’m) writing (?:to|in order to) (?:apply|express|submit)[^.]*/gi,
    label: "“I am writing to apply…”",
    fix: "Start with the role and one fact about you: “I’m applying for the Data Analyst role. I’m a final-year economics student…”",
  },
  {
    id: "passionate",
    pattern: /\bpassion(?:ate|ately)?\b/gi,
    label: "“passionate”",
    fix: "Show it with something you did: “I’ve built three small apps in my own time.”",
  },
  {
    id: "team-player",
    pattern: /\bteam[- ]player\b/gi,
    label: "“team player”",
    fix: "Name a team result instead: “Our team of four shipped the app in six weeks.”",
  },
  {
    id: "hard-working",
    pattern: /\bhard[- ]?working\b|\bwork(?:ing)? hard\b/gi,
    label: "“hard-working”",
    fix: "Give the evidence instead: what you did, how much of it, and the result.",
  },
  {
    id: "detail",
    pattern: /\bdetail[- ]oriented\b|\battention to detail\b/gi,
    label: "“detail-oriented”",
    fix: "Show a detail you caught, and what it saved.",
  },
  {
    id: "self-starter",
    pattern: /\bself[- ]starter\b|\bgo[- ]getter\b|\bself[- ]motivated\b/gi,
    label: "“self-starter”",
    fix: "Name something you started without being asked.",
  },
  {
    id: "fast-learner",
    pattern: /\b(?:fast|quick) learner\b|\blearn(?:s)? quickly\b/gi,
    label: "“fast learner”",
    fix: "Give one thing you learned quickly, and how fast: “learned SQL in three weeks to finish a project”.",
  },
  {
    id: "communication",
    pattern: /\b(?:excellent|strong|great|good) communication skills\b/gi,
    label: "“excellent communication skills”",
    fix: "Show it: a presentation you gave, a report people used, a tutorial you ran.",
  },
  {
    id: "fit",
    pattern: /\b(?:perfect|ideal|great|excellent|strong) (?:fit|candidate|match)\b/gi,
    label: "“perfect fit”",
    fix: "Let the evidence argue it. Name the two things you have that the job asks for.",
  },
  {
    id: "outside-box",
    pattern: /\bthink(?:ing)? outside the box\b/gi,
    label: "“think outside the box”",
    fix: "Describe the unusual idea and what it changed.",
  },
  {
    id: "results-driven",
    pattern: /\bresults?[- ]driven\b|\bproven track record\b|\bdynamic\b|\bsynerg(?:y|ies)\b/gi,
    label: "Buzzwords",
    fix: "Replace with a specific result and a number.",
  },
  {
    id: "dream",
    pattern: /\bdream (?:job|company|role)\b/gi,
    label: "“dream job”",
    fix: "Say what specifically draws you to the work.",
  },
  {
    id: "whom",
    pattern: /\bto whom it may concern\b/gi,
    label: "“To whom it may concern”",
    fix: "Use the person’s name, or “Dear Hiring Manager”.",
  },
  {
    id: "esteemed",
    pattern: /\besteemed\b|\breputed (?:company|organi[sz]ation|firm)\b|\bkindly do the needful\b|\brespected sir\b/gi,
    label: "Set formal phrases",
    fix: "Say plainly what you respect about the company, and what you are asking for.",
  },
  {
    id: "believe",
    pattern: /\bI (?:truly |strongly |firmly )?(?:believe|feel|think) (?:that )?I (?:would|will|am|could)\b/gi,
    label: "“I believe I would…”",
    fix: "State it directly and back it up: “I can…, as when I…”.",
  },
  {
    id: "opportunity",
    pattern: /\b(?:this|an) (?:amazing|exciting|incredible|wonderful) opportunity\b/gi,
    label: "“exciting opportunity”",
    fix: "Name what is interesting about the role itself.",
  },
];

export interface ClicheHit {
  cliche: Cliche;
  /** the exact text found, first occurrence */
  found: string;
  count: number;
}

export function findCliches(text: string): ClicheHit[] {
  const hits: ClicheHit[] = [];
  for (const c of CLICHES) {
    const m = text.match(c.pattern);
    if (m && m.length) hits.push({ cliche: c, found: m[0], count: m.length });
  }
  const bangs = (text.match(/!/g) ?? []).length;
  if (bangs) {
    hits.push({
      cliche: { id: "exclamation", pattern: /!/g, label: "Exclamation marks", fix: "Use full stops. Calm reads as confident." },
      found: "!",
      count: bangs,
    });
  }
  return hits;
}

const GENERIC_REASON = /\b(great|good|reputed|leading|top|best|renowned|prestigious|growing|fast[- ]growing|well[- ]known) (company|organi[sz]ation|firm|brand|employer|place)\b|\b(growth|learning|career) opportunit|\bwork culture\b|\breputation\b|\bindustry leader\b|\bleader in\b/i;

export interface Advice {
  id: string;
  ok: boolean;
  text: string;
}

/** Content checks beyond clichés: is the reason specific, do the results have numbers. */
export function adviseInputs(i: { reason: string; result1: string; result2: string; exp2: string; company: string }): Advice[] {
  const out: Advice[] = [];
  const reason = i.reason.trim();
  if (reason) {
    const generic = GENERIC_REASON.test(reason) || reason.split(/\s+/).length < 6;
    out.push({
      id: "reason",
      ok: !generic,
      text: generic
        ? "Your reason could fit any company. Name something only they have: a product you use, a project, a report, a recent change."
        : "Your reason is specific to the company.",
    });
  }
  const results = [i.result1, i.result2].filter((r) => r.trim());
  if (results.length) {
    const withNumbers = results.filter((r) => /\d/.test(r)).length;
    out.push({
      id: "numbers",
      ok: withNumbers > 0,
      text: withNumbers
        ? `${withNumbers === results.length ? "Your results include" : "One result includes"} a number. Numbers make evidence easy to believe.`
        : "Add a number to a result if you can: time saved, people reached, a grade, users, money.",
    });
  }
  if (!i.exp2.trim() && i.reason.trim()) {
    out.push({ id: "second", ok: false, text: "A second example makes the letter more convincing. Coursework, a society role or a part-time job counts." });
  }
  return out;
}
