"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A short inline status message ("Copied", "Downloaded") that clears itself after ~2 seconds.
 * Shared by the interview tools. Returns [message, flash].
 */
export function useFlash(ms = 2000): [string | null, (message: string) => void] {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const flash = useCallback(
    (m: string) => {
      setMessage(m);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), ms);
    },
    [ms],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return [message, flash];
}
