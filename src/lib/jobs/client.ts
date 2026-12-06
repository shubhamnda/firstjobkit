import { withBase } from "@/lib/site";
import { createEngine, httpLoader, NotFoundError, type Engine } from "./engine";

let engine: Engine | null = null;

/** The browser's search engine over /data/v2/ (one per page visit; it caches what it fetches). */
export function jobEngine(): Engine {
  engine ??= createEngine(httpLoader(withBase("/data/v2/")));
  return engine;
}

/** "NO_DATA" before the first crawl has been published, otherwise the error's message. */
export function loadErrorMessage(e: unknown): string {
  if (e instanceof NotFoundError) return "NO_DATA";
  return e instanceof Error ? e.message : String(e);
}
