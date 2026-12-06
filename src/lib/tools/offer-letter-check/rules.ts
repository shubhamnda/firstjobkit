/**
 * Offer letter check: finds clauses worth understanding before signing (bonds, fees, notice,
 * non-competes, clawbacks, CTC components...) with short explanations. Deterministic, no network.
 * Not legal advice: rules differ by country, and wording matters.
 */

export type Severity = "review" | "ask" | "info";

export interface Finding {
  id: string;
  title: string;
  severity: Severity;
  /** a short extracted value, e.g. "90 days" */
  value?: string;
  excerpts: string[];
  explain: string;
  ask: string[];
}

export interface KeyTerm {
  label: string;
  value: string;
}

export interface Missing {
  title: string;
  ask: string;
}

export interface OfferResult {
  findings: Finding[];
  terms: KeyTerm[];
  missing: Missing[];
  questions: string[];
  words: number;
}

export const SEVERITY_NAME: Record<Severity, string> = { review: "Review carefully", ask: "Worth asking about", info: "Good to know" };

/* ------------------------------------------------------------------ sentences */

const ABBREVIATIONS = new Set(["rs", "no", "nos", "mr", "mrs", "ms", "dr", "pvt", "ltd", "inc", "co", "corp", "llc", "plc", "approx", "incl", "eg", "ie", "viz", "vs", "etc", "st", "jr", "sr", "pa", "dept", "ref", "sec", "cl", "u.s", "e.g", "i.e", "p.a"]);

