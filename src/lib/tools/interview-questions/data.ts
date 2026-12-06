/**
 * The interview question bank: original questions with what the interviewer is checking, what a good
 * answer covers and a common mistake. Shared by the question bank and the mock interview timer.
 */
import { BEHAVIOURAL, EARLY_CAREER, GENERAL } from "./bank-core";
import {
  CONSULTING,
  CUSTOMER_SUCCESS,
  DATA,
  DESIGN,
  FINANCE,
  MARKETING,
  OPERATIONS,
  PRODUCT,
  SALES,
  SOFTWARE,
} from "./bank-roles";
import type { Difficulty, Question, QuestionType, RawQuestion, TrackId } from "./types";

export type { Difficulty, Question, QuestionType, TrackId } from "./types";

export interface TrackInfo {
  id: TrackId;
  name: string;
  /** "common" tracks apply to every role; "role" tracks are job families */
  kind: "common" | "role";
}

export const TRACKS: TrackInfo[] = [
  { id: "general", name: "General and HR", kind: "common" },
  { id: "behavioural", name: "Behavioural", kind: "common" },
  { id: "early-career", name: "Internship and first job", kind: "common" },
  { id: "software", name: "Software engineering", kind: "role" },
  { id: "data", name: "Data and analytics", kind: "role" },
  { id: "product", name: "Product management", kind: "role" },
  { id: "design", name: "Design (UX)", kind: "role" },
  { id: "marketing", name: "Marketing", kind: "role" },
  { id: "sales", name: "Sales", kind: "role" },
  { id: "finance", name: "Finance and accounting", kind: "role" },
  { id: "consulting", name: "Consulting and business analysis", kind: "role" },
  { id: "operations", name: "Operations", kind: "role" },
  { id: "customer-success", name: "Customer success", kind: "role" },
];

export const TYPES: { id: QuestionType; name: string }[] = [
  { id: "fit", name: "About you" },
  { id: "behavioural", name: "Behavioural" },
  { id: "situational", name: "Situational" },
  { id: "role", name: "Role knowledge" },
  { id: "case", name: "Case or estimate" },
];

export const DIFFICULTY_NAME: Record<Difficulty, string> = { 1: "Easy", 2: "Medium", 3: "Hard" };

const PREFIX: Record<TrackId, string> = {
  general: "gen",
  behavioural: "beh",
  "early-career": "early",
  software: "swe",
  data: "data",
  product: "pm",
  design: "ux",
  marketing: "mkt",
  sales: "sales",
  finance: "fin",
  consulting: "cons",
  operations: "ops",
  "customer-success": "cs",
};

function build(track: TrackId, rows: RawQuestion[]): Question[] {
  return rows.map(([type, difficulty, text, checking, covers, mistake], i) => ({
    id: `${PREFIX[track]}-${String(i + 1).padStart(2, "0")}`,
    track,
    type,
    difficulty,
    text,
    checking,
    covers,
    mistake,
  }));
}

export const QUESTIONS: Question[] = [
  ...build("general", GENERAL),
  ...build("behavioural", BEHAVIOURAL),
  ...build("early-career", EARLY_CAREER),
  ...build("software", SOFTWARE),
  ...build("data", DATA),
  ...build("product", PRODUCT),
  ...build("design", DESIGN),
  ...build("marketing", MARKETING),
  ...build("sales", SALES),
  ...build("finance", FINANCE),
  ...build("consulting", CONSULTING),
  ...build("operations", OPERATIONS),
  ...build("customer-success", CUSTOMER_SUCCESS),
];

export const trackName = (id: TrackId) => TRACKS.find((t) => t.id === id)?.name ?? id;
export const typeName = (id: QuestionType) => TYPES.find((t) => t.id === id)?.name ?? id;
export const questionById = (id: string) => QUESTIONS.find((q) => q.id === id);

/** Lower-case text used for search: the question, what is checked and the answer points. */
export function searchText(q: Question): string {
  return `${q.text} ${q.checking} ${q.covers.join(" ")} ${q.mistake} ${trackName(q.track)} ${typeName(q.type)}`.toLowerCase();
}

/** Fisher-Yates shuffle into a new array. Call from event handlers, not during render. */
export function shuffle<T>(items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Plain-text version of a question and its guidance, for copy and download. */
export function questionToText(q: Question): string {
  return [
    q.text,
    `${trackName(q.track)} · ${typeName(q.type)} · ${DIFFICULTY_NAME[q.difficulty]}`,
    `What they are checking: ${q.checking}`,
    "A good answer covers:",
    ...q.covers.map((c) => `  - ${c}`),
    `Common mistake: ${q.mistake}`,
  ].join("\n");
}
