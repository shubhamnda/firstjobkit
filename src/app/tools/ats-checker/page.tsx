import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { AtsChecker } from "@/components/tools/ats-checker/AtsChecker";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = toolMeta("ats-checker", {
  description: "Free ATS score checker: paste a job post and your resume (or upload a PDF) to get a match score out of 100, the missing must-have keywords and how to fix them. Private, no sign-up.",
});

const FAQ: [string, string][] = [
  [
    "What is an ATS score?",
    "An ATS score is an estimate of how well your resume matches one job post: how many of the skills, keywords, years of experience and qualifications the post asks for also appear in your resume. Applicant tracking systems do not publish one standard score, so treat any ATS score, including this one, as a guide to what is missing rather than a pass mark.",
  ],
  [
    "What is a good ATS score?",
    "Here, 75 or more is a strong match and 60 to 74 is a good match. Below 40, the resume and the job are far apart: add the missing must-have skills you really have, or look for a closer job. Aiming for 100 usually means copying the job post, which recruiters notice.",
  ],
  [
    "Is this ATS score checker free?",
    "Yes. The FirstJobKit ATS score checker has no sign-up, no limit on checks and nothing to pay.",
  ],
  [
    "Is my resume uploaded anywhere?",
    "No. The PDF is read and scored in your browser. Your resume and the job post never leave your device.",
  ],
  [
    "Why does my PDF resume get a low score?",
    "If the score is low even though the skills are there, the PDF may not be readable: text saved as an image, two columns read in the wrong order, or skills placed in a header or table. Check what a tracking system reads with the PDF readability test.",
  ],
];

export default function Page() {
  return (
    <ToolShell
      slug="ats-checker"
      heading="ATS score checker: score your resume against a job post"
      lead="Paste a job post and your resume (or upload a PDF). Get a score out of 100, the must-have skills and keywords you are missing, and where to add them."
      wide
      checked="2026-12-09"
      summary={
        <p>
          The FirstJobKit ATS score checker scores a resume out of 100 against one job post and lists the must-have skills
          and keywords it is missing. It is free, has no limit and needs no sign-up, and the resume is read in your
          browser, so it is never uploaded. Every part of the score is shown, so you can see why you got it: 75 or more
          is a strong match, 60 to 74 a good match.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>How the ATS score is worked out</h2>
          <p>
            The checker reads the job post the way a recruiter scans it. Lines under headings such as Requirements or
            Qualifications, or that say &ldquo;must&rdquo; or &ldquo;required&rdquo;, are must-haves. Lines under Preferred
            or Nice to have are nice-to-haves. Company blurbs, benefits and legal text are ignored. It then looks for each
            skill and phrase in your resume, including common short forms, so &ldquo;JS&rdquo; counts as JavaScript.
          </p>
          <p>The score adds up these parts, out of 100:</p>
          <table>
            <thead>
              <tr>
                <th>Part</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Must-have skills and keywords</td><td>40</td></tr>
              <tr><td>Other keywords in the role description</td><td>20</td></tr>
              <tr><td>Nice-to-have skills</td><td>10</td></tr>
              <tr><td>Years of experience asked for</td><td>10</td></tr>
              <tr><td>Job title</td><td>10</td></tr>
              <tr><td>Degree asked for</td><td>5</td></tr>
              <tr><td>Resume basics: email, phone, experience, education and skills headings, length</td><td>5</td></tr>
            </tbody>
          </table>
          <p>
            A part the job post does not ask about, such as a degree, is left out and the rest is scaled to 100. Skills
            count more than general phrases, and a term the post repeats counts more than one it mentions once. Every part
            shows its points in the result, so you can see exactly why you got the score.
          </p>

          <h2>What is a good ATS score?</h2>
          <ul>
            <li><strong>75 to 100, strong match:</strong> apply. Spend your time on the cover letter or a referral.</li>
            <li><strong>60 to 74, good match:</strong> add the missing must-haves you really have, in your own words.</li>
            <li><strong>40 to 59, partial match:</strong> the job wants skills your resume does not show. Add them if you have them; if not, it is a stretch application.</li>
            <li><strong>Below 40, low match:</strong> the resume and the job are far apart. Tailor heavily or pick a closer job.</li>
          </ul>

          <h2>How to raise your score honestly</h2>
          <ol>
            <li>Add each missing must-have skill you really have, in the bullet where you used it, not only in a skills list.</li>
            <li>Use the job post&rsquo;s wording for the same thing: if it says &ldquo;stakeholder management&rdquo;, do not only write &ldquo;worked with teams&rdquo;.</li>
            <li>Put the job title you are applying for near the top, in your headline or summary.</li>
            <li>Give every role and project start and end months, so your years of experience can be counted.</li>
            <li>Use plain headings: Experience, Projects, Education, Skills.</li>
          </ol>
          <p>
            Never paste in skills you do not have. The interview will test them. To find which keywords most jobs in your
            field share, compare several posts with <Link href="/tools/jd-keywords/">keywords across job posts</Link>.
          </p>

          <h2>Why a PDF can score zero</h2>
          <p>
            An applicant tracking system reads the text layer of your PDF. A resume exported as an image, made in some
            design tools, or laid out in two columns can come out empty or scrambled, so even a well-matched resume scores
            low. Run it through the <Link href="/tools/pdf-ats-test/">PDF readability test</Link> to see what a tracking
            system reads, or start again with the <Link href="/tools/resume-builder/">free resume builder</Link>, which makes
            a one-column PDF that reads cleanly.
          </p>
        </>
      }
    >
      <AtsChecker />
    </ToolShell>
  );
}