export function splitSentences(text: string): string[] {
  const out: string[] = [];
  for (const rawLine of text.replace(/\r/g, "").split(/\n+/)) {
    const line = rawLine.trim();
    if (!line) continue;
    let start = 0;
    const re = /[.;!?]\s+(?=[A-Z0-9("'₹$£€])/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const before = line.slice(start, m.index);
      const lastWord = (before.split(/\s+/).pop() ?? "").toLowerCase().replace(/[^a-z.]/g, "");
      if (line[m.index] === "." && (ABBREVIATIONS.has(lastWord) || /^[a-z]$/.test(lastWord))) continue;
      out.push(line.slice(start, m.index + 1).trim());
      start = m.index + m[0].length;
    }
    const rest = line.slice(start).trim();
    if (rest) out.push(rest);
  }
  return out;
}

const shorten = (s: string, max = 260) => (s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, "")}…` : s);

/* ------------------------------------------------------------------ values */

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  fifteen: 15, eighteen: 18, twenty: 20, "twenty-four": 24, "twenty four": 24, thirty: 30, "thirty-six": 36, forty: 40,
  "forty-five": 45, sixty: 60, ninety: 90,
};

const DURATION_RE =
  /\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|eighteen|twenty[- ]four|twenty|thirty[- ]six|thirty|forty[- ]five|forty|sixty|ninety)\s*(?:\(\s*\d{1,3}\s*\)\s*)?(?:calendar\s+|working\s+|business\s+|clear\s+)?(day|week|month|year)s?(?:['’]s?)?\b/gi;

export interface Duration {
  n: number;
  unit: "day" | "week" | "month" | "year";
  days: number;
  text: string;
}

export function durations(s: string): Duration[] {
  const out: Duration[] = [];
  const re = new RegExp(DURATION_RE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const raw = m[1].toLowerCase().replace(/\s+/, "-");
    const n = /^\d+$/.test(raw) ? Number(raw) : (NUMBER_WORDS[raw] ?? NUMBER_WORDS[raw.replace("-", " ")] ?? 0);
    if (!n) continue;
    const unit = m[2].toLowerCase() as Duration["unit"];
    const days = unit === "day" ? n : unit === "week" ? n * 7 : unit === "month" ? n * 30 : n * 365;
    out.push({ n, unit, days, text: `${n} ${unit}${n === 1 ? "" : "s"}` });
  }
  return out;
}

const MONEY_RE =
  /(?:₹|rs\.?|inr|\$|usd|us\$|£|gbp|€|eur|aud|a\$|cad|c\$|sgd|s\$)\s?\d(?:[\d,]*\d)?(?:\.\d+)?(?:\s?(?:lakhs?|lacs?|lpa|crores?|cr|k|million|m)\b)?|\b\d(?:[\d,]*\d)?(?:\.\d+)?\s?(?:lakhs?|lacs?|lpa|crores?|rupees|dollars|pounds|euros)\b/gi;

export function money(s: string): string[] {
  return (s.match(new RegExp(MONEY_RE.source, "gi")) ?? []).map((x) => x.trim());
}

/** Numeric value of a money string, used for ratios only. */
export function moneyValue(m: string): number {
  const lower = m.toLowerCase();
  const num = parseFloat((lower.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? "0").replace(/,/g, ""));
  if (/lakh|lac|lpa/.test(lower)) return num * 100000;
  if (/crore|\bcr\b/.test(lower)) return num * 10000000;
  if (/million|\bm\b/.test(lower)) return num * 1000000;
  if (/\bk\b/.test(lower)) return num * 1000;
  return num;
}

const DATE_RE =
  /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*,?\s+\d{4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/i;

const firstDate = (s: string) => s.match(DATE_RE)?.[0];

const has = (s: string, re: RegExp) => new RegExp(re.source, re.flags.replace("g", "")).test(s);

/* ------------------------------------------------------------------ rules */

interface Ctx {
  text: string;
  sentences: string[];
}

const find = (c: Ctx, ...res: RegExp[]) => c.sentences.filter((s) => res.some((re) => has(s, re)));
const findAll = (c: Ctx, ...res: RegExp[]) => c.sentences.filter((s) => res.every((re) => has(s, re)));
const uniq = <T,>(a: T[]) => [...new Set(a)];
const ex = (list: string[], max = 3) => uniq(list).slice(0, max).map((s) => shorten(s));

type Rule = (c: Ctx) => Finding | Finding[] | null;

const bond: Rule = (c) => {
  const hits = find(
    c,
    /\b(service\s+(bond|agreement)|training\s+bond|employment\s+bond|bond\s+(period|amount)|surety\s+bond|minimum\s+(service|period\s+of\s+service|tenure|commitment)|lock[- ]in(\s+period)?|liquidated\s+damages|serve\s+(the\s+company\s+)?(for\s+)?(a\s+)?minimum)\b/i,
    /\btraining\s+(cost|costs|expenses|fees?)\b.*\b(recover\w*|reimburs\w*|repa\w*|refund\w*)\b/i,
  );
  if (!hits.length) return null;
  const d = hits.flatMap(durations).filter((x) => x.days >= 90).sort((a, b) => b.days - a.days)[0];
  const amounts = uniq(hits.flatMap(money));
  return {
    id: "bond",
    title: "Service bond or minimum stay",
    severity: "review",
    value: [d?.text, amounts.length ? `penalty ${amounts.join(", ")}` : ""].filter(Boolean).join(" · ") || undefined,
    excerpts: ex(hits),
    explain:
      "A bond asks you to stay for a minimum period or pay an amount if you leave early. Whether it can be enforced, and for how much, depends on the country and on whether the amount reflects real training costs. Bonds are common in some countries and rare in others, so compare with similar offers.",
    ask: [
      "Exactly how much would I owe if I left after 6, 12 or 18 months? Does the amount reduce over time?",
      "Which training costs does the bond amount cover, and can I see the breakdown?",
      "Does the bond still apply if the company ends my employment?",
    ],
  };
};

const fees: Rule = (c) => {
  const hits = find(
    c,
    /\b(security|refundable|caution)\s+(deposit|money|amount)\b/i,
    /\b(training|registration|processing|joining|uniform|kit|equipment|laptop|onboarding|verification|background\s+check)\s+(fee|fees|charges?|deposit)\b/i,
    /\b(you|employee|candidate|trainee)\s+(shall|will|must|is\s+required\s+to|are\s+required\s+to)\s+(pay|deposit|bear\s+the\s+cost)\b/i,
    /\bdeduct\w*\s+from\s+(your\s+)?(first|salary|stipend|wages|pay)\b/i,
  ).filter((s) => !has(s, /\b(liquidated\s+damages|bond|service\s+agreement|minimum\s+period)\b/i));
  if (!hits.length) return null;
  const amounts = uniq(hits.flatMap(money));
  return {
    id: "fees",
    title: "Fees, deposits or deductions",
    severity: "review",
    value: amounts.length ? amounts.join(", ") : undefined,
    excerpts: ex(hits),
    explain:
      "Being asked to pay a fee or deposit to start a job is unusual in most countries and is a common sign of a scam or an unfair contract. Any deductions from your pay should be listed clearly and be lawful where you work.",
    ask: ["What exactly is this amount for, and when and how is it refunded?", "Does every new joiner in this role pay or have this deducted?"],
  };
};

const certificates: Rule = (c) => {
  const hits = findAll(
    c,
    /\boriginal\s+(certificates?|documents?|degree|mark\s*sheets?|marksheets?|transcripts?|diplomas?|testimonials?|educational)\b/i,
    /\b(retain\w*|deposit\w*|submit\w*|hold|held|keep|kept|surrender\w*|custody|safe\s*keeping)\b/i,
  );
  if (!hits.length) return null;
  const kept = hits.some((s) => has(s, /\b(retain\w*|hold|held|keep|kept|custody|surrender\w*|safe\s*keeping|until|duration|period)\b/i));
  return {
    id: "certificates",
    title: kept ? "Original certificates kept by the employer" : "Original certificates requested",
    severity: kept ? "review" : "ask",
    excerpts: ex(hits),
    explain:
      "Showing original documents for verification and getting them back the same day is normal. Some employers keep originals until a bond or notice period ends, which can make it hard to apply elsewhere or study further, and in several places this is discouraged or not allowed.",
    ask: [
      "Can you verify my originals and return them the same day, keeping copies instead?",
      "If originals are kept, when exactly are they returned, including if I leave early?",
    ],
  };
};

const notice: Rule = (c) => {
  const hits = find(c, /\bnotice(\s+period)?\b/i).filter((s) => durations(s).length && !has(s, /\bprobation/i) || has(s, /\bnotice\s+period\b/i));
  if (!hits.length) return null;
  const ds = uniq(hits.flatMap(durations).map((d) => d.days)).sort((a, b) => b - a);
  const max = ds[0] ?? 0;
  const values = uniq(hits.flatMap(durations).map((d) => d.text));
  const buyout = hits.some((s) => has(s, /\b(in\s+lieu\s+of\s+(the\s+)?notice|buy[- ]?out|shortfall)\b/i)) || has(c.text, /\bin\s+lieu\s+of\s+(the\s+)?notice\b/i);
  return {
    id: "notice",
    title: "Notice period",
    severity: max >= 90 ? "review" : max >= 60 ? "ask" : "info",
    value: values.length ? values.join(" · ") : undefined,
    excerpts: ex(hits),
    explain: `Notice is how long you, or the employer, must wait between giving notice and the last day of work. ${
      max >= 60
        ? "Long notice periods (60 to 90 days or more) can make it harder to accept a future offer, because new employers often want you sooner. "
        : ""
    }${values.length > 1 ? "More than one period appears: check which applies during probation, after confirmation, and to each side. " : ""}${
      buyout ? "The letter mentions pay in lieu of notice or a buyout, so ask how it is calculated." : "Check whether notice can be shortened by agreement or bought out."
    }`,
    ask: [
      "Is the notice period the same for me and for the company?",
      "Can the notice period be shortened by agreement or bought out, and how is that calculated?",
    ],
  };
};

const probation: Rule = (c) => {
  const hits = find(c, /\bprobation(ary)?\b/i);
  if (!hits.length) return null;
  const d = hits.flatMap(durations).filter((x) => x.unit === "month" || x.unit === "year").sort((a, b) => b.days - a.days)[0];
  const extendable = hits.some((s) => has(s, /\b(extend\w*|extension|prolong\w*)\b/i));
  const long = (d?.days ?? 0) > 180;
  return {
    id: "probation",
    title: "Probation",
    severity: long || extendable ? "ask" : "info",
    value: [d?.text, extendable ? "can be extended" : ""].filter(Boolean).join(" · ") || undefined,
    excerpts: ex(hits),
    explain: `Probation is a trial period, often with shorter notice and fewer protections. Three to six months is common in many places.${
      long ? " This one is longer than usual." : ""
    }${extendable ? " It can be extended, so ask how that is decided and for how long." : ""}`,
    ask: ["How is performance reviewed at the end of probation, and by whom?", ...(extendable ? ["How many times, and for how long, can probation be extended?"] : [])],
  };
};

const nonCompete: Rule = (c) => {
  const hits = find(
    c,
    /\bnon[- ]?compet\w*\b/i,
    /\brestrictive\s+covenants?\b/i,
    /\bnot\s+(to\s+)?(join|work\s+for|be\s+employed\s+by|engage\s+in|accept\s+employment\s+with|take\s+up\s+employment\s+with)\b.*\b(competitor|competing|competition|similar\s+business|rival|client|customer)s?\b/i,
  );
  if (!hits.length) return null;
  const d = hits.flatMap(durations).filter((x) => x.unit !== "day").sort((a, b) => b.days - a.days)[0];
  return {
    id: "non-compete",
    title: "Non-compete",
    severity: "review",
    value: d ? `${d.text} after leaving` : undefined,
    excerpts: ex(hits),
    explain:
      "A non-compete tries to stop you working for competitors, or in the same field, for a time after you leave. Whether it can be enforced differs a lot: some places restrict or ban them, others enforce reasonable ones. A broad or long restriction can limit your next job, so understand it before you sign.",
    ask: [
      "Which companies or roles count as competitors, and in which locations?",
      "Does the non-compete apply if the company ends my employment, and is anything paid during it?",
    ],
  };
};

const nonSolicit: Rule = (c) => {
  const hits = find(c, /\bnon[- ]?solicit\w*\b/i, /\b(not\s+to\s+|shall\s+not\s+|will\s+not\s+)?solicit\w*\s+(any\s+)?(of\s+the\s+company'?s\s+|company\s+|our\s+|its\s+|the\s+company'?s\s+)?(employees?|staff|clients?|customers?)\b/i, /\b(poach\w*|entic\w*)\s+(away\s+)?(any\s+)?(employees?|staff|clients?|customers?)\b/i);
  if (!hits.length) return null;
  const d = hits.flatMap(durations).filter((x) => x.unit !== "day").sort((a, b) => b.days - a.days)[0];
  return {
    id: "non-solicit",
    title: "Non-solicitation",
    severity: "info",
    value: d ? `${d.text} after leaving` : undefined,
    excerpts: ex(hits),
    explain:
      "A non-solicitation clause stops you approaching the company's clients or staff for a time after you leave. These are common and usually narrower than non-competes. Check how long it lasts and who it covers.",
    ask: ["Does the non-solicitation clause cover only clients and colleagues I worked with directly?"],
  };
};

const ip: Rule = (c) => {
  const hits = find(c, /\b(intellectual\s+property|inventions?|work\s+product|copyrights?|patents?|moral\s+rights|invention\s+assignment)\b/i);
  if (!hits.length) return null;
  const broad = hits.some((s) =>
    has(s, /\b(whether\s+or\s+not\s+(during|in)\s+(working|office|business|normal)\s+hours|outside\s+(of\s+)?(normal\s+)?(working|office|business)\s+hours|(on|in)\s+your\s+own\s+time|own\s+(equipment|resources|time)|prior\s+inventions|before\s+(the\s+start\s+of\s+)?your\s+employment|whether\s+or\s+not\s+related)\b/i),
  );
  return {
    id: "ip",
    title: broad ? "Broad intellectual property assignment" : "Intellectual property",
    severity: broad ? "review" : "info",
    excerpts: ex(hits),
    explain: broad
      ? "It is normal for work you create for the employer, on their time or with their resources, to belong to them. This clause appears to go further and could include things you make in your own time or on your own equipment, such as side projects, apps or writing."
      : "It is normal for work you create for the employer, on their time or with their resources, to belong to them. Check that it does not also cover unrelated personal projects.",
    ask: [
      "Does this cover projects I make in my own time, on my own equipment, unrelated to the company's business?",
      "Can I list existing personal projects so they are excluded?",
    ],
  };
};

const clawback: Rule = (c) => {
  const bonusRe = /\b(joining|sign[- ]?on|signing|relocation|retention|referral|welcome)\s+(bonus|allowance|amount|payment|benefit|expenses?|assistance)\b/i;
  const repayRe = /\b(repa\w*|refund\w*|recover\w*|claw[- ]?back|return(ed)?\s+(in\s+full|the)|reimburse\s+the\s+company|pay\s+back)\b/i;
  const hits: string[] = [];
  c.sentences.forEach((s, i) => {
    if (has(s, repayRe) && (has(s, bonusRe) || (i > 0 && has(c.sentences[i - 1], bonusRe)))) {
      if (!has(s, bonusRe) && i > 0) hits.push(c.sentences[i - 1]);
      hits.push(s);
    }
  });
  if (!hits.length) return null;
  const d = hits.flatMap(durations).filter((x) => x.unit !== "day").sort((a, b) => b.days - a.days)[0];
  let amounts = uniq(hits.flatMap(money));
  if (!amounts.length) {
    // the amount is often stated elsewhere, e.g. in the pay section
    const kinds = uniq(hits.map((s) => s.match(bonusRe)?.[0].toLowerCase()).filter((k): k is string => !!k));
    amounts = uniq(c.sentences.filter((s) => kinds.some((k) => s.toLowerCase().includes(k))).flatMap(money));
  }
  return {
    id: "clawback",
    title: "Bonus or relocation money you may have to repay",
    severity: "ask",
    value: [amounts.join(", "), d ? `if you leave within ${d.text}` : ""].filter(Boolean).join(" · ") || undefined,
    excerpts: ex(hits),
    explain:
      "Joining or relocation money often has to be paid back, in full or in part, if you leave within a set time. Check the period, whether the amount reduces each month, and whether it applies if the company lets you go.",
    ask: [
      "If I leave within the repayment period, do I repay all of it or an amount that reduces each month?",
      "Does repayment apply if the company ends my employment, and is it the amount before or after tax?",
    ],
  };
};

const termination: Rule = (c) => {
  const out: Finding[] = [];
  const atWill = find(c, /\bat[- ]will\b/i);
  if (atWill.length) {
    out.push({
      id: "at-will",
      title: "At-will employment",
      severity: "info",
      excerpts: ex(atWill, 2),
      explain:
        "In the United States, at-will employment means either side can end the job at any time, for any lawful reason, usually without notice. It is standard there and does not mean something is wrong with this offer.",
      ask: ["Is there a severance policy if my role is eliminated?"],
    });
  }
  const hits = find(
    c,
    /\bterminat\w*\b.*\b(without\s+(any\s+)?(prior\s+)?(notice|cause|reason|assigning\s+any\s+reason)|with\s+immediate\s+effect|forthwith|at\s+(its|the\s+company'?s|management'?s)\s+(sole\s+)?discretion)\b/i,
  ).filter((s) => !has(s, /\bat[- ]will\b/i));
  if (hits.length) {
    out.push({
      id: "termination",
      title: "Termination without notice or reason",
      severity: "ask",
      excerpts: ex(hits, 2),
      explain:
        "The employer can end your job immediately or without giving a reason. In many places this is limited to serious misconduct. Check whether the clause is broader than that, and whether you would receive pay in lieu of notice.",
      ask: ["In what situations can the company end my employment without notice, and is notice pay given?"],
    });
  }
  return out;
};

const variable: Rule = (c) => {
  const hits = find(c, /\b(variable(\s+pay|\s+component|\s+compensation)?|performance[- ](linked|based)?\s*(bonus|pay|incentive)|target\s+bonus|annual\s+bonus|incentive)\b/i);
  if (!hits.length) return null;
  let share: number | null = null;
  const pct = hits.map((s) => s.match(/(\d{1,2}(?:\.\d+)?)\s*%/)).find(Boolean);
  if (pct) share = Number(pct[1]);
  if (share === null) {
    const fixedM = c.sentences.flatMap((s) => (has(s, /\bfixed\b/i) ? money(s.slice(s.search(/\bfixed\b/i))) : [])).map(moneyValue)[0];
    const varM = c.sentences.flatMap((s) => (has(s, /\bvariable\b/i) ? money(s.slice(s.search(/\bvariable\b/i))) : [])).map(moneyValue)[0];
    if (fixedM && varM) share = Math.round((varM / (fixedM + varM)) * 100);
  }
  const discretionary = hits.some((s) => has(s, /\b(sole\s+discretion|discretion\s+of|discretionary|not\s+guaranteed|subject\s+to\s+(company|business|individual|organi[sz]ational)\s+performance)\b/i));
  return {
    id: "variable",
    title: "Variable or performance pay",
    severity: (share ?? 0) >= 20 || discretionary ? "ask" : "info",
    value: [share !== null ? `about ${share}% of pay is variable` : "", discretionary ? "discretionary" : ""].filter(Boolean).join(" · ") || undefined,
    excerpts: ex(hits, 2),
    explain: `Variable pay depends on your performance, the company's results or both, so you may receive less than the headline figure.${
      (share ?? 0) >= 20 ? " Here it is a large share of the total." : ""
    }${discretionary ? " The wording makes it discretionary or not guaranteed." : ""} Ask what people at your level actually received last year.`,
    ask: [
      "What percentage of the variable pay did people in this role receive last year?",
      "When is variable pay measured and paid, and is it reduced for a partial first year?",
    ],
  };
};

const ctc: Rule = (c) => {
  const isCtc = has(c.text, /\b(ctc|cost\s+to\s+(the\s+)?company)\b/i);
  const parts: [string, RegExp][] = [
    ["employer PF contribution", /\b(employer'?s?\s+(contribution\s+(to|towards)\s+)?(pf|epf|provident\s+fund)|provident\s+fund|\bpf\b|\bepf\b)/i],
    ["gratuity", /\bgratuity\b/i],
    ["insurance premiums", /\b(medical|health|group|term|life|accident)\s+(insurance|cover|mediclaim)\b|\bmediclaim\b/i],
    ["one-time bonuses", /\b(joining|sign[- ]?on|retention|relocation)\s+bonus\b/i],
    ["stock or ESOPs", /\b(esops?|stock\s+options|rsus?|restricted\s+stock|equity)\b/i],
    ["meal cards or vouchers", /\b(meal|food)\s+(card|coupons?|vouchers?|allowance)\b/i],
    ["variable pay", /\bvariable\b/i],
    ["NPS", /\bnps\b/i],
  ];
  const found = parts.filter(([, re]) => has(c.text, re)).map(([name]) => name);
  if (!isCtc) return null;
  const hits = find(c, /\b(ctc|cost\s+to\s+(the\s+)?company)\b/i);
  return {
    id: "ctc",
    title: "CTC is not the same as in-hand pay",
    severity: found.length ? "ask" : "info",
    value: found.length ? `includes ${found.join(", ")}` : undefined,
    excerpts: ex(hits, 2),
    explain:
      "CTC (cost to company) is everything the employer spends on you, not what reaches your bank account. Employer provident fund contributions, gratuity, insurance premiums, one-time bonuses, variable pay and stock count towards CTC but are not monthly cash. Your monthly in-hand pay is usually noticeably lower than CTC divided by 12, after these items, your own contributions and tax.",
    ask: ["What will my monthly in-hand pay be after provident fund contributions and tax?", "Which parts of the CTC are one-time, conditional or not paid in cash?"],
  };
};

const equity: Rule = (c) => {
  const hits = find(c, /\b(vest\w*|cliff|esops?|stock\s+options|rsus?|restricted\s+stock\s+units?)\b/i);
  if (!hits.length) return null;
  const cliff = hits.some((s) => has(s, /\bcliff\b/i));
  const d = hits.flatMap(durations).sort((a, b) => b.days - a.days)[0];
  return {
    id: "equity",
    title: "Stock or equity",
    severity: "info",
    value: [d ? `vests over ${d.text}` : "", cliff ? "with a cliff" : ""].filter(Boolean).join(" · ") || undefined,
    excerpts: ex(hits, 2),
    explain:
      "Equity usually vests over time, often several years, sometimes with a one-year \"cliff\" before anything vests. If you leave before it vests you usually get nothing, and its future value is uncertain. Treat it as a possible extra, not as salary.",
    ask: ["What is the vesting schedule, and what happens to vested and unvested equity if I leave?"],
  };
};

const hours: Rule = (c) => {
  const hits = find(
    c,
    /\b(working\s+hours|office\s+hours|hours\s+of\s+work|\d{2}\s*hours?\s*(per|a|each)\s*week|shifts?|rotational|night\s+shift|weekends?|overtime|extended\s+hours|beyond\s+(normal|regular|standard)\s+(working\s+)?hours|public\s+holidays)\b/i,
  );
  if (!hits.length) return null;
  const weekly = hits.map((s) => s.match(/\b(\d{2})\s*hours?\s*(per|a|each)\s*week\b/i)).find(Boolean);
  const perWeek = weekly ? Number(weekly[1]) : null;
  const unpaid = hits.some((s) =>
    has(s, /\b(no|without)\s+(additional|extra|separate)\s+(compensation|pay|payment|remuneration|overtime)|not\s+(be\s+)?(entitled|eligible)\s+(to|for)\s+(any\s+)?overtime|inclusive\s+of\s+(all\s+)?overtime|not\s+be\s+paid\s+(for\s+)?overtime/i),
  );
  const exempt = hits.some((s) => has(s, /\bexempt\b/i));
  const extra = hits.some((s) => has(s, /\b(weekends?|shifts?|rotational|night|extended|beyond|as\s+(and\s+when\s+)?required|business\s+requirements?)\b/i));
  return {
    id: "hours",
    title: "Working hours and overtime",
    severity: unpaid || (perWeek ?? 0) > 48 || (extra && !exempt) ? "ask" : "info",
    value: [perWeek ? `${perWeek} hours a week` : "", unpaid && !exempt ? "extra hours unpaid" : "", exempt ? "exempt from overtime pay" : ""].filter(Boolean).join(" · ") || undefined,
    excerpts: ex(hits, 2),
    explain: `Check your normal hours, whether you may need to work weekends, nights or shifts, and whether extra hours are paid or given back as time off.${
      unpaid ? " This letter says extra hours are not paid separately." : ""
    }${exempt ? " In the United States, \"exempt\" roles are not paid overtime by law." : ""} Rules on maximum hours and overtime differ by country and role.`,
    ask: ["What are typical working hours for this team in practice, including busy periods?", "How is weekend or late work compensated: pay, time off, or neither?"],
  };
};

const transfer: Rule = (c) => {
  const hits = find(
    c,
    /\b(transfer\w*|relocat\w*|posted|deputed|deploy\w*|second\w*)\b.*\b(any\s+(of\s+(its|our|the\s+company'?s)\s+)?(locations?|offices?|branch\w*|city|cities|sites?|units?|subsidiar\w*|group\s+compan\w*|client\s+(sites?|locations?)|associate\s+compan\w*)|anywhere|other\s+(locations?|cities|city|countr\w*)|in\s+india\s+or\s+abroad)\b/i,
  );
  if (!hits.length) return null;
  return {
    id: "transfer",
    title: "Transfer to other locations",
    severity: "ask",
    excerpts: ex(hits, 2),
    explain:
      "The company can move you to another office, city, client site or group company. This is common in some industries, but it matters if you cannot relocate. Ask how often it happens, and whether moves are agreed with you first.",
    ask: ["How often are people in this role transferred, and is my agreement needed?", "Is relocation support provided if I am moved?"],
  };
};

const background: Rule = (c) => {
  const hits = find(
    c,
    /\b(background\s+(verification|check|screening)|\bbgv\b|reference\s+checks?|verification\s+of\s+(your\s+)?(documents|credentials|employment|education|references)|drug\s+(test|screening)|medical\s+(examination|fitness|test|check)|police\s+verification|eligibility\s+to\s+work|right\s+to\s+work)\b/i,
  );
  if (!hits.length) return null;
  const conditional = hits.some((s) => has(s, /\b(subject\s+to|conditional\s+(up)?on|contingent\s+(up)?on|condition\s+of)\b/i));
  return {
    id: "background",
    title: "Background checks",
    severity: "info",
    value: conditional ? "the offer depends on them" : undefined,
    excerpts: ex(hits, 2),
    explain:
      "Checks of identity, education, past jobs and sometimes criminal records or right to work are normal. Make sure the details on your resume (CV) and forms match your documents exactly. Ask what happens if a previous employer or university is slow to respond.",
    ask: ["What does the background check cover, and can I start before every check is complete?"],
  };
};

const dates: Rule = (c) => {
  const out: Finding[] = [];
  const join = find(c, /\b(date\s+of\s+joining|joining\s+date|start\s+date|starting\s+date|commencement\s+date|report\s+(for\s+duty\s+)?on|join\s+(us\s+)?on|commence\s+(your\s+)?employment|anticipated\s+start)\b/i);
  if (join.length) {
    const d = join.map(firstDate).find(Boolean);
    out.push({
      id: "joining",
      title: "Joining date",
      severity: "info",
      value: d,
      excerpts: ex(join, 1),
      explain: "Check the start date works with your exams, graduation, notice period, visa or move. Most employers can adjust it by a few weeks if you ask early.",
      ask: ["Is the joining date flexible if my exams or current notice period run longer?"],
    });
  }
  const expiry = find(
    c,
    /\b(offer\s+(is\s+)?(valid|open)|(valid|open)\s+(until|till|up\s*to)|lapse|expire\w*|stand\s+withdrawn|be\s+withdrawn|deemed\s+(cancelled|withdrawn|null)|accept\w*\s+(this\s+offer\s+)?(by|before|within|no\s+later\s+than)|(sign|return)\w*\s+(and\s+return\s+)?(a\s+copy\s+)?((of\s+)?this\s+(letter|offer)\s+)?(by|before|within|no\s+later\s+than))\b/i,
  );
  if (expiry.length) {
    const d = expiry.map(firstDate).find(Boolean);
    const dur = expiry.flatMap(durations).sort((a, b) => a.days - b.days)[0];
    const hoursM = expiry.map((s) => s.match(/\b(\d{1,2})\s*(hours|hrs)\b/i)).find(Boolean);
    const short = !!hoursM || (dur ? dur.days <= 3 : false);
    out.push({
      id: "expiry",
      title: short ? "Very short deadline to accept" : "Deadline to accept",
      severity: short ? "ask" : "info",
      value: d ?? (hoursM ? `${hoursM[1]} hours` : dur?.text),
      excerpts: ex(expiry, 1),
      explain: `Know the date you must accept by.${
        short ? " A deadline of a few days or less can be a pressure tactic." : ""
      } It is reasonable to ask for a few more days to read the contract, ask questions or wait for another result.`,
      ask: ["Could I have a few more days to review the contract before I accept?"],
    });
  }
  return out;
};

const outsideWork: Rule = (c) => {
  const hits = find(c, /\b(moonlight\w*|outside\s+(employment|work|business|activities)|any\s+other\s+(employment|business|occupation|work)|part[- ]time\s+work\s+elsewhere|side\s+(business|projects?)|freelanc\w*)\b/i);
  if (!hits.length) return null;
  return {
    id: "outside-work",
    title: "Rules on other work",
    severity: "info",
    excerpts: ex(hits, 2),
    explain: "Many contracts ban or limit other paid work, freelancing or a side business while you are employed. If you tutor, freelance or run a small project, ask whether it is allowed and how to get approval.",
    ask: ["Can I continue existing freelance or side work if it does not compete with the company?"],
  };
};

const RULES: Rule[] = [bond, fees, certificates, notice, probation, nonCompete, nonSolicit, ip, clawback, termination, variable, ctc, equity, hours, transfer, background, dates, outsideWork];

/* ------------------------------------------------------------------ check */

const ORDER: Record<Severity, number> = { review: 0, ask: 1, info: 2 };

export function checkOffer(text: string): OfferResult {
  const c: Ctx = { text, sentences: splitSentences(text) };
  const findings = RULES.flatMap((r) => {
    const f = r(c);
    return f ? (Array.isArray(f) ? f : [f]) : [];
  }).sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);

  const byId = (id: string) => findings.find((f) => f.id === id);
  const terms: KeyTerm[] = [];
  const add = (label: string, id: string) => {
    const v = byId(id)?.value;
    if (v) terms.push({ label, value: v });
  };
  const total = c.sentences.find((s) => has(s, /\b(ctc|cost\s+to\s+(the\s+)?company|annual\s+(compensation|salary|gross)|base\s+salary|gross\s+salary|stipend)\b/i) && money(s).length);
  if (total) terms.push({ label: "Pay", value: money(total)[0] });
  add("Variable pay", "variable");
  add("Joining date", "joining");
  add("Accept by", "expiry");
  add("Probation", "probation");
  add("Notice period", "notice");
  add("Bond", "bond");
  add("Non-compete", "non-compete");
  add("Repayable bonus", "clawback");
  add("Hours", "hours");

  const missing: Missing[] = [];
  const words = (text.trim().match(/\S+/g) ?? []).length;
  if (words >= 40) {
    if (!c.sentences.some((s) => money(s).length)) missing.push({ title: "No pay amount found", ask: "What is the exact pay, and how often is it paid?" });
    if (!byId("notice") && !byId("at-will")) missing.push({ title: "No notice period found", ask: "What notice period applies to me and to the company?" });
    if (!byId("joining")) missing.push({ title: "No start date found", ask: "What is my start date?" });
    if (!has(text, /\b(leave|holidays?|vacation|paid\s+time\s+off|pto|annual\s+leave|days\s+off)\b/i)) missing.push({ title: "No paid leave mentioned", ask: "How many days of paid leave and public holidays do I get?" });
    if (!byId("hours") && !has(text, /\b(full[- ]time|part[- ]time)\b/i)) missing.push({ title: "No working hours found", ask: "What are the normal working hours?" });
    if (!has(text, /\b(location|based\s+(at|in|out\s+of)|place\s+of\s+(work|posting)|office|remote|hybrid)\b/i)) missing.push({ title: "No work location found", ask: "Where will I be based, and is any remote work possible?" });
    if (!has(text, /\b(designation|position|job\s+title|title|role)\b/i)) missing.push({ title: "No job title found", ask: "What is my exact job title, and who do I report to?" });
  }

  const questions = uniq([...findings.filter((f) => f.severity !== "info").flatMap((f) => f.ask), ...missing.map((m) => m.ask), ...findings.filter((f) => f.severity === "info").flatMap((f) => f.ask)]);

  return { findings, terms, missing, questions, words };
}

/* ------------------------------------------------------------------ examples */

export const EXAMPLES: { id: string; name: string; text: string }[] = [
  {
    id: "trainee",
    name: "Graduate trainee (CTC and bond)",
    text: `OFFER OF EMPLOYMENT

