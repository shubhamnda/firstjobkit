/**
 * Shared shapes for the take-home pay calculators. Every country file imports these with
 * `import type` only, so each calculator stays a self-contained module that `node --test
 * --experimental-strip-types` can load without a bundler.
 */

/**
 * tax = income taxes; social = social insurance; saving = retirement money that is still yours
 * (EPF, CPF, pension); loan = student loan repayments.
 */
export type LineKind = "tax" | "social" | "saving" | "loan";

export interface Line {
  label: string;
  amount: number;
  kind: LineKind;
}

export interface Calc {
  /** the gross pay the deductions are taken from (for India: gross salary after the CTC breakdown) */
  gross: number;
  /** deductions, in the order a payslip would show them; zero lines are kept so tests can check them */
  lines: Line[];
  net: number;
  /** short, country-specific notes about this result (for example a band that was not modelled) */
  notes: string[];
}

/** A progressive band table: each row is [upper limit of the band, rate]; the last limit is Infinity. */
export type Bands = ReadonlyArray<readonly [number, number]>;
