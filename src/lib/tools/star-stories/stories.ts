/** STAR stories: types, section guidance, word counts and the speaking-time estimate. No React. */

export type Competency =
  | "teamwork"
  | "leadership"
  | "conflict"
  | "failure"
  | "initiative"
  | "problem-solving"
  | "communication"
  | "deadline";

export const COMPETENCIES: { id: Competency; name: string; question: string }[] = [
  { id: "teamwork", name: "Teamwork", question: "Tell me about a time you worked in a team to reach a goal." },
  { id: "leadership", name: "Leadership", question: "Tell me about a time you led others, with or without a title." },
  { id: "conflict", name: "Conflict", question: "Describe a disagreement with someone and how you handled it." },
  { id: "failure", name: "Failure", question: "Tell me about a time you failed or made a mistake." },
  { id: "initiative", name: "Initiative", question: "Describe a time you acted without being asked." },
  { id: "problem-solving", name: "Problem solving", question: "Tell me about a difficult problem you solved." },
  { id: "communication", name: "Communication", question: "Describe a time you explained something complex or persuaded someone." },
  { id: "deadline", name: "Deadline pressure", question: "Tell me about a time you worked under a tight deadline." },
];

export type SectionKey = "situation" | "task" | "action" | "result" | "reflection";

export interface Story {
  id: string;
  title: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  reflection: string;
  competencies: Competency[];
  updatedAt: number;
}

export interface SectionGuide {
  key: SectionKey;
  name: string;
  hint: string;
  prompts: string[];
  /** a comfortable word range for the spoken answer */
  min: number;
  max: number;
}

export const SECTIONS: SectionGuide[] = [
  {
    key: "situation",
    name: "Situation",
    hint: "Set the scene in one or two sentences: where, when and who.",
    prompts: ["Where were you and what was your role?", "Why did it matter?"],
    min: 20,
    max: 50,
  },
  {
    key: "task",
    name: "Task",
    hint: "What you were responsible for, and what made it hard.",
    prompts: ["What were you asked to do, or what did you decide to do?", "What was the obstacle?"],
    min: 12,
    max: 35,
  },
  {
    key: "action",
    name: "Action",
    hint: "What you did, step by step. Say \"I\", not only \"we\". This is the longest part.",
    prompts: ["What did you do first?", "Which decision mattered most, and why?", "Who did you involve, and how?"],
    min: 60,
    max: 120,
  },
  {
    key: "result",
    name: "Result",
    hint: "What changed because of what you did. Add a number if you can.",
    prompts: ["What was the outcome?", "Can you measure it: time, money, grade, users, feedback?"],
    min: 20,
    max: 50,
  },
  {
    key: "reflection",
    name: "Reflection",
    hint: "One or two sentences on what you learned or would do differently.",
    prompts: ["What did you learn?", "What do you do differently now?"],
    min: 10,
    max: 35,
  },
];

/** Speaking speed used for estimates: about 140 words a minute is a calm interview pace. */
export const WPM = 140;
export const TARGET_SECONDS = { min: 60, max: 90 } as const;

