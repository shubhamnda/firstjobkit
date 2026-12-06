/** Types for the interview question bank, shared by the question bank and the mock interview. */

export type TrackId =
  | "general"
  | "behavioural"
  | "early-career"
  | "software"
  | "data"
  | "product"
  | "design"
  | "marketing"
  | "sales"
  | "finance"
  | "consulting"
  | "operations"
  | "customer-success";

/** fit: about you and your motivation; role: knowledge of the job; case: a problem worked out loud */
export type QuestionType = "fit" | "behavioural" | "situational" | "role" | "case";

export type Difficulty = 1 | 2 | 3;

export interface Question {
  id: string;
  track: TrackId;
  type: QuestionType;
  difficulty: Difficulty;
  text: string;
  /** what the interviewer is checking */
  checking: string;
  /** what a good answer covers, three or four points */
  covers: string[];
  /** a common mistake */
  mistake: string;
}

/** [type, difficulty, question, checking, covers, mistake]: compact rows for the bank files */
export type RawQuestion = [QuestionType, Difficulty, string, string, string[], string];
