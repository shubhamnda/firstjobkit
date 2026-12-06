/**
 * Follow-up planner: from a situation and its dates, recommended follow-up dates (business days,
 * Monday to Friday) and ready-to-send emails. Common practice, not rules: the user adjusts.
 */
import { fragment, lowerFirst } from "@/lib/text/count";
import { addBusinessDays, daysBetween, formatDate, toBusinessDay } from "@/lib/tools/tracker/dates";

export type Situation = "applied" | "interview" | "referral" | "offer";

export const SITUATIONS: { id: Situation; name: string; dateLabel: string; line: string }[] = [
  { id: "applied", name: "After applying", dateLabel: "Date you applied", line: "No reply yet to an application." },
  { id: "interview", name: "After an interview", dateLabel: "Interview date", line: "Thank-you note, then a polite check-in." },
  { id: "referral", name: "No reply to a referral request", dateLabel: "Date you asked", line: "A gentle nudge, then let it go gracefully." },
  { id: "offer", name: "Offer with a deadline", dateLabel: "Date of the offer", line: "Confirm, ask questions, decide on time." },
];

export interface PlanInput {
  situation: Situation;
  /** the event date: applied, interview, request or offer (YYYY-MM-DD) */
  date: string;
  /** interview: the date they said they would reply by; offer: the deadline */
  date2: string;
  company: string;
  role: string;
  theirName: string;
  yourName: string;
  /** interview: what you talked about */
  topic: string;
  /** offer: still waiting on other companies */
  waiting: boolean;
}

export interface Email {
  label: string;
  subject: string;
  body: string;
}

export interface Step {
  id: string;
  date: string;
  title: string;
  why: string;
  emails: Email[];
}

export interface Plan {
  steps: Step[];
  notes: string[];
}

const fmt = (iso: string) => formatDate(iso, "long", "en-GB");

