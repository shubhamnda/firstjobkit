"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, FileUp, Plus, RotateCcw, ShieldCheck } from "lucide-react";
import { classifyText, readAsDataUrl, sendHandoff, type HandoffTarget, type TextKind } from "@/lib/handoff";
import s from "./home.module.css";

interface Action {
  label: string;
  target?: HandoffTarget;
  href: string;
}

const ALL: Record<string, Action> = {
  decode: { label: "Decode the job post", target: "job-decoder", href: "/tools/job-decoder/" },
  matchJob: { label: "Match it with your resume", target: "ats-checker:job", href: "/tools/ats-checker/" },
  matchResume: { label: "Match it with a job post", target: "ats-checker:resume", href: "/tools/ats-checker/" },
  bullets: { label: "Check the bullet points", target: "bullet-checker", href: "/tools/bullet-checker/" },
  scam: { label: "Check it for scam signs", target: "scam-checker", href: "/tools/scam-checker/" },
  offer: { label: "Check the offer letter", target: "offer-letter-check", href: "/tools/offer-letter-check/" },
  pay: { label: "Work out take-home pay", href: "/tools/take-home-pay/" },
  builder: { label: "Rebuild it in the resume builder", href: "/tools/resume-builder/" },
  pdf: { label: "See what an ATS reads", target: "pdf-ats-test", href: "/tools/pdf-ats-test/" },
};

const FOR_KIND: Record<TextKind, { title: string; actions: Action[] }> = {
  job: { title: "Looks like a job post", actions: [ALL.decode, ALL.matchJob, ALL.scam] },
  resume: { title: "Looks like a resume", actions: [ALL.matchResume, ALL.bullets, ALL.builder] },
  offer: { title: "Looks like an offer letter", actions: [ALL.offer, ALL.pay, ALL.scam] },
  scam: { title: "Looks like a recruiter message", actions: [ALL.scam, ALL.decode] },
  bullets: { title: "Looks like resume bullet points", actions: [ALL.bullets, ALL.matchResume] },
};

const KINDS = ["Resume PDF", "Word .docx", "Job post", "Offer letter", "Recruiter message", "Resume bullets"];
const MAX_FILE = 3 * 1024 * 1024;

type State =
  | { phase: "idle" }
  | { phase: "typing" }
  | { phase: "text"; text: string; kind: TextKind | null }
  | { phase: "file"; file: File }
  | { phase: "error"; msg: string };

