/**
 * Negotiation script builder: turns what a new graduate wants to ask for into a polite, confident
 * email and a phone script, plus do and don't notes and regional notes. Deterministic templates,
 * no AI. Money formatting is passed in so this file has no runtime imports (testable with node).
 */

export type Region = "us" | "ukeu" | "india" | "other";

export interface NegotiationInput {
  yourName: string;
  contactName: string;
  company: string;
  role: string;
  region: Region;
  /** campus or graduate programme where pay is the same for everyone */
  fixedPay: boolean;
  offerBase: number;
  /** what you would like; 0 = not asking */
  askBase: number;
  askSignOn: number;
  askRelocation: number;
  askLearning: number;
  askStartDate: string;
  askRemote: string;
  askTitle: string;
  /** India campus and graduate schemes: location or team preference */
  askLocationTeam: string;
  competing: boolean;
  /** only what is true: company and what they offered, or the stage you are at */
  competingDetails: string;
  marketData: string;
  /** one reason per line */
  reasons: string;
  excitement: string;
  /** say you will accept if they meet the ask (only if true) */
  readyToAccept: boolean;
}

export const EMPTY_INPUT: NegotiationInput = {
  yourName: "",
  contactName: "",
  company: "",
  role: "",
  region: "us",
  fixedPay: false,
  offerBase: 0,
  askBase: 0,
  askSignOn: 0,
  askRelocation: 0,
  askLearning: 0,
  askStartDate: "",
  askRemote: "",
  askTitle: "",
  askLocationTeam: "",
  competing: false,
  competingDetails: "",
  marketData: "",
  reasons: "",
  excitement: "",
  readyToAccept: false,
};

export interface Script {
  subject: string;
  email: string;
  phone: string;
  asks: string[];
}

const clean = (s: string) => s.trim().replace(/\s+/g, " ");
const sentence = (s: string) => {
  const t = clean(s).replace(/[.;,\s]+$/, "");
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1) + ".";
};
const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The asks as short phrases ("a base salary of $85,000", "a start date of 1 September"). */
export function listAsks(i: NegotiationInput, money: (n: number) => string): string[] {
  const asks: string[] = [];
  if (i.askBase > 0 && !i.fixedPay) asks.push(`a base salary of ${money(i.askBase)}`);
  if (i.askSignOn > 0) asks.push(`a ${i.region === "india" ? "joining" : "sign-on"} bonus of ${money(i.askSignOn)}`);
  if (i.askRelocation > 0) asks.push(`relocation support of ${money(i.askRelocation)}`);
  if (i.askLearning > 0) asks.push(`a learning budget of ${money(i.askLearning)} a year`);
  if (clean(i.askStartDate)) asks.push(`a start date of ${clean(i.askStartDate)}`);
  if (clean(i.askRemote)) asks.push(`${lowerFirst(clean(i.askRemote).replace(/\.$/, ""))} as my working arrangement`);
  if (clean(i.askTitle)) asks.push(`the title ${clean(i.askTitle)}`);
  if (clean(i.askLocationTeam)) asks.push(`placement in ${clean(i.askLocationTeam)}`);
  return asks;
}

