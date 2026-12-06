/**
 * Cover letter builder: a short letter (aim: under 250 words) from a fixed, proven structure.
 *   1. the role and who you are   2. one specific reason for this company
 *   3. two pieces of evidence, each with a result   4. availability and a polite close
 * Deterministic templates, three tones, four regional conventions.
 */
import { fragment, lowerFirst, tidy } from "@/lib/text/count";

export type Tone = "plain" | "warm" | "formal";
export type Region = "us" | "uk" | "in" | "eu";

export const TONES: { id: Tone; name: string; line: string }[] = [
  { id: "plain", name: "Plain", line: "Direct and clear. Fits most applications." },
  { id: "warm", name: "Warm", line: "Friendly, with contractions. Startups, charities, creative teams." },
  { id: "formal", name: "Formal", line: "No contractions. Banks, law, government, public sector." },
];

export const REGIONS: { id: Region; name: string; notes: string[] }[] = [
  {
    id: "us",
    name: "US and Canada",
    notes: [
      "Use “Dear Hiring Manager,” when you have no name; avoid “To whom it may concern”.",
      "“Sincerely,” is the safe sign-off; “Best regards,” is fine for a warmer letter.",
      "Dates read month first: December 5, 2026.",
    ],
  },
  {
    id: "uk",
    name: "UK, Ireland and Australia",
    notes: [
      "With a name (“Dear Ms Patel,”), sign off “Yours sincerely,”. Without one (“Dear Hiring Manager,”), the traditional sign-off is “Yours faithfully,”. In Australia “Yours sincerely,” is common either way.",
      "Titles usually have no full stop: Ms, Mr, Dr.",
      "Use British spelling in the rest of your documents too: organise, programme, colour.",
      "Dates read day first: 5 December 2026.",
    ],
  },
  {
    id: "in",
    name: "India",
    notes: [
      "“Dear Hiring Manager,” or “Dear Mr Sharma,” reads more current than “Respected Sir/Madam”.",
      "Skip set phrases such as “kindly do the needful” and “esteemed organisation”; say what you mean plainly.",
      "Mention your notice period or graduation date if the role asks for it.",
    ],
  },
  {
    id: "eu",
    name: "Europe",
    notes: [
      "Write in the language of the job post. For an English post, English is right.",
      "Some countries expect more detail (Germany’s Anschreiben, for example); a short, specific letter is still welcome for English-language roles.",
      "“Kind regards,” is a safe, neutral sign-off. Use the person’s surname with Ms or Mr unless they write first names.",
      "Dates read day first: 5 December 2026.",
    ],
  },
];

export interface LetterInput {
  yourName: string;
  contact: string;
  managerName: string;
  role: string;
  company: string;
  source: string;
  you: string;
  reason: string;
  exp1: string;
  result1: string;
  exp2: string;
  result2: string;
  skills: string;
  availability: string;
}

export const EMPTY_INPUT: LetterInput = {
  yourName: "",
  contact: "",
  managerName: "",
  role: "",
  company: "",
  source: "",
  you: "",
  reason: "",
  exp1: "",
  result1: "",
  exp2: "",
  result2: "",
  skills: "",
  availability: "",
};

export const EXAMPLE_INPUT: LetterInput = {
  yourName: "Aisha Rahman",
  contact: "aisha.rahman@email.com · +44 7700 900123",
  managerName: "",
  role: "Junior Data Analyst",
  company: "Kestrel Labs",
  source: "your careers page",
  you: "a final-year economics student at the University of Leeds",
  reason: "your public dashboards on bus reliability, which I used for my dissertation and found unusually clear",
  exp1: "built a Power BI dashboard of membership and event data for our 400-member investment society",
  result1: "the committee now plans events from live numbers instead of a monthly spreadsheet",
  exp2: "cleaned and analysed 18 months of sales data in SQL and Python during a summer internship at a family retailer",
  result2: "we found two slow-selling product lines, and the owner cut their stock by 30%",
  skills: "SQL, dashboards and clear reporting",
  availability: "I can start full-time in July 2027",
};

const sentence = (t: string) => {
  const f = fragment(t);
  return f ? f.charAt(0).toUpperCase() + f.slice(1) + "." : "";
};

/** "built a dashboard" from "I built a dashboard." or "Built a dashboard" */
const asVerbPhrase = (t: string) => lowerFirst(fragment(t).replace(/^i\s+/i, ""));

const ph = (v: string, label: string) => (v.trim() ? v.trim() : `[${label}]`);

function salutation(i: LetterInput): string {
  const name = i.managerName.trim();
  return name ? `Dear ${name},` : "Dear Hiring Manager,";
}

