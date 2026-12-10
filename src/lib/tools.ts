/**
 * The tool registry. Every tool page lives at /tools/<slug>/ and is listed here once.
 * The tools index, the nav, the home page and "related tools" all read from this list.
 */
export type ToolGroup = "resume" | "market" | "apply" | "track" | "interview" | "offer" | "safety";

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
  { id: "market", name: "Job market", line: "See which skills jobs ask for, who is hiring and how old a posting is, from today's listings." },
  { id: "apply", name: "Applications", line: "Write cover letters, referral requests and follow-ups that get answers." },
  { id: "track", name: "Tracking", line: "Keep every application, deadline and reply in one place." },
  { id: "interview", name: "Interviews", line: "Practise answers, prepare stories and know what to ask." },
  { id: "offer", name: "Offers and pay", line: "Understand an offer, your take-home pay, what to negotiate and how to reply or resign." },
  { id: "safety", name: "Safety", line: "Spot fake jobs and risky clauses before you share anything." },
];

export const TOOLS: Tool[] = [
  // resume
  { slug: "resume-builder", name: "Resume builder", summary: "Build a one-page, ATS-safe resume and download it as a PDF.", group: "resume", keywords: ["cv", "pdf", "template", "ats"] },
  { slug: "ats-checker", name: "ATS score checker", summary: "Score your resume against a job post and see the missing keywords.", group: "resume", keywords: ["ats", "ats score", "resume score", "keywords", "job description", "match"] },
  { slug: "pdf-ats-test", name: "PDF readability test", summary: "See exactly what an applicant tracking system reads from your PDF.", group: "resume", keywords: ["ats", "parse", "pdf", "columns"] },
  { slug: "bullet-checker", name: "Bullet point checker", summary: "Score each resume bullet for action, numbers and length.", group: "resume", keywords: ["achievements", "action verbs", "metrics"] },
  { slug: "job-decoder", name: "Job post decoder", summary: "Split a job post into must-haves, nice-to-haves and red flags.", group: "resume", keywords: ["job description", "requirements", "years of experience"] },
  { slug: "jd-keywords", name: "Keywords across job posts", summary: "Paste several job posts and see the keywords they share.", group: "resume", keywords: ["keywords", "job description", "tailor", "ats", "compare"] },
  // market
  { slug: "skills-in-demand", name: "Skills in demand", summary: "See which skills today's job posts ask for, by role and level.", group: "market", keywords: ["skills", "trends", "what to learn", "roles", "demand"] },
  { slug: "company-hiring", name: "Company hiring check", summary: "See how many roles a company has open, where and at what level.", group: "market", keywords: ["company", "openings", "hiring", "careers", "vacancies"] },
  // apply
  { slug: "cover-letter", name: "Cover letter writer", summary: "Write a short, specific cover letter from a proven structure.", group: "apply", keywords: ["letter", "application", "template"] },
  { slug: "outreach-messages", name: "Referral and cold messages", summary: "Write referral requests, recruiter notes and alumni messages.", group: "apply", keywords: ["referral", "linkedin", "cold email", "networking", "alumni"] },
  { slug: "follow-up", name: "Follow-up planner", summary: "Know when to follow up and get the email ready to send.", group: "apply", keywords: ["email", "reminder", "after interview"] },
  { slug: "answer-bank", name: "Application answer bank", summary: "Draft and save answers to the questions every form asks.", group: "apply", keywords: ["why this company", "application questions", "form"] },
  { slug: "email-pattern", name: "Recruiter email guesser", summary: "List the likely work email formats for a name and company.", group: "apply", keywords: ["email", "recruiter", "cold email", "hiring manager", "format"] },
  { slug: "github-readme", name: "GitHub profile README", summary: "Build a clean profile README for your GitHub page.", group: "apply", keywords: ["github", "portfolio", "readme", "developer", "projects"] },
  { slug: "linkedin-headline", name: "LinkedIn headline and summary", summary: "Write a clear headline and About section for your profile.", group: "apply", keywords: ["linkedin", "profile", "about", "headline"] },
  // track
  { slug: "tracker", name: "Application tracker", summary: "Track applications on a board, with stages, dates and notes.", group: "track", keywords: ["kanban", "pipeline", "spreadsheet", "status"] },
  // interview
  { slug: "interview-questions", name: "Interview question bank", summary: "Practise common questions by role, with what a good answer covers.", group: "interview", keywords: ["behavioral", "technical", "hr", "practice"] },
  { slug: "star-stories", name: "STAR story builder", summary: "Turn your experiences into short Situation, Task, Action, Result stories.", group: "interview", keywords: ["behavioral", "star method", "examples"] },
  { slug: "mock-interview", name: "Mock interview timer", summary: "Answer random questions against the clock, out loud.", group: "interview", keywords: ["practice", "timer", "speaking"] },
  { slug: "tell-me-about-yourself", name: "Tell me about yourself", summary: "Build a 60-second answer to the first interview question.", group: "interview", keywords: ["introduce yourself", "elevator pitch", "self introduction", "hr round"] },
  { slug: "aptitude-practice", name: "Aptitude test practice", summary: "Practise timed quant, logical and verbal questions for online tests.", group: "interview", keywords: ["aptitude", "quant", "reasoning", "placement", "online test", "verbal"] },
  { slug: "questions-to-ask", name: "Questions to ask the interviewer", summary: "Pick good questions for the end of every interview round.", group: "interview", keywords: ["end of interview", "reverse questions"] },
  // offer
  { slug: "take-home-pay", name: "Take-home pay calculator", summary: "Estimate monthly pay after tax in eight countries.", group: "offer", keywords: ["salary", "tax", "ctc", "in-hand", "net pay"] },
  { slug: "offer-compare", name: "Offer comparison", summary: "Compare two or three offers side by side, beyond the headline number.", group: "offer", keywords: ["ctc", "benefits", "bonus", "equity"] },
  { slug: "salary-converter", name: "Salary converter", summary: "Convert hourly, monthly and yearly pay, and stipends.", group: "offer", keywords: ["hourly", "annual", "stipend", "internship pay"] },
  { slug: "salary-hike-calculator", name: "Salary hike calculator", summary: "See your new CTC, hike percentage and in-hand pay after a raise.", group: "offer", keywords: ["hike", "increment", "appraisal", "raise", "job switch", "ctc"] },
  { slug: "gratuity-calculator", name: "Gratuity calculator", summary: "Work out your gratuity and whether you qualify for it yet.", group: "offer", keywords: ["gratuity", "15/26", "five years", "full and final", "retirement"] },
  { slug: "pf-calculator", name: "PF calculator", summary: "Work out your monthly PF and your balance at retirement.", group: "offer", keywords: ["pf", "epf", "provident fund", "eps", "pension", "uan"] },
  { slug: "negotiation-script", name: "Negotiation script", summary: "Get a polite script to ask for a better offer.", group: "offer", keywords: ["negotiate", "counter offer", "salary"] },
  { slug: "offer-reply", name: "Offer reply emails", summary: "Accept, decline or ask for more time on an offer, politely.", group: "offer", keywords: ["accept offer", "decline offer", "email", "extension", "deadline"] },
  { slug: "resignation-letter", name: "Resignation letter and notice", summary: "Write a resignation letter and work out your last working day.", group: "offer", keywords: ["resign", "notice period", "last working day", "buyout", "relieving"] },
  { slug: "joining-documents", name: "Joining documents checklist", summary: "List the documents a new employer will ask for, by country.", group: "offer", keywords: ["documents", "background verification", "onboarding", "relieving letter", "payslips"] },
  // safety
  { slug: "scam-checker", name: "Job scam checker", summary: "Check a job message or post for common scam signs.", group: "safety", keywords: ["fake job", "fraud", "fee", "whatsapp"] },
  { slug: "offer-letter-check", name: "Offer letter check", summary: "Flag bonds, fees, notice periods and risky clauses in an offer.", group: "safety", keywords: ["bond", "contract", "non-compete", "clauses"] },
  { slug: "ghost-job-checker", name: "Ghost job checker", summary: "See how long a job has been listed and spot ghost job signs.", group: "safety", keywords: ["ghost job", "stale", "old posting", "reposted", "still open"] },
];

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
export const toolsInGroup = (g: ToolGroup) => TOOLS.filter((t) => t.group === g);