export function UniversalDrop() {
  const router = useRouter();
  const [state, setState] = useState<State>({ phase: "idle" });
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const typeRef = useRef<HTMLTextAreaElement>(null);

  const takeText = (text: string) => {
    const t = text.trim();
    if (t.length < 20) return setState({ phase: "error", msg: "That is too short to check. Paste the whole post, letter or message." });
    setState({ phase: "text", text: t, kind: classifyText(t)[0]?.kind ?? null });
  };

  const takeFile = async (file: File) => {
    const name = file.name.toLowerCase();
    if (file.type === "application/pdf" || name.endsWith(".pdf") || name.endsWith(".docx")) {
      if (file.size > MAX_FILE) return setState({ phase: "error", msg: "This file is over 3 MB. Open the PDF readability test and choose it there." });
      return setState({ phase: "file", file });
    }
    if (file.type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md")) return takeText(await file.text());
    if (file.type.startsWith("image/")) return setState({ phase: "error", msg: "Pictures cannot be read here. Paste the text, or drop the PDF." });
    setState({ phase: "error", msg: `“${file.name}” is not a PDF, Word or text file.` });
  };

  // paste anywhere on the home page (outside a text field)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable)) return;
      const file = e.clipboardData?.files?.[0];
      if (file) {
        e.preventDefault();
        void takeFile(file);
        return;
      }
      const text = e.clipboardData?.getData("text/plain");
      if (text) {
        e.preventDefault();
        takeText(text);
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  });

  const pasteButton = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) return takeText(text);
    } catch {
      /* permission refused: fall back to a box */
    }
    setState({ phase: "typing" });
    requestAnimationFrame(() => typeRef.current?.focus());
  };

  const go = async (a: Action) => {
    if (!a.target) return router.push(a.href);
    setBusy(true);
    let ok = false;
    if (state.phase === "text") ok = sendHandoff({ target: a.target, text: state.text });
    if (state.phase === "file") {
      try {
        ok = sendHandoff({ target: a.target, file: { name: state.file.name, type: state.file.type || "application/pdf", dataUrl: await readAsDataUrl(state.file) } });
      } catch {
        ok = false;
      }
    }
    setBusy(false);
    if (!ok) return setState({ phase: "error", msg: "This browser would not hold the file for the next page. Open the tool and choose the file there." });
    router.push(a.href);
  };

  const reset = () => setState({ phase: "idle" });
  const actions: Action[] =
    state.phase === "file"
      ? [ALL.pdf, ALL.builder]
      : state.phase === "text"
        ? state.kind
          ? FOR_KIND[state.kind].actions
          : [ALL.decode, ALL.matchResume, ALL.scam, ALL.offer, ALL.bullets]
        : [];
  const others = state.phase === "text" ? Object.values(ALL).filter((a) => a.target && a.target !== "pdf-ats-test" && !actions.includes(a)) : [];

  return (
    <div
      className={s.drop}
      data-over={over || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) void takeFile(f);
        else {
          const t = e.dataTransfer.getData("text/plain");
          if (t) takeText(t);
        }
      }}
    >
      <span className={s.tape} aria-hidden="true" />
      <span className={`hand ${s.dropNote}`} aria-hidden="true">universal drop!</span>

      {(state.phase === "idle" || state.phase === "error" || state.phase === "typing") && (
        <>
          <span className={s.plus} aria-hidden="true">
            <Plus size={30} strokeWidth={2.4} />
          </span>
          <h2 className={s.dropTitle}>Drop anything</h2>
          <p className={s.dropSub}>Your resume, a job post, an offer letter or a recruiter’s message. We’ll work out what it is.</p>
          <ul className={s.kinds} aria-label="What you can drop">
            {KINDS.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
          {state.phase === "typing" && (
            <div className={s.typeBox}>
              <label htmlFor="drop-text" className="sr-only">Paste or type the text</label>
              <textarea id="drop-text" ref={typeRef} className="textarea" rows={5} placeholder="Paste the text here (Ctrl V or ⌘ V)" onPaste={(e) => {
                const t = e.clipboardData.getData("text/plain");
                if (t) {
                  e.preventDefault();
                  takeText(t);
                }
              }} />
              <button type="button" className={`btn ${s.btnInk}`} onClick={() => takeText(typeRef.current?.value ?? "")}>
                Check this text
              </button>
            </div>
          )}
          {state.phase === "error" && <p className={s.dropError} role="alert">{state.msg}</p>}
          <div className={s.dropActions}>
            <button type="button" className={`btn ${s.btnInk}`} onClick={() => fileRef.current?.click()}>
              <FileUp size={18} aria-hidden="true" /> Choose file
            </button>
            <button type="button" className={`btn ${s.btnLine}`} onClick={pasteButton}>
              <ClipboardPaste size={18} aria-hidden="true" /> Paste <kbd className={s.kbd}>Ctrl</kbd>
              <kbd className={s.kbd}>V</kbd>
            </button>
            <input
              ref={fileRef}
              type="file"
              hidden
              aria-label="Choose a resume or job post file"
              accept=".pdf,.docx,.txt,.md,application/pdf,text/plain"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void takeFile(f);
              }}
            />
          </div>
        </>
      )}

      {(state.phase === "text" || state.phase === "file") && (
        <div className={s.result} aria-live="polite">
          <p className={s.resultKicker}>{state.phase === "file" ? state.file.name : `${state.text.split(/\s+/).length} words`}</p>
          <h2 className={s.dropTitle}>
            {state.phase === "file" ? "Looks like a resume" : state.kind ? FOR_KIND[state.kind].title : "Pick what to do with it"}
          </h2>
          {state.phase === "text" && <p className={s.preview}>{state.text.slice(0, 180)}{state.text.length > 180 ? "…" : ""}</p>}
          <div className={s.resultActions}>
            {actions.map((a, i) => (
              <button key={a.label} type="button" disabled={busy} className={`btn ${i === 0 ? s.btnInk : s.btnLine}`} onClick={() => void go(a)}>
                {a.label}
              </button>
            ))}
          </div>
          {others.length > 0 && (
            <p className={s.others}>
              Not right?{" "}
              {others.map((a, i) => (
                <span key={a.label}>
                  <button type="button" className={s.textBtn} onClick={() => void go(a)}>{a.label.toLowerCase()}</button>
                  {i < others.length - 1 ? " · " : ""}
                </span>
              ))}
            </p>
          )}
          <button type="button" className={s.textBtn} onClick={reset}>
            <RotateCcw size={15} aria-hidden="true" /> Start over
          </button>
        </div>
      )}

      <p className={s.dropSafe}>
        <ShieldCheck size={16} aria-hidden="true" /> Nothing leaves this device. <Link href="/privacy/">How we know</Link>
      </p>
    </div>
  );
}