export function countWords(text: string): number {
  const m = text.trim().match(/[A-Za-z0-9À-ɏऀ-ॿ'’-]+/g);
  return m ? m.length : 0;
}

export function speakingText(s: Story): string {
  return [s.situation, s.task, s.action, s.result, s.reflection]
    .map((p) => p.trim())
    .filter(Boolean)
    .join("\n\n");
}

export function secondsFor(words: number): number {
  return Math.round((words / WPM) * 60);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

export type LengthState = "empty" | "short" | "good" | "long";

export function lengthState(seconds: number): LengthState {
  if (seconds === 0) return "empty";
  if (seconds < TARGET_SECONDS.min) return "short";
  if (seconds > TARGET_SECONDS.max) return "long";
  return "good";
}

export function sectionState(words: number, g: SectionGuide): LengthState {
  if (words === 0) return "empty";
  if (words < g.min) return "short";
  if (words > g.max) return "long";
  return "good";
}

/** Gentle, rule-based nudges about a story. */
export function storyNudges(s: Story): string[] {
  const out: string[] = [];
  const action = s.action.toLowerCase();
  const we = (action.match(/\bwe\b|\bour\b|\bus\b/g) ?? []).length;
  const i = (action.match(/\bi\b|\bmy\b|\bme\b/g) ?? []).length;
  if (countWords(s.action) >= 15 && we > i) {
    out.push("The action says \"we\" more than \"I\". Make clear what you did yourself.");
  }
  if (countWords(s.result) > 0 && !/\d/.test(s.result)) {
    out.push("The result has no number. If you can, add one: time saved, people reached, a grade, a score.");
  }
  const total = countWords(speakingText(s));
  const sit = countWords(s.situation) + countWords(s.task);
  if (total > 40 && sit > countWords(s.action)) {
    out.push("The set-up is longer than the action. Trim the situation and task, and spend the time on what you did.");
  }
  if (!s.competencies.length && total > 0) {
    out.push("Tag the competencies this story shows, so you can see your coverage.");
  }
  return out;
}

export function newStory(id: string, competencies: Competency[] = []): Story {
  return { id, title: "", situation: "", task: "", action: "", result: "", reflection: "", competencies, updatedAt: Date.now() };
}

export function competencyName(id: Competency): string {
  return COMPETENCIES.find((c) => c.id === id)?.name ?? id;
}

export function storyToText(s: Story): string {
  const words = countWords(speakingText(s));
  return [
    s.title.trim() || "Untitled story",
    s.competencies.length ? `Competencies: ${s.competencies.map(competencyName).join(", ")}` : "",
    `About ${words} words, ${formatDuration(secondsFor(words))} at ${WPM} words a minute`,
    "",
    ...SECTIONS.flatMap((g) => (s[g.key].trim() ? [`${g.name}: ${s[g.key].trim()}`, ""] : [])),
  ]
    .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
    .join("\n")
    .trim();
}

const COMPETENCY_IDS = new Set<string>(COMPETENCIES.map((c) => c.id));

/** Validate an imported backup. Returns the stories it could read. */
export function parseBackup(json: string): Story[] {
  const data: unknown = JSON.parse(json);
  const list = Array.isArray(data) ? data : (data as { stories?: unknown })?.stories;
  if (!Array.isArray(list)) throw new Error("No stories found in this file.");
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  return list
    .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
    .map((x, i) => ({
      id: str(x.id) || `import-${i}-${Math.random().toString(36).slice(2, 8)}`,
      title: str(x.title),
      situation: str(x.situation),
      task: str(x.task),
      action: str(x.action),
      result: str(x.result),
      reflection: str(x.reflection),
      competencies: Array.isArray(x.competencies)
        ? (x.competencies.filter((c) => typeof c === "string" && COMPETENCY_IDS.has(c)) as Competency[])
        : [],
      updatedAt: typeof x.updatedAt === "number" ? x.updatedAt : Date.now(),
    }));
}

export const EXAMPLE_STORY: Omit<Story, "id" | "updatedAt"> = {
  title: "Rescued a group project after a teammate dropped out",
  situation:
    "In my second year, I was one of four students building a budgeting app for a software engineering module. Three weeks before the deadline, one teammate withdrew from the course.",
  task:
    "His part, the login and data storage, was unfinished, and the app could not be demonstrated without it.",
  action:
    "I called a short meeting the same day and listed everything left, with an honest estimate for each task. I suggested we drop two nice-to-have features so the core app would work, and the others agreed. I took over the storage code because I had used the same database in a lab before, and I paired with a teammate on login for two evenings so she could finish it on her own. I also emailed our tutor to explain the change in scope before the demo, so it would not come as a surprise.",
  result:
    "We demonstrated a working app on time and received 72 percent, one of the higher marks in the class. The tutor said our scope decision was the right call.",
  reflection:
    "I learned to cut scope early and say so openly. I now check in on teammates' progress in week one, not week eight.",
  competencies: ["teamwork", "deadline", "problem-solving"],
};
