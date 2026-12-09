/** The whole aptitude question bank, by section. */
import { LOGICAL } from "./bank-logical";
import { QUANT } from "./bank-quant";
import { VERBAL } from "./bank-verbal";
import type { Question } from "./types";

export const BANK: Question[] = [...QUANT, ...LOGICAL, ...VERBAL];

const BY_ID = new Map(BANK.map((q) => [q.id, q]));

export const questionById = (id: string): Question | undefined => BY_ID.get(id);

/** Minimum questions per section the bank promises (checked in the tests). */
export const MIN_PER_SECTION = { quant: 60, logical: 50, verbal: 40 } as const;
