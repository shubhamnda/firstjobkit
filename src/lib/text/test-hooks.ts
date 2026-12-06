/**
 * Test-only module resolution for `node --test --experimental-strip-types`.
 *
 * The app imports TypeScript files without extensions ("./tokenize") and with the "@/" alias, as
 * the bundler expects. Plain Node needs extensions, so tests load this file first; it lets Node try
 * "<path>.ts" and "<path>/index.ts" and maps "@/..." to "src/...". Never imported by the app.
 */
import * as nodeModule from "node:module";

type Resolve = (specifier: string, context: unknown) => { url: string };
type Hooks = { resolve: (specifier: string, context: unknown, next: Resolve) => { url: string } };
const { registerHooks } = nodeModule as unknown as { registerHooks?: (hooks: Hooks) => void };

const SRC = new URL("../../", import.meta.url);

if (registerHooks) {
  registerHooks({
    resolve(specifier, context, next) {
      let spec = specifier;
      if (spec.startsWith("@/")) spec = new URL(spec.slice(2), SRC).href;
      try {
        return next(spec, context);
      } catch (err) {
        const local = spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("file:");
        if (!local || /\.[cm]?[jt]sx?$/.test(spec)) throw err;
        for (const suffix of [".ts", "/index.ts"]) {
          try {
            return next(spec + suffix, context);
          } catch {
            /* try the next suffix */
          }
        }
        throw err;
      }
    },
  });
}
