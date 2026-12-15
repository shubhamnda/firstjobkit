"use client";

import { useId, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { SITE } from "@/lib/site";
import s from "./suggest.module.css";

const MAX = 1000;
type State = { kind: "write" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

/** A button that opens the suggestion box. What is written goes to the site's owner, without a name. */
export function SuggestButton({ className, children, title }: { className?: string; children: React.ReactNode; title?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ kind: "write" });
  const [text, setText] = useState("");
  const [used, setUsed] = useState(false); // the box is added to the page on first use
  const page = usePathname() || "/";
  const id = useId();

  const open = () => {
    flushSync(() => {
      setUsed(true);
      if (state.kind !== "sending") setState({ kind: "write" });
    });
    dialog.current?.showModal();
  };
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const website = new FormData(e.currentTarget).get("website");
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/suggest/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, page, website }) });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error);
      setText("");
      setState({ kind: "sent" });
    } catch (err) {
      // a network failure has a technical message; only the server's own words are shown
      const message = err instanceof Error && !(err instanceof TypeError) && err.message ? err.message : "It could not be sent. Check your connection and try again.";
      setState({ kind: "error", message });
    }
  };

  return (
    <>
      <button type="button" className={className} title={title} onClick={open}>
        {children}
      </button>
      {/* outside the sidebar, so that nothing there (its menu closing, dragging) touches the box */}
      {used && createPortal(<dialog
        ref={dialog}
        className={s.dialog}
        aria-labelledby={`${id}-h`}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={s.box}>
          <div className={s.head}>
            <h2 id={`${id}-h`} className={s.title}>{state.kind === "sent" ? "Thank you!" : "What’s missing?"}</h2>
            <button type="button" className={s.close} aria-label="Close" onClick={() => dialog.current?.close()}>
              <X size={20} />
            </button>
          </div>
          {state.kind === "sent" ? (
            <div className={s.form} role="status">
              <p>I read every suggestion, and they decide what gets built next.</p>
              <div className={s.actions}>
                <button type="button" className="btn btn--secondary" onClick={() => setState({ kind: "write" })}>Suggest something else</button>
                <button type="button" className="btn btn--primary" onClick={() => dialog.current?.close()}>Done</button>
              </div>
            </div>
          ) : (
            <form className={s.form} onSubmit={send}>
              <label htmlFor={`${id}-t`}>Tell me about a feature, tool or job type you wish FirstJobKit had.</label>
              <textarea
                id={`${id}-t`}
                className={`textarea ${s.text}`}
                rows={5}
                required
                minLength={5}
                maxLength={MAX}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="For example: walk-in drives near me, or a filter for my batch"
              />
              <div className={s.trap} aria-hidden="true">
                <label htmlFor={`${id}-w`}>Leave this empty</label>
                <input id={`${id}-w`} name="website" tabIndex={-1} autoComplete="off" />
              </div>
              <p className={s.note}>Sent without your name. Please don’t include personal details. Want a reply? <a href={SITE.contact.x} target="_blank" rel="noopener">Message me on X</a>.</p>
              {state.kind === "error" && <p className={s.error} role="alert">{state.message}</p>}
              <div className={s.actions}>
                <span className={s.count}>{text.length > MAX - 200 ? `${MAX - text.length} characters left` : ""}</span>
                <button type="submit" className="btn btn--primary" disabled={state.kind === "sending"}>
                  {state.kind === "sending" ? "Sending…" : "Send suggestion"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>, document.body)}
    </>
  );
}
