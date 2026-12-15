"use client";

import { useId, useState } from "react";
import { countClick } from "@/lib/analytics";
import { askPrompt, askTargets, askTasks, type AskJob, type AskTask } from "@/lib/jobs/ask-ai";
import { copyText } from "@/lib/useLocalStorage";
import s from "./ask-ai.module.css";
import { usePopover } from "./usePopover";

/**
 * Takes a ready-written question about one job to the person's own AI assistant. Nothing is sent
 * from this page: the links open the assistant with the question filled in, and it holds only the
 * posting's public details.
 */
export function AskAiButton({ job, className }: { job: AskJob; className?: string }) {
  const { open, setOpen, root, button } = usePopover();
  const [task, setTask] = useState<AskTask>("interview");
  const [copied, setCopied] = useState<"idle" | "done" | "fail">("idle");
  const id = useId();
  const prompt = open ? askPrompt(task, job) : "";

  const copy = async () => {
    const ok = await copyText(prompt);
    setCopied(ok ? "done" : "fail");
    if (ok) countClick("ask_ai", { task, assistant: "copy" });
  };

  return (
    <div className={s.root} ref={root}>
      <button
        ref={button}
        type="button"
        className={className}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`Ask AI about ${job.t} at ${job.c}`}
        onClick={() => {
          setCopied("idle");
          setOpen((o) => !o);
        }}
      >
        Ask AI
      </button>
      {open && (
        <div id={id} className={s.panel} role="group" aria-label="Ask AI about this job">
          <fieldset className={s.tasks}>
            <legend className={s.legend}>What do you want help with?</legend>
            {askTasks(job).map((t) => (
              <label key={t.id} className={s.task}>
                <input
                  type="radio"
                  name={`${id}-task`}
                  checked={task === t.id}
                  onChange={() => {
                    setTask(t.id);
                    setCopied("idle");
                  }}
                />
                <span>{t.label}</span>
              </label>
            ))}
          </fieldset>
          <div className={s.go}>
            {askTargets(prompt).map((t) => (
              <a key={t.id} className={`btn btn--primary ${s.open}`} href={t.href} target="_blank" rel="noopener noreferrer" onClick={() => countClick("ask_ai", { task, assistant: t.id })}>
                Open {t.name}
              </a>
            ))}
          </div>
          <button type="button" className={`btn btn--secondary ${s.copy}`} onClick={copy}>
            {copied === "done" ? "Copied. Paste it in your AI app" : "Copy for Gemini or another AI"}
          </button>
          {copied === "fail" && <textarea className={s.text} readOnly rows={4} value={prompt} aria-label="Question to copy" onFocus={(e) => e.target.select()} />}
          <p className={s.note}>Opens another site. Only this job&apos;s public details are included. AI can be wrong, so check the posting.</p>
          <span className="sr-only" role="status">{copied === "done" ? "Question copied" : copied === "fail" ? "Copying was blocked. Select the text to copy it." : ""}</span>
        </div>
      )}
    </div>
  );
}
