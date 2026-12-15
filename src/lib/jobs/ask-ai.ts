import { isEarly } from "./index-format";
import { LEVEL_LABEL, MODE_LABEL } from "./labels";
import type { CompactJob } from "./schema";

/**
 * Ready-written prompts that people take to their own AI assistant. They hold only what the posting
 * shows in public, never anything the person typed or saved on this site.
 */
export type AskTask = "interview" | "resume" | "fit";
export type AskJob = Pick<CompactJob, "t" | "c" | "l" | "u" | "lv" | "w" | "k" | "y">;

/** The links put the prompt in the address; much longer ones are cut or refused by some apps. */
export const MAX_ENCODED = 1900;

export function askTasks(job: AskJob): { id: AskTask; label: string }[] {
  return [
    { id: "interview", label: "Prepare me for the interview" },
    { id: "resume", label: "Tailor my resume" },
    { id: "fit", label: isEarly(job.lv) ? "Is this right for a fresher?" : "Is this job right for me?" },
  ];
}

/** One line, no control characters: titles and places are written by whoever posted the job. */
const line = (x: string, max: number) => {
  const t = x.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

const NEED_POST = "If you cannot open the link, ask me to paste the job description before you start.";

const ASK: Record<AskTask, (job: AskJob) => string> = {
  interview: () =>
    `Help me prepare for an interview for the job above. ${NEED_POST} First list the topics I am most likely to be asked about and why. Then interview me one question at a time, wait for my answer, and tell me what was good and what to improve. Do not invent facts about the company.`,
  resume: () =>
    `Help me tailor my resume to the job above. ${NEED_POST} Then ask me to paste my resume without my phone number, email or address. Show me which requirements my resume already covers and which are missing, and suggest rewrites of my existing bullet points. Use only experience I really have, and ask me when a number or detail is missing.`,
  fit: (job) =>
    `Tell me honestly whether the job above is right for ${isEarly(job.lv) ? "a fresher with little or no full-time experience" : "me"}. ${NEED_POST} Ask me up to four short questions about my education, skills and experience. Then explain what the job really requires, what I could learn quickly, any warning signs in the posting, and whether I should apply.`,
};

export function askPrompt(task: AskTask, job: AskJob): string {
  const build = (skills: boolean, link: boolean, max = 140) =>
    `${[
      "Job details:",
      `- Title: ${line(job.t, max)}`,
      `- Company: ${line(job.c, Math.min(80, max))}`,
      job.l && `- Location: ${line(job.l, Math.min(100, max))}`,
      `- Level: ${LEVEL_LABEL[job.lv]}, ${MODE_LABEL[job.w].toLowerCase()}`,
      (job.y ?? 0) >= 2 && `- The posting asks for ${job.y}+ years of experience`,
      skills && job.k.length > 0 && `- Skills named in the posting: ${line(job.k.join(", "), 160)}`,
      link && `- Posting: ${job.u}`,
    ]
      .filter(Boolean)
      .join("\n")}\n\n${ASK[task](job)}`;
  // a very long posting address or non-Latin text: leave out the optional lines, link last
  for (const [skills, link] of [[true, true], [false, true], [true, false]] as const) {
    const p = build(skills, link);
    if (encodeURIComponent(p).length <= MAX_ENCODED) return p;
  }
  return build(false, false, 30);
}

/** Assistants that open with the prompt filled in. Others (Gemini, Copilot) need Copy prompt. */
export function askTargets(prompt: string): { id: "chatgpt" | "claude"; name: string; href: string }[] {
  const q = encodeURIComponent(prompt);
  return [
    { id: "chatgpt", name: "ChatGPT", href: `https://chatgpt.com/?q=${q}` },
    { id: "claude", name: "Claude", href: `https://claude.ai/new?q=${q}` },
  ];
}