Dear Ananya Rao,

We are pleased to offer you the position of Graduate Engineer Trainee at Northwind Technologies Pvt. Ltd., based at our Bengaluru office. Your date of joining will be 15 July 2026.

1. Compensation: Your annual Cost to Company (CTC) will be ₹6,00,000. This includes a fixed salary of ₹4,80,000, a variable performance bonus of ₹1,20,000 paid at the sole discretion of the management, the employer's contribution to Provident Fund, gratuity and the group medical insurance premium. A joining bonus of ₹50,000 will be paid with your first salary.

2. Probation: You will be on probation for a period of six (6) months, which may be extended at the discretion of the company. During probation either party may end employment with 15 days' notice.

3. Service agreement: As the company invests in your training, you will sign a service agreement to serve the company for a minimum period of 24 months. If you leave before completing this period, you will pay liquidated damages of ₹2,00,000.

4. Documents: You must submit your original degree certificate and mark sheets on the day of joining, which will be retained by the company for the duration of the service agreement. A refundable security deposit of ₹25,000 will be deducted from your first two months' salary.

5. Notice period: After confirmation, the notice period is 90 days. The joining bonus must be repaid in full if you resign within 12 months of joining.

6. Working hours: Normal working hours are 9:30 am to 6:30 pm, Monday to Friday. You may be required to work on weekends and in shifts as per business requirements, without additional compensation.

