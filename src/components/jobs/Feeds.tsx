"use client";

import { useEffect, useState } from "react";
import type { JobsMeta } from "@/lib/jobs/schema";
import { withBase } from "@/lib/site";
import { copyText } from "@/lib/useLocalStorage";

export function Feeds() {
  const [meta, setMeta] = useState<JobsMeta | null | undefined>(undefined);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetch(withBase("/data/meta.json"), { cache: "no-cache" })
      .then((r) => (r.ok ? (r.json() as Promise<JobsMeta>) : null))
      .catch(() => null)
      .then(setMeta);
  }, []);

  if (meta === undefined) return <p className="muted">Loading feeds…</p>;
  if (!meta || meta.feeds.length === 0) return <p className="muted">Feeds appear after the first daily update.</p>;

  const copy = async (path: string) => {
    const url = new URL(withBase(`/data/${path}`), window.location.origin).toString();
    if (await copyText(url)) {
      setCopied(path);
      setTimeout(() => setCopied(null), 2000);
    }
  };

  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Feed</th>
          <th scope="col">Link</th>
        </tr>
      </thead>
      <tbody>
        {meta.feeds.map((f) => (
          <tr key={f.path}>
            <td>{f.title}</td>
            <td>
              <span style={{ display: "inline-flex", gap: 16 }}>
                <a href={withBase(`/data/${f.path}`)}>Open feed</a>
                <button type="button" className="link" onClick={() => copy(f.path)} aria-live="polite">
                  {copied === f.path ? "Copied" : "Copy link"}
                </button>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
