"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { wordCount } from "@/lib/text";
import { analyzeMatch } from "@/lib/tools/ats-checker/analyze";
import { SAMPLE_JOB, SAMPLE_RESUME } from "@/lib/tools/ats-checker/sample";
import { AtsResults } from "./AtsResults";
import { QuickResults } from "./QuickResults";
import { quickScan } from "@/lib/tools/ats-checker/quick";
import s from "./ats-checker.module.css";
import { useHandoff } from "@/lib/handoff";

interface Saved {
  job: string;
  resume: string;
  checked: boolean;
}

const INITIAL: Saved = { job: "", resume: "", checked: false };
const MIN_CHARS = 60;

type PdfState = { status: "idle" | "reading" | "done" | "error"; message: string };

export function AtsChecker() {
  const [data, setData, loaded] = useLocalStorage<Saved>("ats-checker:v1", INITIAL);
  const [error, setError] = useState("");
  const [quick, setQuick] = useState(false);
  const [pdf, setPdf] = useState<PdfState>({ status: "idle", message: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  useHandoff("ats-checker", (h) => {
    if (!h.text) return;
    const field = h.target === "ats-checker:resume" ? "resume" : "job";
    setData((prev) => ({ ...prev, [field]: h.text ?? "", checked: false }));
  });

  const job = useDeferredValue(data.job);
  const resume = useDeferredValue(data.resume);
  const ready = job.trim().length >= MIN_CHARS && resume.trim().length >= MIN_CHARS;
  const result = useMemo(() => (data.checked && ready ? analyzeMatch(job, resume) : null), [data.checked, ready, job, resume]);
  const scan = quick && !result && resume.trim().length >= MIN_CHARS ? quickScan(resume) : null;

  const runQuick = () => {
    if (data.resume.trim().length < MIN_CHARS) {
      setError("Paste your resume text, or upload your resume as a PDF.");
      return;
    }
    setError("");
    setQuick(true);
    update({ checked: false });
    requestAnimationFrame(() => resultsRef.current?.focus());
  };

  const update = (patch: Partial<Saved>) => setData((prev) => ({ ...prev, ...patch }));

  const check = () => {
    if (data.job.trim().length < MIN_CHARS) {
      setError("Paste the full job post first: title, duties and requirements.");
      return;
    }
    if (data.resume.trim().length < MIN_CHARS) {
      setError("Paste your resume text, or upload your resume as a PDF.");
      return;
    }
    setError("");
    update({ checked: true });
    requestAnimationFrame(() => resultsRef.current?.focus());
  };

  const loadExample = () => {
    setData({ job: SAMPLE_JOB, resume: SAMPLE_RESUME, checked: true });
    setError("");
    setPdf({ status: "idle", message: "" });
  };

  const clear = () => {
    setData(INITIAL);
    setQuick(false);
    setError("");
    setPdf({ status: "idle", message: "" });
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setPdf({ status: "error", message: "That file is not a PDF. Upload a PDF, or paste the text of your resume." });
      return;
    }
    setPdf({ status: "reading", message: `Reading ${file.name}…` });
    try {
      const { extractPdfText } = await import("@/lib/tools/ats-checker/pdf");
      const { text, pages } = await extractPdfText(file);
      if (wordCount(text) < 30) {
        setPdf({
          status: "error",
          message: "We found almost no text in this PDF. It may be a scanned image, which many applicant tracking systems cannot read either. Export your resume as a text-based PDF, or paste the text.",
        });
        return;
      }
      update({ resume: text });
      setPdf({
        status: "done",
        message: `Read ${pages} page${pages === 1 ? "" : "s"} from ${file.name}. The box shows the text we read; if lines look jumbled, an applicant tracking system may read them that way too.`,
      });
    } catch (err) {
      setPdf({ status: "error", message: err instanceof Error ? err.message : "This PDF could not be read. Paste the text instead." });
    }
  };

  if (!loaded) return <div className={s.skeleton} aria-hidden="true" />;

  const jobWords = wordCount(data.job);
  const resumeWords = wordCount(data.resume);
  const empty = !data.job.trim() && !data.resume.trim();

  return (
    <div className={s.stack}>
      <div className="grid">
        <div className="field span-6">
          <label htmlFor="ats-job">Job post</label>
          <textarea
            id="ats-job"
            className="textarea"
            rows={16}
            value={data.job}
            onChange={(e) => update({ job: e.target.value })}
            placeholder="Paste the whole job post: title, what you'll do, requirements and nice-to-haves."
            spellCheck={false}
          />
          <div className={s.meta}>
            <span>{jobWords ? `${jobWords} words` : "Include the requirements section"}</span>
          </div>
        </div>
        <div className="field span-6">
          <label htmlFor="ats-resume">Your resume (CV)</label>
          <textarea
            id="ats-resume"
            className="textarea"
            rows={16}
            value={data.resume}
            onChange={(e) => update({ resume: e.target.value })}
            placeholder="Paste your resume as plain text, or upload a PDF below."
            spellCheck={false}
            aria-describedby="ats-pdf-status"
          />
          <div className={s.meta}>
            <span>{resumeWords ? `${resumeWords} words` : "Text or PDF"}</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => fileRef.current?.click()} disabled={pdf.status === "reading"}>
              {pdf.status === "reading" ? "Reading PDF…" : "Upload resume PDF"}
            </button>
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" onChange={onFile} hidden />
          </div>
          <p id="ats-pdf-status" className={`${s.status} ${pdf.status === "error" ? s.statusBad : ""}`} aria-live="polite">
            {pdf.message}
          </p>
        </div>
      </div>

      <div className="btn-row">
        <button type="button" className="btn btn--primary" onClick={check}>
          Check match
        </button>
        <button type="button" className="btn btn--secondary" onClick={runQuick}>
          Quick check, resume only
        </button>
        <button type="button" className="btn btn--secondary" onClick={loadExample}>
          Try an example
        </button>
        {!empty && (
          <button type="button" className="btn btn--secondary" onClick={clear}>
            Clear both
          </button>
        )}
      </div>
      <p className={`${s.status} ${s.statusBad}`} role="alert">
        {error}
      </p>

      {result ? (
        <AtsResults result={result} headingRef={resultsRef} />
      ) : scan ? (
        <QuickResults scan={scan} headingRef={resultsRef} />
      ) : (
        <div className={`tool-panel tool-panel--surface ${s.empty}`}>
          <h2 className={s.h3}>What you will see</h2>
          <ul>
            <li>A match score out of 100, with the points behind each part.</li>
            <li>Must-have skills and keywords missing from your resume, most important first, and where to add them.</li>
            <li>The job post with matched and missing terms highlighted.</li>
            <li>Basic checks: contact details, section headings and length.</li>
            <li>No job post yet? Use <strong>Quick check, resume only</strong> for the basics and your weakest bullets.</li>
          </ul>
          <p className="muted">Everything runs on this page. Your resume is not uploaded anywhere.</p>
        </div>
      )}
    </div>
  );
}
