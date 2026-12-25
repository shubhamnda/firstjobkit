import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolShell } from "@/components/tool/ToolShell";
import { fitTitle, pageMeta } from "@/lib/seo";
import { DIFFICULTY_NAME, QUESTIONS, typeName } from "@/lib/tools/interview-questions/data";
import { ROLE_PAGES } from "@/lib/tools/interview-questions/roles";

/**
 * Interview questions for one job family, every question written out in the HTML with what the
 * interviewer checks, what to cover and the mistake to avoid. Same data as the interactive bank.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return ROLE_PAGES.map((r) => ({ role: r.slug }));
}

function load(slug: string) {
  const role = ROLE_PAGES.find((r) => r.slug === slug);
  if (!role) return null;
  const questions = QUESTIONS.filter((q) => q.track === role.track);
  const opening = QUESTIONS.filter((q) => q.track === "general").slice(0, 4);
  return { role, questions, opening };
}

export async function generateMetadata({ params }: { params: Promise<{ role: string }> }): Promise<Metadata> {
  const d = load((await params).role);
  if (!d) return {};
  return pageMeta(`/tools/interview-questions/${d.role.slug}/`, {
    title: fitTitle(`${d.role.title}: ${d.questions.length} with what to cover`, `${d.role.title}: what to cover`, d.role.title),
    description: `${d.questions.length} interview questions for ${d.role.who}, each with what the interviewer is checking, what to cover and the mistake to avoid. Free.`,
    image: "interview-questions",
  });
}

export default async function Page({ params }: { params: Promise<{ role: string }> }) {
  const d = load((await params).role);
  if (!d) notFound();
  const { role, questions, opening } = d;
  const path = `/tools/interview-questions/${role.slug}/`;
  const others = ROLE_PAGES.filter((r) => r.slug !== role.slug);
  return (
    <ToolShell
      slug="interview-questions"
      path={path}
      heading={role.title}
      lead={`${questions.length} questions asked of ${role.who}, from easy to hard, each with what the interviewer is checking and what a good answer covers.`}
      summary={
        <p>
          FirstJobKit lists {questions.length} interview questions for {role.who}, written out with what the interviewer is
          checking, what a strong answer covers and the most common mistake. Interviews for these roles usually open with
          two or three general questions, then move to role knowledge and a worked problem.
        </p>
      }
      guide={
        <>
          <h2>Practise them out loud</h2>
          <p>
            Answer each question against a timer in the <Link href="/tools/mock-interview/">mock interview timer</Link>, and
            prepare stories for behavioural questions with the <Link href="/tools/star-stories/">STAR story builder</Link>.
            New to interviews? Start with <Link href="/tools/interview-questions/freshers/">interview questions for freshers</Link>.
          </p>
          <h2>Other roles</h2>
          <ul>
            {others.map((r) => (
              <li key={r.slug}><Link href={`/tools/interview-questions/${r.slug}/`}>{r.title}</Link></li>
            ))}
          </ul>
        </>
      }
    >
      <section aria-labelledby="opening-h" className="tool-guide">
        <h2 id="opening-h" className="tool-guide__h">Usually asked first</h2>
        <ul className="prose">
          {opening.map((q) => (
            <li key={q.id}>{q.text}</li>
          ))}
        </ul>
        <p className="prose">
          Answers to these are in the <Link href="/tools/interview-questions/freshers/">freshers list</Link> and the{" "}
          <Link href="/tools/tell-me-about-yourself/">tell me about yourself builder</Link>.
        </p>
      </section>
      <section aria-labelledby="role-qs-h" className="tool-guide">
        <h2 id="role-qs-h" className="tool-guide__h">{role.title}</h2>
        <ol className="prose">
          {questions.map((q) => (
            <li key={q.id}>
              <h3>{q.text}</h3>
              <p className="t-small muted">
                {typeName(q.type)} · {DIFFICULTY_NAME[q.difficulty]}
              </p>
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
    </ToolShell>
  );
}