export function signOff(region: Region, tone: Tone, hasName: boolean): string {
  switch (region) {
    case "us":
      return tone === "warm" ? "Best regards," : "Sincerely,";
    case "uk":
      if (tone === "warm") return "Kind regards,";
      return hasName ? "Yours sincerely," : "Yours faithfully,";
    case "in":
      return tone === "warm" ? "Warm regards," : tone === "formal" ? "Yours sincerely," : "Regards,";
    case "eu":
      return tone === "formal" ? "Yours sincerely," : "Kind regards,";
  }
}

export function letterDate(iso: string, region: Region): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(region === "us" ? "en-US" : "en-GB", { dateStyle: "long", timeZone: "UTC" }).format(dt);
}

export interface LetterOptions {
  tone: Tone;
  region: Region;
  /** YYYY-MM-DD to print a date line, or "" for none */
  date: string;
}

export function buildLetter(i: LetterInput, o: LetterOptions): string {
  const { tone } = o;
  const role = ph(i.role, "role");
  const company = ph(i.company, "company");
  const you = i.you.trim() ? fragment(i.you) : "[who you are, e.g. a final-year economics student at …]";
  const source = i.source.trim() ? fragment(i.source) : "";
  const reason = i.reason.trim() ? lowerFirst(fragment(i.reason)) : "[one specific reason]";
  const exp1 = i.exp1.trim() ? asVerbPhrase(i.exp1) : "[what you did, first example]";
  const res1 = i.result1.trim() ? lowerFirst(fragment(i.result1)) : "[the result]";
  const exp2 = i.exp2.trim() ? asVerbPhrase(i.exp2) : "";
  const res2 = i.result2.trim() ? lowerFirst(fragment(i.result2)) : "";
  const skills = i.skills.trim() ? fragment(i.skills) : "";
  const avail = i.availability.trim() ? sentence(i.availability) : "";

  const p1 = {
    plain: `I am applying for the ${role} role at ${company}${source ? `, which I found on ${source}` : ""}. I am ${you}.`,
    warm: `I was glad to see the ${role} opening at ${company}${source ? ` on ${source}` : ""}. I'm ${you}.`,
    formal: `Please accept my application for the position of ${role} at ${company}${source ? `, as advertised on ${source}` : ""}. I am ${you}.`,
  }[tone];

  const p2 = {
    plain: `What draws me to ${company} is ${reason}.`,
    warm: `What drew me to ${company} is ${reason}.`,
    formal: `My interest in ${company} comes from ${reason}.`,
  }[tone];

  const first = {
    plain: `I ${exp1}. As a result, ${res1}.`,
    warm: `Recently, I ${exp1}, and ${res1}.`,
    formal: `In one recent example, I ${exp1}. As a result, ${res1}.`,
  }[tone];
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const second = exp2
    ? {
        plain: `I also ${exp2}.${res2 ? ` ${cap(res2)}.` : ""}`,
        warm: `I also ${exp2}.${res2 ? ` In the end, ${res2}.` : ""}`,
        formal: `In addition, I ${exp2}.${res2 ? ` As a result, ${res2}.` : ""}`,
      }[tone]
    : "";
  const both = exp2 ? "Both" : "It";
  const link = skills
    ? {
        plain: `${both} used the ${skills} this role asks for.`,
        warm: `${both} drew on the ${skills} you're looking for.`,
        formal: `${both} required the ${skills} that this role calls for.`,
      }[tone]
    : "";
  const p3 = [first, second, link].filter(Boolean).join(" ");

  const p4 = {
    plain: `${avail ? `${avail} ` : ""}I would welcome the chance to talk about how I could help your team. Thank you for your time.`,
    warm: `${avail ? `${avail} ` : ""}I'd love to talk about how I could help your team. Thank you for reading.`,
    formal: `${avail ? `${avail} ` : ""}I would be grateful for the opportunity to discuss my application. Thank you for your consideration.`,
  }[tone];

  const sig = [signOff(o.region, tone, !!i.managerName.trim()), ph(i.yourName, "Your name"), i.contact.trim()].filter(Boolean).join("\n");

  const parts = [o.date ? letterDate(o.date, o.region) : "", salutation(i), p1, p2, p3, p4, sig].filter(Boolean);
  return tidy(parts.join("\n\n"));
}

/** Words in the letter body: from the greeting to the sign-off, excluding date and signature. */
export function bodyText(letter: string): string {
  const paras = letter.split("\n\n");
  const start = paras.findIndex((p) => p.startsWith("Dear "));
  return paras.slice(start + 1, -1).join("\n\n");
}