7. Transfer: Your services may be transferred to any of the company's offices, client sites or group companies in India or abroad.

8. Intellectual property: All inventions, software and work product created by you during the term of employment, whether or not during working hours, shall be the sole property of the company.

9. Non-compete: For 12 months after leaving the company, you shall not join any competitor or client of the company.

10. You will be entitled to 18 days of paid leave per year. This offer is subject to satisfactory background verification. Please sign and return a copy of this letter within 2 days, failing which this offer will stand withdrawn.

Yours sincerely,
HR Department, Northwind Technologies`,
  },
  {
    id: "us",
    name: "Entry-level analyst (at-will, stock)",
    text: `Dear Jordan Lee,

On behalf of Harbor Analytics Inc., I am pleased to offer you the position of Associate Data Analyst, reporting to the Analytics Manager. Your anticipated start date is August 3, 2026, at our Chicago office, with two remote days per week.

Your starting base salary will be $72,000 per year, paid every two weeks. You will be eligible for an annual performance bonus with a target of 10% of your base salary, based on individual and company performance. You will also receive a sign-on bonus of $5,000, which you agree to repay in full if you voluntarily leave within 12 months of your start date. We will reimburse relocation expenses up to $3,000; this amount is repayable on the same terms.

You will be granted 2,000 restricted stock units (RSUs), vesting over four years with a one-year cliff.

Your employment with Harbor Analytics is at-will, meaning either you or the company may end the employment relationship at any time, with or without cause or notice.

As a condition of employment, you will sign the company's Confidential Information and Invention Assignment Agreement, under which all inventions you conceive during your employment, including those developed on your own time, are assigned to the company. You will also agree not to solicit company employees or customers for 12 months after your employment ends, and not to work for a competing business in the United States for 12 months after your employment ends.

This offer is contingent upon the successful completion of a background check and verification of your eligibility to work in the United States.

You will receive 15 days of paid time off per year, plus company holidays. This position is classified as exempt and is not eligible for overtime pay.

Please sign and return this letter by July 10, 2026.`,
  },
];
