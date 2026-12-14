import type { Metadata } from "next";
import Link from "next/link";
import { ROLE_PAGES } from "@/lib/tools/interview-questions/roles";
import { ToolShell } from "@/components/tool/ToolShell";
import { InterviewQuestions } from "@/components/tools/interview-questions/InterviewQuestions";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("interview-questions", {
  description: "167 interview questions for general, behavioural and role tracks, with what a good answer covers. Free, in your browser.",
});

export default function Page() {
  return (
    <ToolShell
      slug="interview-questions"
      lead="Practise common questions by track. Open any question to see what the interviewer is checking, what a good answer covers and a common mistake."
      guide={
        <p>
          Preparing for your first job? Read the{" "}
          <Link href="/tools/interview-questions/freshers/">interview questions for freshers</Link> on one page: HR
          questions, questions about your studies and internships, and behavioural questions you can answer from college.
          Or read every question for one role on a single page:{" "}
          {ROLE_PAGES.map((r, i) => (
            <span key={r.slug}>
              {i > 0 ? ", " : ""}
              <Link href={`/tools/interview-questions/${r.slug}/`}>{r.title.replace(/ interview questions$/, "").toLowerCase()}</Link>
            </span>
          ))}
          .
        </p>
      }
    >
      <InterviewQuestions />
    </ToolShell>
  );
}
