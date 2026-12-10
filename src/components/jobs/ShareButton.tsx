"use client";

import { useEffect, useId, useRef, useState } from "react";
import { shareTargets, type ShareItem } from "@/lib/jobs/share";
import { absUrl } from "@/lib/seo";
import { copyText } from "@/lib/useLocalStorage";
import s from "./share.module.css";

/**
 * Shares a page of this site. Phones and tablets get their own share sheet (every installed app);
 * elsewhere a small menu offers Copy link and the common apps.
 */
export function ShareButton({ item, label = "Share", about, className }: { item: ShareItem; label?: string; /** what is shared, for screen readers */ about?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<"idle" | "done" | "fail">("idle");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const url = absUrl(item.path);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const share = async () => {
    setCopied("idle");
    if (!open && typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: item.title, text: item.text, url });
        return;
      } catch (e) {
        // closed by the person: nothing more to do. Anything else (an in-app browser): show the menu
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    setOpen((o) => !o);
  };

  const copy = async () => setCopied((await copyText(url)) ? "done" : "fail");

  return (
    <div className={s.root} ref={root}>
      <button ref={button} type="button" className={className} aria-expanded={open} aria-controls={open ? menuId : undefined} aria-label={about ? `${label}: ${about}` : undefined} onClick={share}>
        {label}
      </button>
      {open && (
        <div id={menuId} className={s.menu} role="group" aria-label="Share options">
          <button type="button" className={s.item} onClick={copy}>
            {copied === "done" ? "Link copied" : "Copy link"}
          </button>
          {copied === "fail" && <input className={s.url} readOnly value={url} aria-label="Link to copy" onFocus={(e) => e.target.select()} />}
          {shareTargets(item, url).map((t) => (
            <a key={t.name} className={s.item} href={t.href} target={t.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" onClick={() => setOpen(false)}>
              {t.name}
            </a>
          ))}
          <span className="sr-only" role="status">{copied === "done" ? "Link copied" : copied === "fail" ? "Copying was blocked. Select the link to copy it." : ""}</span>
        </div>
      )}
    </div>
  );
}
