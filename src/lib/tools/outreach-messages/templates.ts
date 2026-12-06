/**
 * Referral, networking and follow-up message templates. Every message follows the same structure:
 * who you are, why them, one specific ask, and a way to make "yes" easy (or "no" painless).
 * Fill-in values are shared across templates, so your name and one-liner carry over.
 */
import { fragment, lowerFirst } from "@/lib/text/count";

export type Channel = "linkedin-note" | "linkedin-message" | "email";

export const CHANNEL_NAME: Record<Channel, string> = {
  "linkedin-note": "LinkedIn connection note",
  "linkedin-message": "LinkedIn message or email",
  email: "Email",
};

export type FieldKey =
  | "yourName"
  | "yourLine"
  | "theirName"
  | "company"
  | "role"
  | "jobLink"
  | "connection"
  | "fit"
  | "school"
  | "specific"
  | "question"
  | "proof"
  | "topic"
  | "advice"
  | "nextStep"
  | "appliedOn";

export interface FieldDef {
  label: string;
  placeholder: string;
  hint?: string;
  multiline?: boolean;
}

export const FIELDS: Record<FieldKey, FieldDef> = {
  yourName: { label: "Your name", placeholder: "e.g. Aisha Rahman" },
  yourLine: {
    label: "You, in one line",
    placeholder: "e.g. a final-year computer science student at NUS",
    hint: "Finish: “I’m …”. Year, subject, school, or current job.",
  },
  theirName: { label: "Their first name", placeholder: "e.g. Priya" },
  company: { label: "Company", placeholder: "e.g. Kestrel Labs" },
  role: { label: "Role", placeholder: "e.g. Junior Frontend Developer" },
  jobLink: { label: "Job link or ID", placeholder: "e.g. https://… or job ID 48213", hint: "Makes the referral a two-minute job for them." },
  connection: {
    label: "How you know of them",
    placeholder: "e.g. we were both in the robotics society at NUS",
    hint: "A shared school, society, event, post or person. Leave blank if there is none.",
  },
  fit: {
    label: "Why you fit, in one line",
    placeholder: "e.g. I’ve built two React apps, one with a full accessibility audit",
    hint: "One concrete thing from your experience that matches the job.",
  },
  school: { label: "Your school or university", placeholder: "e.g. NUS" },
  specific: {
    label: "Something specific about them",
    placeholder: "e.g. your talk on design systems at JSConf Asia",
    hint: "A post, project, talk, career move or team they are on. This is what makes the message theirs.",
  },
  question: {
    label: "What you’d like to ask",
    placeholder: "e.g. how you moved from support into product",
    hint: "Finish: “I’d like to ask …”. One topic, not five.",
  },
  proof: {
    label: "One result to show",
    placeholder: "e.g. my dashboard cut our society’s reporting from 3 hours to 20 minutes",
    hint: "A result with a number if you can.",
  },
  topic: { label: "What you talked about", placeholder: "e.g. how your team plans its first-year graduate projects" },
  advice: {
    label: "Their advice you used",
    placeholder: "e.g. to put my capstone project at the top of my resume",
    hint: "Finish: “Thank you for the advice …”. Shows you listened.",
  },
  nextStep: { label: "What you’ll do next", placeholder: "e.g. apply for the graduate programme before the 15 January deadline" },
  appliedOn: { label: "When you applied", placeholder: "e.g. on 3 December" },
};

export interface Template {
  id: string;
  name: string;
  channel: Channel;
  /** a hard platform limit in characters */
  charLimit?: number;
  /** soft guidance in words */
  wordTarget: number;
  fields: { key: FieldKey; optional?: boolean }[];
  structure: { part: string; how: string }[];
  tips: string[];
  render: (v: Values) => { subject?: string; body: string };
}

export type Values = Partial<Record<FieldKey, string>>;

