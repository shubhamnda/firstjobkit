import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { ResumeBuilder } from "@/components/tools/resume-builder/ResumeBuilder";
import { pageMeta } from "@/lib/seo";

/**
 * The resume builder for people who search "resume format for freshers": the section order, a full
 * sample and the India-specific questions, with the builder at the top so the format can be used at once.
 */
const PATH = "/tools/resume-format-for-freshers/";

export const metadata: Metadata = {
  ...pageMeta(PATH, {
    title: "Resume format for freshers: sample, section order and free builder",
    description: "The resume format for freshers that applicant tracking systems can read: the section order, a full sample resume, and a free one-page PDF builder. No sign-up.",
    image: "resume-builder",
  }),
  keywords: ["resume format for freshers", "resume for freshers", "fresher resume sample", "resume format for btech freshers", "cv format for freshers"],
};

const SAMPLE = `ANANYA SHARMA
Pune, Maharashtra | +91 XXXXX XXXXX | ananya.sharma@example.com
linkedin.com/in/your-name | github.com/your-name

EDUCATION
BTech, Computer Science, Example Institute of Technology, Pune          2022 – 2026
CGPA 8.1/10. Courses: data structures, databases, operating systems

PROJECTS
Hostel Mess Tracker (React, Node.js, PostgreSQL)                        Jan – Apr 2026
- Built a web app that 120 students used to rate meals and report missed orders
- Cut the mess office's weekly counting from 3 hours to 20 minutes with an export to Excel
- Wrote 35 automated tests; code at github.com/your-name/mess-tracker

Bus Arrival Predictor (Python, scikit-learn)                            Aug – Nov 2025
- Trained a model on 6 weeks of campus bus data that predicts arrival within 3 minutes
- Presented it to 60 students at the college tech fest

INTERNSHIP
Web Development Intern, Example Software, Remote                        May – Jul 2025
- Fixed 18 bugs in a customer dashboard used by 400 businesses
- Added keyboard shortcuts that support staff asked for

SKILLS
Languages: Python, JavaScript, SQL, Java
Tools: React, Node.js, Git, PostgreSQL, Linux

ACTIVITIES
Coordinator, Coding Club: ran 4 workshops for about 80 first-year students`;

const FAQ: [string, string][] = [
  ["What is the best resume format for a fresher?", "One page, one column, in this order: name and contact details, education, projects, internships, skills, then activities or certificates. Use plain headings and normal text, not tables or text boxes, so applicant tracking systems can read it. Save it as a PDF made from text, not a scan."],
  ["Should a fresher resume have a photo?", "Usually not. Most companies don't ask for one, and it takes space. Add a photo only when the application form or campus placement office asks for it."],
  ["Should I add CGPA and 10th and 12th marks?", "Add your CGPA if it is 7 or above, or if the job asks for a minimum. Campus drives often screen on 10th and 12th marks too, so include them when the notice asks, and leave them out otherwise."],
  ["Do I need an objective or a declaration?", "No. A generic objective says nothing about you, and a signed declaration is not needed. Use the space for one more project or result. If you write a summary, keep it to two lines about what you can do for this job."],
  ["What do I write with no work experience?", "Projects. Describe two or three college, personal or freelance projects like jobs: what you built, with what, and what changed because of it, with a number where you have one. Add internships, hackathons, teaching or volunteering in the same way."],
  ["Should I include date of birth, father's name or marital status?", "No, unless a government form or the employer asks for them. They don't help you get shortlisted, and they are personal details best shared only after an offer."],
];

export default function Page() {
  return (
    <ToolShell
      slug="resume-builder"
      path={PATH}
      wide
      checked="2026-12-10"
      heading="Resume format for freshers"
      lead="Fill in the builder to get a one-page resume in the format below, then download it as a PDF that applicant tracking systems can read. Saved in your browser as you type."
      summary={
        <p>
          The best resume format for freshers is one page and one column: contact details, education, projects,
          internships, skills, then activities. Put projects above internships if they are stronger, start each bullet with a
          verb and add a number. The FirstJobKit resume builder makes it as an ATS-readable PDF, free and with no sign-up.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>Fresher resume sample</h2>
          <p>A BTech example with invented names. Copy the structure, not the words: your own numbers are what get you shortlisted.</p>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: "0.875rem", lineHeight: 1.55, padding: "var(--s-5)", border: "1px solid var(--line)", borderRadius: 12 }}>{SAMPLE}</pre>

          <h2>Section by section</h2>
          <ol>
            <li><strong>Name and contact.</strong> City, phone, a plain email address, and LinkedIn. Add GitHub or a portfolio if you have work there.</li>
            <li><strong>Education.</strong> Degree, college, years and CGPA. Freshers put this near the top because it is recent.</li>
            <li><strong>Projects.</strong> Two or three, each with the tools used and two or three bullets about results.</li>
            <li><strong>Internships or part-time work.</strong> Same shape as projects. Put it above projects if it is stronger.</li>
            <li><strong>Skills.</strong> Languages and tools you can answer questions about. Skip &quot;MS Word&quot; and &quot;hard-working&quot;.</li>
            <li><strong>Activities and certificates.</strong> Only those that show responsibility or a skill the job needs.</li>
          </ol>

          <h2>For BCom, BBA, MBA and other degrees</h2>
          <p>
            The same order works. Use projects for case competitions, live projects, audits, market surveys or a dissertation,
            and name the tools: Excel, Tally, Power BI, Google Ads. An MBA fresher with earlier work experience should put
            that experience above education.
          </p>

          <h2>Check it before you apply</h2>
          <p>
            Test the PDF with the <Link href="/tools/pdf-ats-test/">PDF readability test</Link>, score it against each job
            with the <Link href="/tools/ats-checker/">ATS score checker</Link>, and fix weak bullets with the{" "}
            <Link href="/tools/bullet-checker/">bullet point checker</Link>. Then find{" "}
            <Link href="/jobs/fresher-jobs-in-india/">fresher jobs in India</Link> and prepare with the{" "}
            <Link href="/tools/interview-questions/freshers/">interview questions for freshers</Link>.
          </p>
        </>
      }
    >
      <ResumeBuilder />
    </ToolShell>
  );
}
