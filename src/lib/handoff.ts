"use client";

import { useEffect, useRef } from "react";

/**
 * Hand-off from the home page's "drop anything" box to a tool. The payload goes into this tab's
 * sessionStorage (never a server) and the tool takes it once, on its first render.
 */
export type HandoffTarget =
  | "ats-checker:job"
  | "ats-checker:resume"
  | "job-decoder"
  | "bullet-checker"
  | "scam-checker"
  | "offer-letter-check"
  | "pdf-ats-test";

export interface Handoff {
  target: HandoffTarget;
  text?: string;
  file?: { name: string; type: string; dataUrl: string };
  at: number;
}

const KEY = "firstjobkit:handoff";
const MAX_AGE = 10 * 60 * 1000;

export function sendHandoff(h: Omit<Handoff, "at">): boolean {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...h, at: Date.now() }));
    return true;
  } catch {
    return false; // storage full (a very large file) or blocked
  }
}

function takeHandoff(prefix: string): Handoff | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const h = JSON.parse(raw) as Handoff;
    if (!h.target.startsWith(prefix)) return null;
    sessionStorage.removeItem(KEY);
    return Date.now() - h.at < MAX_AGE ? h : null;
  } catch {
    return null;
  }
}

/** In a tool: receive a hand-off addressed to it (once). */
export function useHandoff(tool: string, receive: (h: Handoff) => void) {
  const ref = useRef(receive);
  useEffect(() => {
    ref.current = receive;
  });
  useEffect(() => {
    const h = takeHandoff(tool);
    if (h) queueMicrotask(() => ref.current(h));
  }, [tool]);
}

export async function handoffFile(h: Handoff): Promise<File | null> {
  if (!h.file) return null;
  const blob = await (await fetch(h.file.dataUrl)).blob();
  return new File([blob], h.file.name, { type: h.file.type });
}

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/* ------------------------------------------------------------ what was pasted? */

export type TextKind = "job" | "resume" | "offer" | "scam" | "bullets";

const count = (re: RegExp, s: string) => (s.match(re) ?? []).length;

/** Scores pasted text for each kind; highest first. Simple word cues, no AI, nothing sent. */
export function classifyText(raw: string): { kind: TextKind; score: number }[] {
  const t = raw.toLowerCase();
  const lines = raw.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const words = t.split(/\s+/).filter(Boolean).length;
  const bulletLines = lines.filter((l) => /^([-•*▪◦·]|\d+[.)])\s+/.test(l)).length;

  const job =
    count(/\b(responsibilities|requirements|qualifications|what you('|’)ll do|about the role|you will|we are looking for|nice to have|preferred|must have|apply|benefits|about us|the role|job description)\b/g, t) * 2 +
    count(/\b(years of experience|bachelor|degree in|equal opportunity|salary range|full[- ]time|internship)\b/g, t);
  const resume =
    count(/^\s*(education|experience|work experience|projects|skills|certifications|achievements|summary|profile)\s*:?\s*$/gim, raw) * 3 +
    count(/\b(gpa|cgpa|b\.?tech|bsc|b\.?s\.?|university|college|linkedin\.com\/in)\b/g, t) +
    (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t) ? 2 : 0) +
    (/(\+?\d[\d\s-]{8,}\d)/.test(t) ? 1 : 0) +
    count(/\b(19|20)\d{2}\s*[-–]\s*((19|20)\d{2}|present)\b/g, t) * 2;
  const offer =
    count(/\b(offer letter|we are pleased to offer|pleased to offer you|appointment letter|letter of offer|employment agreement|terms of employment)\b/g, t) * 4 +
    count(/\b(ctc|annual compensation|joining date|date of joining|probation|notice period|non-compete|service agreement|bond|gross salary|base salary|accept this offer|signature)\b/g, t);
  const scam =
    count(/\b(whatsapp|telegram|registration fee|security deposit|training fee|refundable|pay (a|the) fee|daily payment|earn (rs|₹|\$)|per day|work from home|part[- ]time job|no interview|kindly|selected for|congratulations|gift card|crypto|bitcoin|send (your|the) (aadhaar|pan|bank|passport))\b/g, t) * 2 +
    (/\b(gmail|yahoo|outlook|hotmail)\.com\b/.test(t) ? 1 : 0);
  const bullets = bulletLines >= 2 && words < 400 && resume < 6 && job < 6 ? bulletLines * 2 + 2 : lines.length <= 8 && words < 160 && /^(led|built|created|managed|designed|developed|improved|increased|reduced|analysed|analyzed|worked|helped|responsible)/im.test(raw) ? 5 : 0;

  return (
    [
      { kind: "job", score: job },
      { kind: "resume", score: resume },
      { kind: "offer", score: offer },
      { kind: "scam", score: scam },
      { kind: "bullets", score: bullets },
    ] as { kind: TextKind; score: number }[]
  )
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}