export function buildPlan(p: PlanInput): Plan {
  const company = fragment(p.company) || "[company]";
  const role = fragment(p.role) || "[role]";
  const hi = `Hi ${fragment(p.theirName) || "[name]"},`;
  const me = fragment(p.yourName) || "[Your name]";
  const sign = (s: string) => `${s},\n${me}`;
  const body = (...paras: string[]) => [hi, ...paras].join("\n\n");

  switch (p.situation) {
    case "applied": {
      const d1 = addBusinessDays(p.date, 7);
      const d2 = addBusinessDays(d1, 7);
      const d3 = addBusinessDays(d2, 5);
      return {
        steps: [
          {
            id: "a1",
            date: d1,
            title: "First follow-up",
            why: "About a week and a half after applying: long enough for a first screen, soon enough to stay on their radar. Send it to the recruiter or the contact on the post, not a general inbox.",
            emails: [
              {
                label: "Email",
                subject: `Following up on my application for ${role}`,
                body: body(
                  `I applied for the ${role} role at ${company} on ${fmt(p.date)} and wanted to ask whether there is any update on the timeline. I'm still very interested in the role.`,
                  `I'm happy to send anything else that would help. Thank you for your time.`,
                  sign("Best regards"),
                ),
              },
            ],
          },
          {
            id: "a2",
            date: d2,
            title: "Second and last follow-up",
            why: "One more short note, as a reply to your first so they see the history. After this, stop: two follow-ups is polite, more starts to hurt.",
            emails: [
              {
                label: "Reply to your first email",
                subject: `Re: Following up on my application for ${role}`,
                body: body(
                  `I wanted to follow up once more on my application for the ${role} role. If the role has been filled or the timeline has changed, a short note would help me a lot, and I'll keep an eye on future openings at ${company}.`,
                  sign("Thank you"),
                ),
              },
            ],
          },
          {
            id: "a3",
            date: d3,
            title: "Move on",
            why: "No reply after two follow-ups usually means no for now. Mark it in your tracker and put the energy into new applications. A late reply can still come.",
            emails: [],
          },
        ],
        notes: ["Some applicant systems email an automatic rejection weeks later. That is normal, not personal."],
      };
    }

    case "interview": {
      const thanks = p.date;
      const check = p.date2 ? addBusinessDays(toBusinessDay(p.date2), 2) : addBusinessDays(p.date, 7);
      const last = addBusinessDays(check, 5);
      const topic = fragment(p.topic) ? lowerFirst(fragment(p.topic)) : "[something you discussed]";
      return {
        steps: [
          {
            id: "i1",
            date: thanks,
            title: "Send a thank-you note",
            why: "The same day, or the next working day at the latest. Mention one thing you talked about so it is clearly yours.",
            emails: [
              {
                label: "Email",
                subject: `Thank you: ${role} interview`,
                body: body(
                  `Thank you for taking the time to speak with me about the ${role} role. I enjoyed hearing about ${topic}, and it made me even keener to join ${company}.`,
                  `Please let me know if I can send anything else.`,
                  sign("Best regards"),
                ),
              },
            ],
          },
          {
            id: "i2",
            date: check,
            title: "Check in on next steps",
            why: p.date2
              ? `Two working days after the date they gave (${fmt(p.date2)}). Plans slip; a polite check-in is expected.`
              : "About a week and a half after the interview, if they gave no date. Ask about the timeline, not the result.",
            emails: [
              {
                label: "Email",
                subject: `${role} interview: checking in`,
                body: body(
                  `I hope you're well. I interviewed for the ${role} role on ${fmt(p.date)} and wanted to ask whether there is an update on next steps. I'm still very interested in joining ${company}.`,
                  sign("Thank you"),
                ),
              },
            ],
          },
          {
            id: "i3",
            date: last,
            title: "Last follow-up",
            why: "A final reply to your check-in. Asking for feedback gives them an easy reason to answer either way.",
            emails: [
              {
                label: "Reply to your check-in",
                subject: `Re: ${role} interview: checking in`,
                body: body(
                  `Following up on my note from ${fmt(check)}. If a decision has been made, I'd be grateful to know either way, and any feedback on my interview would help me a lot.`,
                  sign("Thank you again for your time"),
                ),
              },
            ],
          },
        ],
        notes: ["If you interviewed with several people, send each a short note that mentions something from your conversation with them."],
      };
    }

    case "referral": {
      const d1 = addBusinessDays(p.date, 5);
      const d2 = addBusinessDays(d1, 7);
      return {
        steps: [
          {
            id: "r1",
            date: d1,
            title: "Gentle nudge",
            why: "A week later, reply in the same thread. Messages get buried; one nudge is normal.",
            emails: [
              {
                label: "Reply in the same thread",
                subject: `Re: Referral for the ${role} role at ${company}?`,
                body: body(`Bringing this back to the top of your inbox in case it got buried. No pressure at all: if a referral isn't possible, I completely understand.`, sign("Thanks")),
              },
            ],
          },
          {
            id: "r2",
            date: d2,
            title: "Apply directly and close the loop",
            why: "Don't wait on a referral past the closing date. Apply, then send a short, friendly last note. Try someone else at the company if you have another link.",
            emails: [
              {
                label: "Last note",
                subject: `Re: Referral for the ${role} role at ${company}?`,
                body: body(
                  `I've gone ahead and applied for the ${role} role directly. If you're ever happy to mention my name to the team, I'd be grateful, but there's no need to reply. Thank you for reading my earlier message.`,
                  sign("Best wishes"),
                ),
              },
            ],
          },
        ],
        notes: ["Check the job's closing date. If it is close, apply first and ask for the referral at the same time."],
      };
    }

    case "offer": {
      const ack = addBusinessDays(p.date, 1);
      const deadline = p.date2 || addBusinessDays(p.date, 5);
      let ask = addBusinessDays(toBusinessDay(deadline, true), -3);
      let decide = addBusinessDays(toBusinessDay(deadline, true), -1);
      const tight = daysBetween(ack, ask) < 0;
      if (daysBetween(ack, ask) < 0) ask = ack;
      if (daysBetween(ack, decide) < 0) decide = toBusinessDay(deadline, true);
      const dl = fmt(deadline);
      const steps: Step[] = [
        {
          id: "o1",
          date: ack,
          title: "Thank them and confirm the deadline",
          why: "Within a working day. Get the deadline and the full offer in writing before you decide anything.",
          emails: [
            {
              label: "Email",
              subject: `${role} offer: thank you`,
              body: body(
                `Thank you for the offer for the ${role} role at ${company}. I'm grateful, and I'm reviewing it carefully.`,
                `Could you confirm that I have until ${dl} to reply, and send the full written offer and contract if you haven't already? I'll come back with any questions in the next few days.`,
                sign("Best regards"),
              ),
            },
          ],
        },
      ];
      if (p.waiting) {
        steps.push({
          id: "o2",
          date: ack,
          title: "Tell the other companies you have a deadline",
          why: "Companies you are still talking to can often speed up. They can only do that if they know.",
          emails: [
            {
              label: "Email to each company",
              subject: "Update on my application: [role]",
              body: [
                "Hi [name],",
                `I'm still very interested in the [role] role at [company]. I've received another offer that I need to answer by ${dl}.`,
                "Is there any chance of an update on your timeline before then? I'd much rather make this decision knowing where I stand with you.",
                sign("Thank you"),
              ].join("\n\n"),
            },
          ],
        });
      }
      steps.push(
        {
          id: "o3",
          date: ask,
          title: "Ask your questions, negotiate, or ask for more time",
          why: "A few working days before the deadline, so there is time for an answer. Polite questions are a normal part of considering an offer.",
          emails: [
            {
              label: "Questions",
              subject: `Questions about the ${role} offer`,
              body: body(
                "Thank you again for the offer. Before I decide, I have a few questions:",
                "- [question 1, e.g. the start date or location]\n- [question 2, e.g. probation, notice period or any bond]",
                "Would a short call this week work, or is email easier?",
                sign("Best regards"),
              ),
            },
            {
              label: "Ask for more time",
              subject: `${role} offer: deadline`,
              body: body(
                `I'm very grateful for the offer and want to give it the careful decision it deserves. I'm expecting to hear back from one other process shortly.`,
                `Would it be possible to extend my deadline from ${dl} to [new date]? I understand if not, and I'll reply by ${dl} either way.`,
                sign("Thank you"),
              ),
            },
          ],
        },
        {
          id: "o4",
          date: decide,
          title: "Send your decision",
          why: "A working day before the deadline, in writing. Decline as kindly as you accept: the industry is small.",
          emails: [
            {
              label: "Accept",
              subject: `Accepting the ${role} offer`,
              body: body(
                `I'm delighted to accept the offer for the ${role} role at ${company}. Please let me know the next steps and anything you need from me before my start date.`,
                sign("Thank you, and I look forward to joining the team"),
              ),
            },
            {
              label: "Decline",
              subject: `${role} offer`,
              body: body(
                `Thank you very much for the offer, and for your time throughout the process. After careful thought, I've decided to accept another role, so I must decline.`,
                `I enjoyed meeting the team and hope our paths cross again.`,
                sign("Best wishes"),
              ),
            },
          ],
        },
      );
      return {
        steps,
        notes: [
          ...(tight ? ["The deadline is very close. Send your questions or a request for more time today."] : []),
          ...(p.date2 ? [] : ["No deadline entered, so these dates assume one working week. Add the real deadline above."]),
          "Never pay a fee to accept a job offer. A real employer does not ask for one.",
        ],
      };
    }
  }
}
