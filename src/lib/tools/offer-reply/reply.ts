/**
 * Offer reply emails: accept, decline, ask for more time, ask for the offer in writing (or clarify
 * it), and accept after a negotiation. Short templates in two tones; empty fields drop out cleanly
 * instead of leaving "[company]" gaps. Pure functions, no network.
 */
import { cleanValue, fill, letterDate, parseLines, type Vars } from "@/lib/text/fill";
import { fragment } from "@/lib/text/count";

export type ReplyType = "accept" | "decline" | "more-time" | "clarify" | "negotiated";
export type DeclineReason = "other-offer" | "not-fit" | "compensation" | "personal";
export type Tone = "warm" | "formal";

export const REPLY_TYPES: { id: ReplyType; name: string; line: string }[] = [
  { id: "accept", name: "Accept the offer", line: "Say yes, confirm the start date and ask about next steps." },
  { id: "decline", name: "Decline the offer", line: "Say no politely and keep the door open." },
  { id: "more-time", name: "Ask for more time", line: "Ask to move the deadline to a specific date." },
  { id: "clarify", name: "Ask for it in writing", line: "Get the offer on paper, or clarify details before you answer." },
  { id: "negotiated", name: "Accept after negotiating", line: "Accept the revised terms and ask for an updated letter." },
];

export const DECLINE_REASONS: { id: DeclineReason; name: string }[] = [
  { id: "other-offer", name: "Accepted another offer" },
  { id: "not-fit", name: "Role is not the right fit" },
  { id: "compensation", name: "Pay does not work for me" },
  { id: "personal", name: "Personal reasons" },
];

export const TONES: { id: Tone; name: string }[] = [
  { id: "warm", name: "Warm" },
  { id: "formal", name: "Formal" },
];

export interface ReplyInput {
  type: ReplyType;
  reason: DeclineReason;
  tone: Tone;
  yourName: string;
  /** recruiter or hiring manager */
  theirName: string;
  company: string;
  role: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** the current deadline to answer, YYYY-MM-DD */
  deadline: string;
  /** more time: the date you would like instead, YYYY-MM-DD */
  newDeadline: string;
  /** one per line: details to confirm, questions, agreed changes */
  points: string;
  /** clarify: the written offer already arrived, only details need clarifying */
  haveWritten: boolean;
}

export const EMPTY_REPLY: ReplyInput = {
  type: "accept",
  reason: "other-offer",
  tone: "warm",
  yourName: "",
  theirName: "",
  company: "",
  role: "",
  startDate: "",
  deadline: "",
  newDeadline: "",
  points: "",
  haveWritten: false,
};

export interface Reply {
  subject: string;
  body: string;
  /** short advice for this kind of reply */
  tips: string[];
  /** problems with the input worth fixing (e.g. a new deadline before the current one) */
  warnings: string[];
}

/** Questions used when the offer is in writing but the user has not listed what to clarify. */
export const DEFAULT_CLARIFY_POINTS = [
  "How the pay is split between fixed and variable parts",
  "The probation period and the notice period",
  "The start date, work location and working hours",
];

type Copy = { warm: string; formal: string };
const pick = (c: Copy, tone: Tone) => (tone === "formal" ? c.formal : c.warm);

const GREETING: Copy = { warm: "[[Hi {name},||Hello,]]", formal: "[[Dear {name},||Dear Hiring Team,]]" };
const SIGN_OFF: Copy = { warm: "Best regards,\n{me}", formal: "Kind regards,\n{me}" };

const DECLINE_LINE: Record<DeclineReason, Copy> = {
  "other-offer": {
    warm: "After a lot of thought, I have accepted another offer, so I need to decline this one.",
    formal: "After careful consideration, I have accepted another offer and must respectfully decline yours.",
  },
  "not-fit": {
    warm: "After a lot of thought, I have decided the role is not the right fit for me at this point, so I need to decline the offer.",
    formal: "After careful consideration, I have concluded that the role is not the right match for me at this stage, and I must respectfully decline the offer.",
  },
  compensation: {
    warm: "After a lot of thought, I have decided to decline, as the pay does not work for my situation right now.",
    formal: "After careful consideration, I must respectfully decline, as the compensation does not meet my current needs.",
  },
  personal: {
    warm: "Because of personal circumstances, I'm not able to take up the offer at this time, so I need to decline.",
    formal: "Owing to personal circumstances, I am unable to accept the offer at this time and must respectfully decline.",
  },
};

