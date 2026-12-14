import type { RefObject } from "react";
import Link from "next/link";
import type { QuickScan } from "@/lib/tools/ats-checker/quick";
import s from "./ats-checker.module.css";

/** Results of the resume-only check: the basics, bullet strength and the weakest bullets to fix. */
export function QuickResults({ scan, headingRef }: { scan: QuickScan; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const tone = scan.score >= 75 ? "ok" : scan.score >= 50 ? "warn" : "bad";
  const b = scan.bullets;
  return (
    <section className={`tool-panel tool-panel--surface ${s.empty}`} aria-labelledby="ats-quick-h">
      <h2 id="ats-quick-h" ref={headingRef} tabIndex={-1} className={s.h3}>
        Resume check: <span className={`tag tag--${tone}`}>{scan.score} / 100</span>
      </h2>
      <p className="muted">
        A check of the resume on its own. For a match score and the keywords you are missing, paste a job post and choose Check
        match.
      </p>
      <ul>
        {scan.checks.map((c) => (
          <li key={c.id}>
            <span className={`tag tag--${c.ok ? "ok" : c.id === "links" ? "warn" : "bad"}`}>{c.ok ? "Done" : "Fix"}</span> <strong>{c.label}:</strong> {c.detail}
          </li>
        ))}
      </ul>
      <h3 className={s.h3}>Bullets</h3>
      {b.count === 0 ? (
        <p>No bullets found under an Experience or Projects heading. Use those plain headings and start each line with a dash.</p>
      ) : (
        <>
          <p>
            {b.count} bullet{b.count === 1 ? "" : "s"} found, average strength {b.average} / 100. {b.withNumber} of {b.count} include a
            number; aim for most of them.
          </p>
          {b.weakest.length > 0 && (
            <>
              <p>Weakest first:</p>
              <ol>
                {b.weakest.map((r) => {
                  const fix = r.checks.find((c) => c.status !== "ok");
                  return (
                    <li key={r.text}>
                      <q>{r.text}</q> ({r.score} / 100){fix ? `: ${fix.message}` : ""}
                    </li>
                  );
                })}
              </ol>
            </>
          )}
          <p>
            Rewrite them with the <Link href="/tools/bullet-checker/">bullet point checker</Link>, or rebuild the page in the{" "}
            <Link href="/tools/resume-builder/">resume builder</Link>.
          </p>
        </>
      )}
    </section>
  );
}
