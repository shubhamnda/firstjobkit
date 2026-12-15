"use client";

import { useState } from "react";
import s from "./suggest.module.css";

interface Suggestion {
  id: number;
  at: string;
  page: string;
  text: string;
}

/** The owner's view of the suggestion box. The password is kept for this tab only. */
export function Inbox() {
  const [key, setKey] = useState("");
  const [list, setList] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const call = async (method: "GET" | "DELETE", query = "") => {
    const res = await fetch(`/api/suggest/${query}`, { method, headers: { Authorization: `Bearer ${key.trim()}` } });
    const body = (await res.json().catch(() => ({}))) as { error?: string; suggestions?: Suggestion[] };
    if (!res.ok) throw new Error(body.error ?? "The inbox could not be opened.");
    return body;
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error && !(e instanceof TypeError) ? e.message : "No connection. Try again.");
    }
    setBusy(false);
  };
  const load = () => run(async () => setList((await call("GET")).suggestions ?? []));
  const remove = (id: number) =>
    run(async () => {
      await call("DELETE", `?id=${id}`);
      setList((l) => l?.filter((x) => x.id !== id) ?? null);
    });

  return (
    <div className={s.inbox}>
      {error && <p className={s.error} role="alert">{error}</p>}
      {list === null ? (
        <form
          className={s.login}
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <label htmlFor="inbox-key">Password</label>
          <input id="inbox-key" className="input" type="password" autoComplete="current-password" required value={key} onChange={(e) => setKey(e.target.value)} />
          <button type="submit" className="btn btn--primary" disabled={busy}>Open the inbox</button>
        </form>
      ) : (
        <>
          <p className="muted" role="status">{list.length === 0 ? "No suggestions yet." : `${list.length} ${list.length === 1 ? "suggestion" : "suggestions"}, newest first.`}</p>
          {list.map((x) => (
            <article key={x.id} className={s.item}>
              <p>{x.text}</p>
              <div className={s.meta}>
                <time dateTime={x.at}>{new Date(x.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
                <span>from {x.page}</span>
                <button type="button" className={s.remove} disabled={busy} onClick={() => void remove(x.id)} aria-label={`Delete: ${x.text.slice(0, 40)}`}>Delete</button>
              </div>
            </article>
          ))}
        </>
      )}
    </div>
  );
}