const TIPS: Record<ReplyType, string[]> = {
  accept: [
    "Reply in writing even if you said yes on a call, then sign the offer letter the way they ask. Keep a copy of both.",
    "If you are still interviewing elsewhere, tell those companies you have accepted another offer.",
  ],
  decline: [
    "Send it as soon as you decide, so they can offer the role to someone else.",
    "You do not owe a detailed reason. One honest line is enough.",
  ],
  "more-time": [
    "Ask once, early, and for a specific date. A short, clear request is easier to say yes to.",
    "Only ask for time you will use, and reply by the new date whatever you decide.",
  ],
  clarify: [
    "Do not resign from a current job or turn down other offers until you have the offer in writing.",
    "Check the written offer against what you were told: pay, start date, location, probation and notice period.",
  ],
  negotiated: [
    "Wait for the updated offer letter and check it matches what you agreed before you sign or resign elsewhere.",
  ],
};

function bullets(items: string[]): string {
  return items.map((p) => `- ${p}`).join("\n");
}

/** Points written as sentences (used in a decline, where a list would read oddly). */
function sentences(items: string[]): string {
  return items.map((p) => (/[.?!]$/.test(p) ? p : `${p}.`)).join(" ");
}

export function buildReply(input: ReplyInput): Reply {
  const p = { ...EMPTY_REPLY, ...input };
  const tone: Tone = p.tone === "formal" ? "formal" : "warm";
  const vars: Vars = {
    name: fragment(cleanValue(p.theirName)),
    me: fragment(cleanValue(p.yourName)),
    company: fragment(cleanValue(p.company)),
    role: fragment(cleanValue(p.role)),
    start: letterDate(p.startDate),
    deadline: letterDate(p.deadline),
    newDeadline: letterDate(p.newDeadline),
  };
  const points = parseLines(p.points);
  const f = (t: string) => fill(t, vars);
  const formal = tone === "formal";

  const warnings: string[] = [];
  if (p.type === "more-time" && vars.deadline && vars.newDeadline && p.newDeadline <= p.deadline) {
    warnings.push("The date you ask for is not after the current deadline. Pick a later date.");
  }

  let subject = "";
  let paras: string[] = [];

  switch (p.type) {
    case "accept": {
      subject = formal ? "Acceptance of offer[[: {role}]][[ – {me}]]" : "Accepting your offer[[: {role}]]";
      paras = [
        formal
          ? "Thank you for offering me the position[[ of {role}]][[ at {company}]]. I am pleased to formally accept the offer on the terms set out in the offer letter."
          : "Thank you for the offer[[ for the {role} role]][[ at {company}]]. I'm delighted to accept.",
        formal
          ? "[[I confirm that I will join on {start}.||I would be grateful if you could confirm my joining date.]]"
          : "[[I'm happy to confirm {start} as my start date.||Could you confirm my start date?]]",
      ].map(f);
      if (points.length) {
        paras.push(`${formal ? "I would be grateful if you could also confirm the following:" : "I'd also like to confirm a few details:"}\n${bullets(points)}`);
      }
      paras.push(
        f(
          formal
            ? "Please let me know the next steps and any documents you need from me before my joining date."
            : "Please let me know the next steps and any documents you need from me before I join.",
        ),
        f(formal ? "Thank you again for this opportunity." : "Thank you for your help through the process. I'm looking forward to joining the team."),
      );
      break;
    }

    case "decline": {
      const reason = DECLINE_REASONS.some((r) => r.id === p.reason) ? p.reason : "other-offer";
      subject = formal ? "Response to your offer[[: {role}]]" : "Thank you for the offer[[: {role}]]";
      paras = [
        f(
          formal
            ? "Thank you for offering me the position[[ of {role}]][[ at {company}]], and for the time you and your colleagues gave me during the process."
            : "Thank you for the offer[[ for the {role} role]][[ at {company}]], and for the time you and the team gave me during the process.",
        ),
        f(pick(DECLINE_LINE[reason], tone)),
      ];
      if (points.length) paras.push(sentences(points));
      const door = formal
        ? "I have a high regard for [[{company}||your team]] and hope we will have the chance to work together in future."
        : "I enjoyed getting to know the team[[ at {company}]] and would be glad to stay in touch. I hope our paths cross again.";
      const budget =
        reason === "compensation"
          ? formal
            ? " Should the budget for the role change, I would welcome the chance to discuss it."
            : " If the budget for the role changes, I'd be glad to hear from you."
          : "";
      paras.push(f(door + budget));
      break;
    }

    case "more-time": {
      subject = formal ? "Request to extend the offer deadline[[: {role}]]" : "Question about the offer deadline[[: {role}]]";
      paras = [
        formal
          ? "Thank you again for offering me the position[[ of {role}]][[ at {company}]]. I am giving it careful consideration and want to make a well-informed decision."
          : "Thank you again for the offer[[ for the {role} role]][[ at {company}]]. I'm excited about it and want to give it the careful thought it deserves.",
        formal
          ? "[[The offer asks for my response by {deadline}. ]][[I would be grateful if I could have until {newDeadline} to respond.||I would be grateful for a few more days to respond.]]"
          : "[[The offer asks for my answer by {deadline}. ]][[Would it be possible to have until {newDeadline} to reply?||Would it be possible to have a few more days to reply?]]",
      ].map(f);
      if (points.length) {
        paras.push(`${formal ? "It would also help my decision to know:" : "It would also help me decide to know:"}\n${bullets(points)}`);
      }
      paras.push(
        f(
          formal
            ? "I will confirm my decision by [[{newDeadline}||then]] at the latest. Thank you for your understanding."
            : "I'll give you my answer by [[{newDeadline}||then]] at the latest. Thank you for understanding.",
        ),
      );
      break;
    }

    case "clarify": {
      const opener = f(
        formal
          ? "Thank you for offering me the position[[ of {role}]][[ at {company}]]. I am very pleased to receive it."
          : "Thank you for the offer[[ for the {role} role]][[ at {company}]]. I'm very pleased to receive it.",
      );
      if (p.haveWritten) {
        subject = formal ? "Clarification of offer details[[: {role}]]" : "A few questions about the offer[[: {role}]]";
        const asks = points.length ? points : DEFAULT_CLARIFY_POINTS;
        paras = [
          opener,
          `${formal ? "Before I respond, I would be grateful if you could clarify the following points in the offer letter:" : "Before I reply, could you help me with a few details in the offer letter?"}\n${bullets(asks)}`,
        ];
      } else {
        subject = formal ? "Request for written offer[[: {role}]]" : "Offer details[[: {role}]]";
        paras = [
          opener,
          f(
            formal
              ? "Before I respond, I would be grateful if you could send the offer in writing, including the pay, start date and main terms of employment."
              : "Before I reply, could you send me the offer in writing, with the pay, start date and main terms?",
          ),
        ];
        if (points.length) paras.push(`${formal ? "I would also like to clarify the following:" : "I'd also like to clarify a few details:"}\n${bullets(points)}`);
      }
      paras.push(
        f(
          formal
            ? "[[As my response is due by {deadline}, receiving this soon would help me reply on time. ]]Thank you for your help."
            : "[[I know you'd like an answer by {deadline}, so hearing back soon would help me reply on time. ]]Thank you for your help.",
        ),
      );
      break;
    }

    case "negotiated": {
      subject = formal ? "Acceptance of revised offer[[: {role}]][[ – {me}]]" : "Accepting the revised offer[[: {role}]]";
      paras = [
        f(
          formal
            ? "Thank you for reconsidering the terms of the offer[[ for the position of {role}]]. I am pleased to accept the revised offer[[ and to join {company}]]."
            : "Thank you for taking the time to revisit the offer[[ for the {role} role]]. I'm happy to accept the revised offer[[ and to join {company}]].",
        ),
      ];
      if (points.length) paras.push(`${formal ? "For our records, the agreed changes are:" : "To confirm what we agreed:"}\n${bullets(points)}`);
      paras.push(
        formal
          ? `I would be grateful if you could send the revised offer letter${points.length ? " reflecting these changes" : ""}. I will sign and return it promptly.`
          : `Could you send the updated offer letter${points.length ? " with these changes" : ""}? I'll sign it as soon as it arrives.`,
        f(formal ? "[[I look forward to joining on {start}.]]" : "[[I'm looking forward to starting on {start}.]]"),
      );
      break;
    }
  }

  const body = [f(pick(GREETING, tone)), ...paras.filter(Boolean), f(pick(SIGN_OFF, tone))].join("\n\n");
  return { subject: f(subject), body, tips: TIPS[p.type] ?? [], warnings };
}

/** The email as one text file: subject line, blank line, body. */
export function replyToText(r: Pick<Reply, "subject" | "body">): string {
  return `Subject: ${r.subject}\n\n${r.body}\n`;
}

export const SAMPLE_REPLY: ReplyInput = {
  type: "accept",
  reason: "other-offer",
  tone: "warm",
  yourName: "Aisha Rahman",
  theirName: "Priya",
  company: "Kestrel Labs",
  role: "Junior Frontend Developer",
  startDate: "2027-01-11",
  deadline: "2026-12-18",
  newDeadline: "2026-12-23",
  points: "The joining location: Bengaluru office or remote for the first month\nWhether the laptop is provided on day one",
  haveWritten: false,
};
