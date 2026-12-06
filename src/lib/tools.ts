/**
 * The tool registry. Every tool page lives at /tools/<slug>/ and is listed here once.
 * The tools index, the nav, the home page and "related tools" all read from this list.
 */
export type ToolGroup = "resume" | "apply" | "track" | "interview" | "offer" | "safety";

export interface Tool {
  slug: string;
  name: string;
  /** one line, a verb and what you get, 12 words at most */
  summary: string;
  group: ToolGroup;
  /** search keywords for the tools index */
  keywords: string[];
}

export const GROUPS: { id: ToolGroup; name: string; line: string }[] = [
  { id: "resume", name: "Resume", line: "Write a resume that people and applicant tracking systems can read." },
  { id: "apply", name: "Applications", line: "Write cover letters, referral requests and follow-ups that get answers." },
  { id: "track", name: "Tracking", line: "Keep every application, deadline and reply in one place." },
  { id: "interview", name: "Interviews", line: "Practise answers, prepare stories and know what to ask." },
  { id: "offer", name: "Offers and pay", line: "Understand an offer, your take-home pay and what to negotiate." },
  { id: "safety", name: "Safety", line: "Spot fake jobs and risky clauses before you share anything." },
];

export const TOOLS: Tool[] = [
  // resume
  { slug: "resume-builder", name: "Resume builder", summary: "Build a one-page, ATS-safe resume and download it as a PDF.", group: "resume", keywords: ["cv", "pdf", "template", "ats"] },
  { slug: "ats-checker", name: "Resume and job match", summary: "Compare your resume with a job post and see missing keywords.", group: "resume", keywords: ["ats", "keywords", "score", "job description", "match"] },
  { slug: "pdf-ats-test", name: "PDF readability test", summary: "See exactly what an applicant tracking system reads from your PDF.", group: "resume", keywords: ["ats", "parse", "pdf", "columns"] },
  { slug: "bullet-checker", name: "Bullet point checker", summary: "Score each resume bullet for action, numbers and length.", group: "resume", keywords: ["achievements", "action verbs", "metrics"] },
  { slug: "job-decoder", name: "Job post decoder", summary: "Split a job post into must-haves, nice-to-haves and red flags.", group: "resume", keywords: ["job description", "requirements", "years of experience"] },
  // apply
  { slug: "cover-letter", name: "Cover letter writer", summary: "Write a short, specific cover letter from a proven structure.", group: "apply", keywords: ["letter", "application", "template"] },
  { slug: "outreach-messages", name: "Referral and cold messages", summary: "Write referral requests, recruiter notes and alumni messages.", group: "apply", keywords: ["referral", "linkedin", "cold email", "networking", "alumni"] },
  { slug: "follow-up", name: "Follow-up planner", summary: "Know when to follow up and get the email ready to send.", group: "apply", keywords: ["email", "reminder", "after interview"] },
  { slug: "answer-bank", name: "Application answer bank", summary: "Draft and save answers to the questions every form asks.", group: "apply", keywords: ["why this company", "application questions", "form"] },
  { slug: "linkedin-headline", name: "LinkedIn headline and summary", summary: "Write a clear headline and About section for your profile.", group: "apply", keywords: ["linkedin", "profile", "about", "headline"] },
  // track
  { slug: "tracker", name: "Application tracker", summary: "Track applications on a board, with stages, dates and notes.", group: "track", keywords: ["kanban", "pipeline", "spreadsheet", "status"] },
  // interview
  { slug: "interview-questions", name: "Interview question bank", summary: "Practise common questions by role, with what a good answer covers.", group: "interview", keywords: ["behavioral", "technical", "hr", "practice"] },
  { slug: "star-stories", name: "STAR story builder", summary: "Turn your experiences into short Situation, Task, Action, Result stories.", group: "interview", keywords: ["behavioral", "star method", "examples"] },
  { slug: "mock-interview", name: "Mock interview timer", summary: "Answer random questions against the clock, out loud.", group: "interview", keywords: ["practice", "timer", "speaking"] },
  { slug: "questions-to-ask", name: "Questions to ask the interviewer", summary: "Pick good questions for the end of every interview round.", group: "interview", keywords: ["end of interview", "reverse questions"] },
  // offer
  { slug: "take-home-pay", name: "Take-home pay calculator", summary: "Estimate monthly pay after tax in eight countries.", group: "offer", keywords: ["salary", "tax", "ctc", "in-hand", "net pay"] },
  { slug: "offer-compare", name: "Offer comparison", summary: "Compare two or three offers side by side, beyond the headline number.", group: "offer", keywords: ["ctc", "benefits", "bonus", "equity"] },
  { slug: "salary-converter", name: "Salary converter", summary: "Convert hourly, monthly and yearly pay, and stipends.", group: "offer", keywords: ["hourly", "annual", "stipend", "internship pay"] },
  { slug: "negotiation-script", name: "Negotiation script", summary: "Get a polite script to ask for a better offer.", group: "offer", keywords: ["negotiate", "counter offer", "salary"] },
  // safety
  { slug: "scam-checker", name: "Job scam checker", summary: "Check a job message or post for common scam signs.", group: "safety", keywords: ["fake job", "fraud", "fee", "whatsapp"] },
  { slug: "offer-letter-check", name: "Offer letter check", summary: "Flag bonds, fees, notice periods and risky clauses in an offer.", group: "safety", keywords: ["bond", "contract", "non-compete", "clauses"] },
];

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
export const toolsInGroup = (g: ToolGroup) => TOOLS.filter((t) => t.group === g);
