"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

/* One small store over localStorage. Values parsed from the same raw string are cached so
   useSyncExternalStore gets a stable snapshot; `memory` keeps values for this visit when storage
   is blocked (private mode, quota). */
const parsed = new Map<string, { raw: string; value: unknown }>();
const memory = new Map<string, unknown>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key.startsWith("firstjobkit:")) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function read<T>(fullKey: string, fallback: T): T {
  if (memory.has(fullKey)) return memory.get(fullKey) as T;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(fullKey);
  } catch {
    return fallback;
  }
  if (raw == null) return fallback;
  const hit = parsed.get(fullKey);
  if (hit && hit.raw === raw) return hit.value as T;
  try {
    const value = JSON.parse(raw) as T;
    parsed.set(fullKey, { raw, value });
    return value;
  } catch {
    return fallback;
  }
}

const yes = () => true;
const no = () => false;
const noopSubscribe = () => () => {};

/**
 * State persisted in localStorage under `firstjobkit:<key>`. Everything a user types in a tool stays in
 * their own browser; nothing is sent anywhere. Returns [value, setValue, loaded].
 * `loaded` is false on the first render (server/static HTML) and true once storage has been read,
 * so tools can avoid flashing defaults over saved data. Other tabs stay in sync.
 */
export function useLocalStorage<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void, boolean] {
  const fullKey = `firstjobkit:${key}`;
  const initialRef = useRef(initial);

  const value = useSyncExternalStore(
    subscribe,
    () => read(fullKey, initialRef.current),
    () => initialRef.current,
  );
  const loaded = useSyncExternalStore(noopSubscribe, yes, no);

  const set = useCallback(
    (v: T | ((prev: T) => T)) => {
      const prev = read(fullKey, initialRef.current);
      const next = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
      try {
        const raw = JSON.stringify(next);
        window.localStorage.setItem(fullKey, raw);
        parsed.set(fullKey, { raw, value: next });
        memory.delete(fullKey);
      } catch {
        /* quota or private mode: the value still lives for this visit */
        memory.set(fullKey, next);
      }
      notify();
    },
    [fullKey],
  );

  return [value, set, loaded];
}

/** Download a text file (JSON, CSV, TXT) made in the browser. */
export function downloadFile(name: string, content: string, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copy text and report whether it worked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