export function buildScript(i: NegotiationInput, money: (n: number) => string): Script {
  const contact = clean(i.contactName) || "[name]";
  const company = clean(i.company) || "[company]";
  const role = clean(i.role) || "[role]";
  const me = clean(i.yourName) || "[your name]";
  const asks = listAsks(i, money);
  const reasons = i.reasons
    .split(/\n+/)
    .map((r) => sentence(r.replace(/^[-*•\d.)\s]+/, "")))
    .filter(Boolean);
  const excitement = clean(i.excitement);
  const market = sentence(i.marketData);
  const competing = i.competing ? clean(i.competingDetails) : "";
  const programme = i.region === "us" ? "program" : "programme";

  // ---------------------------------------------------------------- email
  const p: string[] = [];
  p.push(`Hi ${contact},`);
  p.push(
    `Thank you again for the offer for the ${role} role at ${company}. ` +
      (excitement ? `I'm excited about ${lowerFirst(excitement.replace(/\.$/, ""))}, ` : "I'm excited about the role and the team, ") +
      `and I'd like to make this work. Before I confirm, I'd like to ask about ${asks.length > 1 ? "a few details" : "one detail"}.`,
  );

  const why: string[] = [];
  if (market) why.push(market);
  if (competing) why.push(`I also have another offer: ${competing.replace(/\.$/, "")}. ${company} is my first choice, so I wanted to talk with you before deciding.`);
  if (reasons.length) why.push(reasons.length === 1 ? `I'd also bring this to the role: ${lowerFirst(reasons[0])}` : `I'd also bring this to the role:\n${reasons.map((r) => `- ${r}`).join("\n")}`);
  if (why.length) p.push(why.join("\n\n"));

  if (i.fixedPay) {
    p.push(
      `I understand the salary for the graduate ${programme} is the same for everyone in the cohort. ` +
        (asks.length
          ? `Would there be any flexibility on ${joinList(asks)}?`
          : "Is there any flexibility on the joining date, location or team placement?"),
    );
  } else if (asks.length) {
    p.push(
      asks.length === 1
        ? `Would it be possible to offer ${asks[0]}?`
        : `Would it be possible to adjust the offer to include:\n${asks.map((a) => `- ${a.charAt(0).toUpperCase()}${a.slice(1)}`).join("\n")}`,
    );
  } else {
    p.push("Is there any flexibility in the offer? I'd welcome your thoughts on what might be possible.");
  }

  p.push(
    (i.readyToAccept && asks.length ? "If we can make this work, I'm ready to accept. " : "") +
      "I'm happy to talk by phone if that's easier. Thank you for your help with this.",
  );
  p.push(`Best regards,\n${me}`);

  const subject = `${role} offer: a few questions before I confirm`;
  const email = p.join("\n\n");

  // ---------------------------------------------------------------- phone
  const s: string[] = [];
  let step = 0;
  const head = (t: string) => s.push(`${++step}. ${t}`);
  head("Opening");
  s.push(`"Hi ${contact}, thanks for making time. I'm really pleased to have the offer for the ${role} role, and I want to say first that I'm excited about ${excitement ? lowerFirst(excitement.replace(/\.$/, "")) : "joining the team"}."`);
  head("The ask (say it, then pause and let them answer)");
  if (i.fixedPay) {
    s.push(`"I know the graduate salary is set for the whole cohort, so I'm not asking about that. ${asks.length ? `I wanted to ask whether there's any flexibility on ${joinList(asks)}.` : "I wanted to ask whether there's any flexibility on the joining date, location or team."}"`);
  } else if (asks.length) {
    s.push(`"Before I confirm, I wanted to ask whether ${asks.length === 1 ? `${asks[0]} is possible` : `we could look at ${joinList(asks)}`}."`);
  } else {
    s.push(`"Before I confirm, I wanted to ask whether there's any flexibility in the offer."`);
  }
  if (market || competing || reasons.length) {
    head("Why (one or two points, not all of them)");
    if (market) s.push(`"${market}"`);
    if (competing) s.push(`"I also have an offer from another company: ${competing.replace(/\.$/, "")}. You're my first choice, which is why I'm calling you first."`);
    reasons.slice(0, 2).forEach((r) => s.push(`"${r}"`));
  }
  head("If they say the budget is fixed");
  s.push(`"I understand. Is there flexibility anywhere else, for example ${joinList(
    [i.region === "india" ? "a joining bonus" : "a sign-on bonus", "the start date", i.region === "india" ? "the location or team" : "relocation support", "a learning budget"],
  )}?"`);
  head("If they ask for a number");
  s.push(
    i.askBase > 0 && !i.fixedPay
      ? `"Based on what I've seen for this role, ${money(i.askBase)} would feel right to me."`
      : `"I'd rather hear what's possible on your side, but a specific number I'd be comfortable with is [your number]."`,
  );
  head("If they ask about other offers");
  s.push(
    competing
      ? `"Yes, I have one other offer, and I'm happy to share the details. ${company} is still where I'd most like to be."`
      : `"I'm still in a few processes, but ${company} is my first choice and I'd like to make this work."`,
  );
  head("If they need time");
  s.push(`"Of course. When would be a good time for me to expect an update?"`);
  head("Close");
  s.push(
    `"Thank you, I really appreciate you looking into this. ${i.readyToAccept && asks.length ? "If we can get there, I'm ready to accept. " : ""}Could you send any changes over by email so I have everything in writing?"`,
  );

  return { subject, email, phone: s.join("\n\n"), asks };
}

export const DOS_AND_DONTS = {
  do: [
    "Ask once, politely, after you have the written offer and before you accept. Asking politely is a normal part of hiring.",
    "Open with thanks and genuine interest, then make one clear request with a specific number or date.",
    "Back your ask with something real: market data for the role and city, a competing offer, or a skill the role needs.",
    "If pay is fixed, which is common in campus and graduate programmes, ask about the start date, location, team, a sign-on or joining bonus, relocation or a learning budget instead.",
    "Get every change confirmed in writing (an updated offer letter or email) before you accept or resign anywhere.",
  ],
  dont: [
    "Don't invent or inflate a competing offer. Recruiters often ask for details, and a bluff that is called can end the offer.",
    "Don't ask again and again or add new asks after they have met your first one.",
    "Don't make it about personal costs (rent, loans); keep it about the role, the market and what you bring.",
    "Don't accept on the phone in the moment. Thank them and ask for the update in writing.",
    "Don't go silent past the deadline. If you need more time, ask for it.",
  ],
};

export const REGION_NOTES: Record<Region, { title: string; notes: string[] }> = {
  us: {
    title: "United States",
    notes: [
      "Base pay for new graduates at larger companies often has some room; sign-on bonuses and start dates usually have more.",
      "Many states and cities ban employers from asking your salary history, and some require a pay range in the job post. Use the posted range as data.",
      "Relocation is often a separate one-time amount, sometimes with a repayment clause. Ask how it is paid and whether it is taxed.",
    ],
  },
  ukeu: {
    title: "United Kingdom and Europe",
    notes: [
      "Graduate schemes often pay a fixed starting salary for the whole intake. Ask about the start date, location, sign-on or relocation instead.",
      "Check what the salary includes: pension contributions, a 13th-month salary or holiday pay can change the real value.",
      "Keep the tone modest and specific. A short email with one clear request is normal and expected.",
    ],
  },
  india: {
    title: "India (campus and fresher offers)",
    notes: [
      "Campus offers usually have a fixed CTC for the whole batch, and colleges may have placement rules about negotiating or reneging. Check your placement cell's policy first.",
      "With a fixed CTC, ask about the joining date, location, team or project, a joining bonus or relocation support.",
      "Ask for the salary breakdown (basic, HRA, variable, PF, gratuity) so you know your in-hand pay. Read any service bond or training-cost clause carefully before you sign.",
    ],
  },
  other: {
    title: "Anywhere else",
    notes: [
      "Norms differ by country and company size. Ask people who joined recently what is normal there.",
      "A polite, specific, single request is safe almost everywhere.",
    ],
  },
};
