/**
 * Resignation letters and the relieving letter request: short, professional templates. Empty
 * fields drop out cleanly. Pure functions, no network.
 */
import { cleanValue, fill, letterDate, type Vars } from "@/lib/text/fill";
import { fragment } from "@/lib/text/count";

export type LetterVariant = "standard" | "thanks" | "early-release" | "relieving";

export const LETTER_VARIANTS: { id: LetterVariant; name: string; line: string }[] = [
  { id: "standard", name: "Standard", line: "Short and formal: you resign and give your last day." },
  { id: "thanks", name: "With thanks and handover", line: "Adds a thank-you and an offer to hand over your work." },
  { id: "early-release", name: "Early release request", line: "Resign and ask to leave before your notice ends." },
  { id: "relieving", name: "Relieving letter request", line: "Email to HR asking for your relieving and experience letters (India)." },
];

export interface LetterInput {
  variant: LetterVariant;
  yourName: string;
  /** manager, or the HR contact for the relieving request */
  toName: string;
  company: string;
  role: string;
  /** the date on the letter, YYYY-MM-DD */
  letterDate: string;
  /** "30 days", "1 month" (from the calculator) */
  notice: string;
  /** the last working day under the notice period, YYYY-MM-DD */
  lastDay: string;
  /** early release: the day you would like to leave, YYYY-MM-DD */
  requestedDay: string;
  employeeId: string;
  personalEmail: string;
}

export const EMPTY_LETTER: LetterInput = {
  variant: "standard",
  yourName: "",
  toName: "",
  company: "",
  role: "",
  letterDate: "",
  notice: "",
  lastDay: "",
  requestedDay: "",
  employeeId: "",
  personalEmail: "",
};

export interface Letter {
  subject: string;
  body: string;
  warnings: string[];
}

export const RELIEVING_DOCUMENTS = [
  "Relieving letter",
  "Experience letter (service certificate)",
  "Full and final settlement statement",
  "Form 16 (TDS certificate) for this financial year, when it is issued",
];

/**
 * Build the letter. `today` (YYYY-MM-DD) only decides "is" or "was" for a last day in the
 * relieving request; leave it empty to always say "is".
 */
export function buildLetter(input: LetterInput, today = ""): Letter {
  const p = { ...EMPTY_LETTER, ...input };
  const vars: Vars = {
    to: fragment(cleanValue(p.toName)),
    me: fragment(cleanValue(p.yourName)),
    company: fragment(cleanValue(p.company)),
    role: fragment(cleanValue(p.role)),
    date: letterDate(p.letterDate),
    notice: fragment(cleanValue(p.notice)),
    last: letterDate(p.lastDay),
    requested: letterDate(p.requestedDay),
    id: fragment(cleanValue(p.employeeId)),
    email: cleanValue(p.personalEmail).replace(/[.,;]+$/, ""),
  };
  const f = (t: string) => fill(t, vars);
  const warnings: string[] = [];
  const resignLine = f("Please accept this letter as formal notice of my resignation from my position[[ as {role}]][[ at {company}]].");
  const lastLine = f(
    vars.last
      ? "[[In line with my notice period of {notice}, ]]my last working day will be {last}."
      : "[[I will serve my notice period of {notice} as set out in my contract.||I will serve my notice period as set out in my contract.]]",
  ).replace(/^my/, "My");
  const head = f("{date}");
  const greet = f("[[Dear {to},||Dear Manager,]]");
  const sign = f("Yours sincerely,\n{me}");

  let subject = f("Resignation[[ – {me}]][[, {role}]]");
  let paras: string[] = [];

  switch (p.variant) {
    case "standard":
      paras = [head, greet, resignLine, lastLine, "I will do what I can to make the handover smooth.", sign];
      break;

    case "thanks":
      paras = [
        head,
        greet,
        resignLine,
        lastLine,
        f("Thank you for the support and the opportunities I have had[[ at {company}]]. I have learned a great deal from you and the team, and I am grateful for it."),
        "During my notice period I will hand over my work in an orderly way. I can document my ongoing tasks, finish what I can, and help whoever takes over. Please let me know how you would like to plan this.",
        "I hope we stay in touch.",
        sign,
      ];
      break;

    case "early-release": {
      subject = f("Resignation and request for early release[[ – {me}]]");
      if (vars.requested && vars.last && p.requestedDay >= p.lastDay) {
        warnings.push("The day you ask to leave is not before your last day under notice. Pick an earlier date, or use the standard letter.");
      }
      paras = [
        head,
        greet,
        resignLine,
        f(
          vars.last
            ? "[[My notice period is {notice}, so my||My]] last working day under the notice period would be {last}. [[I would like to ask whether I could be released earlier, on {requested}.||I would like to ask whether I could be released earlier.]]"
            : "[[My notice period is {notice}. ]][[I would like to ask whether I could be released earlier, on {requested}.||I would like to ask whether I could be released before my notice period ends.]]",
        ),
        "I will complete a full handover before I leave, and I am happy to discuss setting off my remaining leave or buying out the rest of my notice, if the policy allows it.",
        "I understand this depends on the needs of the team, and I appreciate you considering it.",
        sign,
      ];
      break;
    }

    case "relieving": {
      subject = f("Request for relieving and experience letters[[ – {me}]][[, employee ID {id}]]");
      const tense = today && vars.last && p.lastDay < today ? "was" : "is";
      paras = [
        f("[[Dear {to},||Dear HR team,]]"),
        f(`I have resigned from my position[[ as {role}]][[ at {company}]][[ (employee ID {id})]][[, and my last working day ${tense} {last}]].`),
        `Could you please share the following documents:\n${RELIEVING_DOCUMENTS.map((d) => `- ${d}`).join("\n")}`,
        f("[[Please send them to my personal email, {email}, as I will lose access to my work email.]]"),
        "Please let me know if anything is pending from my side, such as returning equipment or completing exit formalities.",
        "Thank you for your help.",
        f("Regards,\n{me}"),
      ];
      break;
    }
  }

  return { subject, body: paras.map((x) => x.trim()).filter(Boolean).join("\n\n"), warnings };
}

export function letterToText(l: Pick<Letter, "subject" | "body">): string {
  return `Subject: ${l.subject}\n\n${l.body}\n`;
}
