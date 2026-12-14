import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { pageMeta } from "@/lib/seo";
import { QUESTIONS, type Question } from "@/lib/tools/interview-questions/data";

/**
 * Interview questions for freshers: the bank's general and HR, internship and first job, and easy
 * behavioural questions, every one written out in the HTML so the page can be read (and indexed)
 * without opening the interactive bank.
 */
const PATH = "/tools/interview-questions/freshers/";

const SECTIONS: { id: string; title: string; intro: string; questions: Question[] }[] = [
  {
    id: "hr",
    title: "HR and general questions",
    intro: "Asked in almost every fresher interview, usually in the first ten minutes.",
    questions: QUESTIONS.filter((q) => q.track === "general"),
  },
  {
    id: "first-job",
    title: "Questions about your studies, internships and first job",
    intro: "How interviewers judge someone without much work experience.",
    questions: QUESTIONS.filter((q) => q.track === "early-career"),
  },
  {
    id: "behavioural",
    title: "Behavioural questions freshers can answer from college",
    intro: "Answer each with one real story: the situation, what you did, and the result.",
    questions: QUESTIONS.filter((q) => q.track === "behavioural" && q.difficulty === 1),
  },
];

const COUNT = SECTIONS.reduce((n, s) => n + s.questions.length, 0);

export const metadata: Metadata = {
  ...pageMeta(PATH, {
    title: `Interview questions for freshers: ${COUNT} questions with what to say`,
    description: `${COUNT} common interview questions for freshers and first jobs, from "Tell me about yourself" to "Why should we hire you?", each with what the interviewer is checking, what to cover and the mistake to avoid.`,
    image: "interview-questions",
  }),
  keywords: ["interview questions for freshers", "hr interview questions", "fresher interview", "tell me about yourself", "first job interview"],
};

const FAQ: [string, string][] = [
  [
    "What questions are asked in a fresher interview?",
    "Most fresher interviews start with HR questions (tell me about yourself, why this company, strengths and weaknesses), then ask about your projects, internships and studies, and end with one or two behavioural questions about teamwork or a mistake. Technical rounds add questions on the skills in the job post.",
  ],
  [
    "How should a fresher answer \"Tell me about yourself\"?",
    "In about a minute: what you studied, one or two projects or internships that match the job, and why you want this role. Leave out your family background and hobbies unless they relate to the work.",
  ],
  [
    "How do I answer behavioural questions with no work experience?",
    "Use stories from college projects, internships, part-time jobs, clubs or volunteering. Interviewers care about what you did and what happened, not where it happened.",
  ],
];

export default function Page() {
  return (
    <ToolShell
      slug="interview-questions"
      path={PATH}
      heading="Interview questions for freshers"
      checked="2026-12-09"
      summary={
        <p>
          FirstJobKit lists the {COUNT} interview questions freshers are asked most: {SECTIONS[0].questions.length} HR and
          general questions, {SECTIONS[1].questions.length} about studies, internships and a first job, and{" "}
          {SECTIONS[2].questions.length} behavioural questions you can answer from college. Each one says what the
          interviewer is checking, what a good answer covers and the mistake to avoid. The most common are &ldquo;Tell me
          about yourself&rdquo;, &ldquo;Why should we hire you?&rdquo; and &ldquo;What are your strengths and
          weaknesses?&rdquo;.
        </p>
      }
      lead={`${COUNT} questions freshers are asked most, each with what the interviewer is checking, what a good answer covers and a common mistake.`}
      faq={FAQ}
      guide={
        <>
          <h2>Practise them out loud</h2>
          <p>
            Reading answers is not the same as saying them. Draft your opening with the{" "}
            <Link href="/tools/tell-me-about-yourself/">tell me about yourself builder</Link>, prepare three or four
            stories with the <Link href="/tools/star-stories/">STAR story builder</Link>, then answer these questions with
            a timer in the <Link href="/tools/interview-questions/">full question bank</Link>, or by role:{" "}
            <Link href="/tools/interview-questions/software-engineer/">software engineer</Link>,{" "}
            <Link href="/tools/interview-questions/data-analyst/">data analyst</Link>,{" "}
            <Link href="/tools/interview-questions/product-manager/">product manager</Link>,{" "}
            <Link href="/tools/interview-questions/marketing/">marketing</Link> and{" "}
            <Link href="/tools/interview-questions/finance/">finance</Link>.
          </p>
          <p>
            Still applying? See <Link href="/jobs/fresher-jobs-in-india/">fresher jobs and internships in India</Link>,
            and check what an offer pays each month with the{" "}
            <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link>.
          </p>
        </>
      }
    >
      <nav aria-label="Sections" className="prose">
        <ul>
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>{s.title}</a> ({s.questions.length})
            </li>
          ))}
        </ul>
      </nav>
      {SECTIONS.map((s) => (
        <section key={s.id} aria-labelledby={s.id} className="tool-guide">
          <h2 id={s.id} className="tool-guide__h">{s.title}</h2>
          <p>{s.intro}</p>
          <ol className="prose">
            {s.questions.map((q) => (
              <li key={q.id}>
                <h3>{q.text}</h3>
                <p>
                  <strong>What they are checking:</strong> {q.checking}
                </p>
                <p>
                  <strong>What to cover:</strong>
                </p>
                <ul>
                  {q.covers.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <p>
                  <strong>Avoid:</strong> {q.mistake}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </ToolShell>
  );
}
