"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { copyText, downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import { decodeJob, decodedToText } from "@/lib/tools/job-decoder/decode";
import { SAMPLE_DECODER_JOB } from "@/lib/tools/job-decoder/sample";
import { DecodedView } from "./DecodedView";
import s from "./job-decoder.module.css";
import { useHandoff } from "@/lib/handoff";

interface Saved {
  text: string;
  checked: boolean;
}

const INITIAL: Saved = { text: "", checked: false };
const MIN_CHARS = 80;

export function JobDecoder() {
  const [data, setData, loaded] = useLocalStorage<Saved>("job-decoder:v1", INITIAL);
  useHandoff("job-decoder", (h) => {
    if (h.text) setData({ text: h.text, checked: true });
  });
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const text = useDeferredValue(data.text);
  const decoded = useMemo(() => (data.checked && text.trim().length >= MIN_CHARS ? decodeJob(text) : null), [data.checked, text]);

  const decode = () => {
    if (data.text.trim().length < MIN_CHARS) {
      setError("Paste the whole job post: the title, duties, requirements and any pay or location details.");
      return;
    }
    setError("");
    setData((p) => ({ ...p, checked: true }));
    requestAnimationFrame(() => headRef.current?.focus());
  };

  const copy = async (key: string, value: string) => {
    if (await copyText(value)) {
      setCopied(key);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 2000);
    }
  };

  if (!loaded) return <div className={s.skeleton} aria-hidden="true" />;

  return (
    <div className={s.stack}>
      <div className="field">
        <label htmlFor="jd-text">Job post</label>
        <textarea
          id="jd-text"
          className="textarea"
          rows={14}
          value={data.text}
          onChange={(e) => setData((p) => ({ ...p, text: e.target.value }))}
          placeholder="Paste the full job post, from the title to the end."
          spellCheck={false}
        />
      </div>
      <div className="btn-row">
        <button type="button" className="btn btn--primary" onClick={decode}>
          Decode job post
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => {
            setData({ text: SAMPLE_DECODER_JOB, checked: true });
            setError("");
          }}
        >
          Try an example
        </button>
        {data.text.trim() && (
          <button type="button" className="btn btn--secondary" onClick={() => setData(INITIAL)}>
            Clear
          </button>
        )}
      </div>
      <p className={`${s.status} ${s.statusBad}`} role="alert">
        {error}
      </p>

      {decoded ? (
        <DecodedView
          d={decoded}
          headRef={headRef}
          copied={copied}
          onCopySummary={() => void copy("summary", decodedToText(decoded))}
          onCopyQuestions={() => void copy("questions", decoded.questions.map((q) => `- ${q}`).join("\n"))}
          onDownload={() => downloadFile(`job-post-summary${decoded.title ? "-" + decoded.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : ""}.txt`, decodedToText(decoded))}
        />
      ) : (
        <div className={`tool-panel tool-panel--surface ${s.empty}`}>
          <h2 className={s.h3}>What you will see</h2>
          <ul>
            <li>The level the role is really pitched at, and the years of experience it asks for.</li>
            <li>Must-haves and nice-to-haves, and the skills grouped by type.</li>
            <li>Degree, graduation year and grade cut-offs, work mode, location, pay and visa sponsorship.</li>
            <li>Red flags, and questions to ask the recruiter.</li>
          </ul>
        </div>
      )}
    </div>
  );
}
