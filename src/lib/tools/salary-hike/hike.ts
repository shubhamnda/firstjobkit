/** Salary hike arithmetic: a new salary from a hike %, and the hike % between two salaries. */

export function applyHike(current: number, pct: number): number {
  return Math.max(0, current) * (1 + pct / 100);
}

export function hikePct(current: number, next: number): number {
  if (!(current > 0)) return 0;
  return ((next - current) / current) * 100;
}

/** a CTC entered either as rupees or as LPA (numbers under 1,000 are read as lakh) */
export function toRupees(n: number): number {
  return n > 0 && n < 1_000 ? n * 100_000 : Math.max(0, n);
}
