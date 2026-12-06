"use client";

import { useEffect, useRef, useState } from "react";
import { copyText } from "@/lib/useLocalStorage";

/**
 * A button that copies text and says "Copied" for two seconds. Shared by the writing tools
 * (cover letter, outreach messages, follow-up, answer bank, LinkedIn headline).
 */
export function CopyButton({
  text,
  label = "Copy",
  className = "btn btn--secondary",
  disabled,
  describedBy,
}: {
  text: string;
  label?: string;
  className?: string;
  disabled?: boolean;
  describedBy?: string;
}) {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        aria-describedby={describedBy}
        onClick={async () => {
          const ok = await copyText(text);
          setState(ok ? "done" : "fail");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setState("idle"), 2000);
        }}
      >
        {state === "done" ? "Copied" : state === "fail" ? "Select and copy by hand" : label}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "done" ? "Copied to the clipboard" : state === "fail" ? "Copy did not work in this browser" : ""}
      </span>
    </>
  );
}
