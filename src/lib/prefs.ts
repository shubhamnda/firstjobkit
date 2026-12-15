"use client";

import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";

export type Theme = "light" | "dark" | "system";

/** Light until the visitor picks dark or system; their choice is kept. The inline script in the root layout applies it before the first paint. */
export function useTheme() {
  return useLocalStorage<Theme>("theme", "light");
}

export function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#111215" : "#f6f5f1");
}

/** Tools opened recently, newest first (slugs). */
export function useRecentTools() {
  const [recent, setRecent, loaded] = useLocalStorage<string[]>("recent:v1", []);
  const push = useCallback((slug: string) => setRecent((r) => [slug, ...r.filter((s) => s !== slug)].slice(0, 12)), [setRecent]);
  const clear = useCallback(() => setRecent([]), [setRecent]);
  return { recent, push, clear, loaded };
}

/** Tools starred by the user (slugs). */
export function useFavoriteTools() {
  const [favs, setFavs, loaded] = useLocalStorage<string[]>("favorites:v1", []);
  const toggle = useCallback(
    (slug: string) => setFavs((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [...f, slug])),
    [setFavs],
  );
  return { favs, toggle, isFav: (slug: string) => favs.includes(slug), loaded };
}

/** The inline script for <head>: theme and sidebar state before first paint (no flash). */
export const BOOT_SCRIPT = `(function(){var d=document.documentElement;try{var t=JSON.parse(localStorage.getItem('firstjobkit:theme')||'"light"');if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.dataset.theme=t==='dark'?'dark':'light';if(JSON.parse(localStorage.getItem('firstjobkit:ui:sidebar:v1')||'false'))d.dataset.sidebar='collapsed';}catch(e){d.dataset.theme='light';}})();`;
