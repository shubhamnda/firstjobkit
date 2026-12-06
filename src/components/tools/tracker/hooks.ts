"use client";

import { useCallback, useSyncExternalStore } from "react";
import { todayISO } from "@/lib/tools/tracker/dates";

/** true while a CSS media query matches; false during static render. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const noop = () => () => {};

/** Today's date (YYYY-MM-DD) in the user's calendar; "" during static render. */
export function useToday(): string {
  return useSyncExternalStore(noop, () => todayISO(), () => "");
}
