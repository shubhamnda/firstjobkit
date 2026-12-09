/**
 * Aptitude practice: question types and the helpers the question bank is written with.
 * Every question in the bank is original.
 */

export type Section = "quant" | "logical" | "verbal";
export type Difficulty = "easy" | "medium" | "hard";

export type TopicId =
  // quantitative
  | "percentages"
  | "profit-loss"
  | "ratios"
  | "time-work"
  | "speed-distance"
  | "interest"
  | "averages"
  | "number-series"
  | "probability"
  | "data-interpretation"
  // logical reasoning
  | "letter-series"
  | "coding-decoding"
  | "blood-relations"
  | "directions"
  | "syllogisms"
  | "seating"
  | "odd-one-out"
  // verbal
  | "synonyms"
  | "antonyms"
  | "error-spotting"
  | "sentence-completion"
  | "reading-comprehension";

export interface DataTable {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}

export type Options = [string, string, string, string];

export interface Question {
  id: string;
  section: Section;
  topic: TopicId;
  difficulty: Difficulty;
  text: string;
  options: Options;
  /** index of the correct option, 0 to 3 */
  answer: 0 | 1 | 2 | 3;
  /** a short worked explanation */
  explanation: string;
  /** data interpretation: the table the question reads from */
  table?: DataTable;
  /** reading comprehension: the passage */
  passage?: string;
}

export const SECTIONS: { id: Section; name: string }[] = [
  { id: "quant", name: "Quantitative" },
  { id: "logical", name: "Logical reasoning" },
  { id: "verbal", name: "Verbal" },
];

export const TOPICS: { id: TopicId; name: string; section: Section }[] = [
  { id: "percentages", name: "Percentages", section: "quant" },
  { id: "profit-loss", name: "Profit and loss", section: "quant" },
  { id: "ratios", name: "Ratio and proportion", section: "quant" },
  { id: "time-work", name: "Time and work", section: "quant" },
  { id: "speed-distance", name: "Speed, time and distance", section: "quant" },
  { id: "interest", name: "Simple and compound interest", section: "quant" },
  { id: "averages", name: "Averages", section: "quant" },
  { id: "number-series", name: "Number series", section: "quant" },
  { id: "probability", name: "Probability", section: "quant" },
  { id: "data-interpretation", name: "Data interpretation", section: "quant" },
  { id: "letter-series", name: "Letter series", section: "logical" },
  { id: "coding-decoding", name: "Coding and decoding", section: "logical" },
  { id: "blood-relations", name: "Blood relations", section: "logical" },
  { id: "directions", name: "Directions", section: "logical" },
  { id: "syllogisms", name: "Syllogisms", section: "logical" },
  { id: "seating", name: "Seating and ranking", section: "logical" },
  { id: "odd-one-out", name: "Odd one out", section: "logical" },
  { id: "synonyms", name: "Synonyms", section: "verbal" },
  { id: "antonyms", name: "Antonyms", section: "verbal" },
  { id: "error-spotting", name: "Error spotting", section: "verbal" },
  { id: "sentence-completion", name: "Sentence completion", section: "verbal" },
  { id: "reading-comprehension", name: "Reading comprehension", section: "verbal" },
];

export const topicName = (id: TopicId) => TOPICS.find((t) => t.id === id)?.name ?? id;
export const sectionName = (id: Section) => SECTIONS.find((s) => s.id === id)?.name ?? id;
export const sectionOf = (id: TopicId): Section => TOPICS.find((t) => t.id === id)!.section;

type Base = Omit<Question, "options" | "answer" | "section">;

/** Small stable hash of a string (FNV-1a), used to place the correct option. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * A question written with the correct option first. The correct option is moved to a position
 * picked from the id, so answers are spread over 1 to 4 without anyone placing them by hand.
 */
export function mc(base: Base, correct: string, wrong: [string, string, string]): Question {
  const at = (hashString(base.id) % 4) as 0 | 1 | 2 | 3;
  const options = [...wrong];
  options.splice(at, 0, correct);
  return { ...base, section: sectionOf(base.topic), options: options as Options, answer: at };
}

/** A question whose options keep a fixed order (sentence parts, "Only I follows", ...). */
export function fixed(base: Base, options: Options, answer: 0 | 1 | 2 | 3): Question {
  return { ...base, section: sectionOf(base.topic), options, answer };
}
