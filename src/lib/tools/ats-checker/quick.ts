import { splitResume } from "@/lib/text";
import { checkBullet, type BulletResult } from "@/lib/tools/bullet-checker/check";
import { hygiene, type HygieneCheck } from "./analyze";

/**
 * A resume check without a job post: contact details, plain section headings, length, and how
 * strong the bullets under Experience and Projects are. The full match needs a job post.
 */
export interface QuickScan {
  score: number;
  checks: HygieneCheck[];
  bullets: { count: number; withNumber: number; average: number; weakest: BulletResult[] };
}

const BULLET_START = /^\s*[-•*▪◦‣–·]\s*/;

export function quickScan(resume: string): QuickScan {
  const sections = splitResume(resume);
  const checks = hygiene(resume, sections.map((s) => s.kind));
  const lines = sections
    .filter((s) => s.kind === "experience" || s.kind === "projects")
    .flatMap((s) => s.lines.map((l) => l.text))
    .filter((t) => BULLET_START.test(t) || t.trim().split(/\s+/).length >= 6)
    .map((t) => t.replace(BULLET_START, "").trim())
    .filter(Boolean);
  const results = lines.map((t) => checkBullet(t, "past"));
  const average = results.length ? Math.round(results.reduce((a, r) => a + r.score, 0) / results.length) : 0;
  const withNumber = results.filter((r) => r.checks.some((c) => c.id === "number" && c.status === "ok")).length;
  const weakest = [...results].sort((a, b) => a.score - b.score).filter((r) => r.score < 70).slice(0, 3);
  // checks are 60% of the score (links are not scored), bullets 40%
  const scored = checks.filter((c) => c.id !== "links");
  const checkPart = scored.length ? (scored.filter((c) => c.ok).length / scored.length) * 60 : 0;
  const bulletPart = results.length ? (average / 100) * 40 : 0;
  return { score: Math.round(checkPart + bulletPart), checks, bullets: { count: results.length, withNumber, average, weakest } };
}
