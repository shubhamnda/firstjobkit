import type { Question } from "@/lib/tools/interview-questions/data";
import styles from "./interview-questions.module.css";

/** What the interviewer is checking, what a good answer covers, and a common mistake. */
export function Guidance({ q, headingLevel = 3 }: { q: Question; headingLevel?: 3 | 4 }) {
  const H = headingLevel === 3 ? "h3" : "h4";
  return (
    <div className={styles.guide}>
      <div>
        <H>What they are checking</H>
        <p>{q.checking}</p>
      </div>
      <div>
        <H>A good answer covers</H>
        <ul className={styles.points}>
          {q.covers.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
      <div>
        <H>Common mistake</H>
        <p>{q.mistake}</p>
      </div>
    </div>
  );
}