const val = (v: Values, k: FieldKey) => fragment(v[k] ?? "");
const need = (v: Values, k: FieldKey, label?: string) => val(v, k) || `[${label ?? FIELDS[k].label}]`;
const clause = (v: Values, k: FieldKey, label?: string) => (val(v, k) ? lowerFirst(val(v, k)) : `[${label ?? FIELDS[k].label}]`);
const join = (parts: (string | false | undefined)[]) => parts.filter(Boolean).join("\n\n");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const TEMPLATES: Template[] = [
  {
    id: "referral",
    name: "Referral request",
    channel: "linkedin-message",
    wordTarget: 120,
    fields: [
      { key: "theirName" },
      { key: "company" },
      { key: "role" },
      { key: "jobLink" },
      { key: "yourLine" },
      { key: "connection", optional: true },
      { key: "fit" },
      { key: "yourName" },
    ],
    structure: [
      { part: "Who you are", how: "One line: year, subject, school. Then the shared link, if there is one." },
      { part: "Why them", how: "They work at the company, and ideally near the team. Say which role, with the link." },
      { part: "One specific ask", how: "“Would you be open to referring me?”, not “any help would be great”." },
      { part: "Make yes easy", how: "Offer your resume and a short summary they can paste. Give them a polite way out." },
    ],
    tips: [
      "Apply first, or have the job link ready. Many referral systems need a specific job ID.",
      "Send to one person per company at a time, not the whole team.",
      "If they say yes, send your resume (CV) the same day.",
    ],
    render: (v) => ({
      subject: `Referral for the ${need(v, "role")} role at ${need(v, "company")}?`,
      body: join([
        `Hi ${need(v, "theirName")},`,
        `I'm ${clause(v, "yourLine")}.${val(v, "connection") ? ` ${cap(val(v, "connection"))}.` : ""} I'm applying for the ${need(v, "role")} role at ${need(v, "company")} (${need(v, "jobLink")}), and ${clause(v, "fit")}.`,
        `Would you be open to referring me? I can send my resume and a three-line summary you can paste into the form, so it takes a couple of minutes. If it isn't a good fit, no problem at all.`,
        `Thank you,\n${need(v, "yourName")}`,
      ]),
    }),
  },
  {
    id: "alumni",
    name: "Alumni message",
    channel: "linkedin-message",
    wordTarget: 110,
    fields: [
      { key: "theirName" },
      { key: "school" },
      { key: "yourLine" },
      { key: "company" },
      { key: "specific" },
      { key: "question" },
      { key: "yourName" },
    ],
    structure: [
      { part: "Who you are", how: "The shared school first: it is why they will read on." },
      { part: "Why them", how: "One specific thing about their path or work at their company." },
      { part: "One specific ask", how: "Fifteen minutes, or two questions by message. One topic." },
      { part: "Make yes easy", how: "Offer to fit their schedule, and say a short written reply helps just as much." },
    ],
    tips: [
      "Alumni tools on LinkedIn: open your school's page, then People, then filter by company.",
      "Ask for advice, not a job. If the conversation goes well, a referral often follows on its own.",
    ],
    render: (v) => ({
      subject: `${need(v, "school")} student with a question about ${need(v, "company")}`,
      body: join([
        `Hi ${need(v, "theirName")},`,
        `I'm ${clause(v, "yourLine")}, and I found you through the ${need(v, "school")} alumni network. I saw that you work at ${need(v, "company")}, and I was interested in ${clause(v, "specific")}.`,
        `Would you have 15 minutes for a call in the next couple of weeks? I'd like to ask ${clause(v, "question")}. I'm happy to fit around your schedule, and a few lines by message would help just as much.`,
        `Thank you,\n${need(v, "yourName")}`,
      ]),
    }),
  },
  {
    id: "recruiter",
    name: "Recruiter note after applying",
    channel: "linkedin-message",
    wordTarget: 90,
    fields: [
      { key: "theirName" },
      { key: "role" },
      { key: "company" },
      { key: "jobLink", optional: true },
      { key: "appliedOn", optional: true },
      { key: "yourLine" },
      { key: "fit" },
      { key: "yourName" },
    ],
    structure: [
      { part: "Who you are", how: "That you applied, for which role, and when. Recruiters handle many roles at once." },
      { part: "Why them", how: "They recruit for this team: no need to explain more." },
      { part: "One specific ask", how: "None beyond reading it: you are putting a person to the application." },
      { part: "Make yes easy", how: "Offer to answer questions or share examples. Keep it under 100 words." },
    ],
    tips: [
      "Find the recruiter on the job post, or search LinkedIn for “[company] recruiter” or “talent acquisition”.",
      "Send it within a day or two of applying.",
    ],
    render: (v) => ({
      subject: `Application for ${need(v, "role")}${val(v, "jobLink") ? ` (${val(v, "jobLink")})` : ""}`,
      body: join([
        `Hi ${need(v, "theirName")},`,
        `I applied for the ${need(v, "role")} role at ${need(v, "company")}${val(v, "jobLink") ? ` (${val(v, "jobLink")})` : ""}${val(v, "appliedOn") ? ` ${val(v, "appliedOn")}` : ""}. I'm ${clause(v, "yourLine")}, and ${clause(v, "fit")}.`,
        `I'd be glad to answer any questions or share more examples of my work. Thank you for your time.`,
        `Best regards,\n${need(v, "yourName")}`,
      ]),
    }),
  },
  {
    id: "connection",
    name: "LinkedIn connection note",
    channel: "linkedin-note",
    charLimit: 300,
    wordTarget: 50,
    fields: [{ key: "theirName" }, { key: "yourLine" }, { key: "specific" }, { key: "yourName" }],
    structure: [
      { part: "Who you are", how: "A few words. They will see your headline too." },
      { part: "Why them", how: "The one specific thing: a post, talk, project or shared group." },
      { part: "One specific ask", how: "Just to connect. Save bigger asks for after they accept." },
      { part: "Make yes easy", how: "Short and warm. No pitch, no resume." },
    ],
    tips: [
      "LinkedIn allows up to 300 characters in a connection note; some free accounts get fewer notes or a shorter limit.",
      "Once they accept, wait a day, then send a short message with your question.",
    ],
    render: (v) => ({
      body: `Hi ${need(v, "theirName")}, I'm ${clause(v, "yourLine")}. I enjoyed ${clause(v, "specific")} and would like to connect and follow your work. Thanks, ${need(v, "yourName")}`,
    }),
  },
  {
    id: "cold-email",
    name: "Cold email to a hiring manager",
    channel: "email",
    wordTarget: 130,
    fields: [
      { key: "theirName" },
      { key: "company" },
      { key: "role" },
      { key: "specific" },
      { key: "yourLine" },
      { key: "proof" },
      { key: "jobLink", optional: true },
      { key: "yourName" },
    ],
    structure: [
      { part: "Who you are", how: "One line, then go straight to why you are writing to them." },
      { part: "Why them", how: "Something specific about their team's work. This is the line that gets it read." },
      { part: "One specific ask", how: "A 15-minute call, or whether you should apply to an open role." },
      { part: "Make yes easy", how: "One result with a number, then a simple question they can answer in a line." },
    ],
    tips: [
      "Subject line: specific and short. Avoid “Job enquiry” or “Seeking opportunities”.",
      "Find work emails on the company site, the person's own site, or their public talks and papers. Do not guess and send to many addresses.",
      "If there is an open role, apply too, and mention it.",
    ],
    render: (v) => ({
      subject: `${need(v, "role")} at ${need(v, "company")}: a short question`,
      body: join([
        `Hi ${need(v, "theirName")},`,
        `I'm ${clause(v, "yourLine")}. I'm writing because of ${clause(v, "specific")}, and I would like to work on problems like that as a ${need(v, "role")}.`,
        `One example of my work: ${clause(v, "proof")}.`,
        `${val(v, "jobLink") ? `I've applied for the open role (${val(v, "jobLink")}). ` : ""}Would you be open to a 15-minute call, or is there someone better for me to speak to? Either answer is helpful.`,
        `Thank you,\n${need(v, "yourName")}`,
      ]),
    }),
  },
  {
    id: "thank-you",
    name: "Thank you after a chat",
    channel: "linkedin-message",
    wordTarget: 90,
    fields: [{ key: "theirName" }, { key: "topic" }, { key: "advice" }, { key: "nextStep" }, { key: "yourName" }],
    structure: [
      { part: "Who you are", how: "They know: open with thanks." },
      { part: "Why them", how: "Name what you talked about, so it is clearly not a copy-paste." },
      { part: "One specific ask", how: "Usually none. Report what you will do with their advice." },
      { part: "Make yes easy", how: "Offer to keep them posted. That leaves the door open for a referral later." },
    ],
    tips: ["Send it the same day, or the next working day.", "Follow up later with how it went: people like hearing their advice worked."],
    render: (v) => ({
      subject: "Thank you for your time",
      body: join([
        `Hi ${need(v, "theirName")},`,
        `Thank you for taking the time to talk about ${clause(v, "topic")}. I found it really useful, especially your advice ${clause(v, "advice")}.`,
        `My next step is to ${clause(v, "nextStep").replace(/^to\s+/i, "")}. I'll let you know how it goes.`,
        `Thanks again,\n${need(v, "yourName")}`,
      ]),
    }),
  },
  {
    id: "informational",
    name: "Informational interview request",
    channel: "email",
    wordTarget: 120,
    fields: [
      { key: "theirName" },
      { key: "company" },
      { key: "yourLine" },
      { key: "specific" },
      { key: "question" },
      { key: "connection", optional: true },
      { key: "yourName" },
    ],
    structure: [
      { part: "Who you are", how: "One line, and the shared connection if there is one." },
      { part: "Why them", how: "Their specific path or work: why their view in particular." },
      { part: "One specific ask", how: "15 to 20 minutes, one topic, on their schedule." },
      { part: "Make yes easy", how: "Say you won't ask for a job, offer times or a written reply instead." },
    ],
    tips: [
      "Prepare three or four questions and stop on time.",
      "End by asking who else they would suggest you speak to.",
    ],
    render: (v) => ({
      subject: `20 minutes to learn about your work at ${need(v, "company")}?`,
      body: join([
        `Hi ${need(v, "theirName")},`,
        `I'm ${clause(v, "yourLine")}.${val(v, "connection") ? ` ${cap(val(v, "connection"))}.` : ""} I came across ${clause(v, "specific")}, and I'd value your view as I decide where to start my career.`,
        `Would you have 20 minutes for a call in the next few weeks? I'd like to ask ${clause(v, "question")}. I'm not asking about jobs, just your experience. If a call is hard to fit in, a short written reply would help just as much.`,
        `Thank you,\n${need(v, "yourName")}`,
      ]),
    }),
  },
];

export const EXAMPLE_VALUES: Values = {
  yourName: "Aisha Rahman",
  yourLine: "a final-year computer science student at NUS",
  theirName: "Priya",
  company: "Kestrel Labs",
  role: "Junior Frontend Developer",
  jobLink: "job ID 48213",
  connection: "We were both in the NUS Hackers society, a few years apart",
  fit: "I've built two React apps, one with a full accessibility audit",
  school: "NUS",
  specific: "your talk on design systems at JSConf Asia",
  question: "how your team decides what goes into the design system",
  proof: "my accessibility fixes raised our student app's Lighthouse score from 62 to 96",
  topic: "how your team runs its graduate programme",
  advice: "to lead my resume with the capstone project",
  nextStep: "apply for the graduate programme before the 15 January deadline",
  appliedOn: "on 3 December",
};

/** Fields this template needs that are still empty. */
export function missingFields(t: Template, v: Values): FieldKey[] {
  return t.fields.filter((f) => !f.optional && !(v[f.key] ?? "").trim()).map((f) => f.key);
}
