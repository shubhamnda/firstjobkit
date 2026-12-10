import type { Metadata } from "next";
import Link from "next/link";
import { ToolShell } from "@/components/tool/ToolShell";
import { TellMeAboutYourself } from "@/components/tools/tell-me-about-yourself/TellMeAboutYourself";
import { toolMeta } from "@/lib/seo";

export const metadata: Metadata = {
  ...toolMeta("tell-me-about-yourself", {
    description:
      "How to give a self introduction in an interview: the structure, three sample answers for freshers, and a builder that times your own answer. Free, in your browser.",
  }),
  keywords: ["self introduction for interview", "tell me about yourself", "self introduction for freshers", "introduce yourself in interview", "tell me about yourself for freshers"],
};

const SAMPLES: { who: string; text: string[] }[] = [
  {
    who: "BTech fresher applying for a software job",
    text: [
      "I'm Ananya, a final-year computer science student at a college in Pune.",
      "Over the last two years I've mostly built web apps. My biggest project was a meal tracker for our hostel. About 120 students used it, and it cut the mess office's weekly counting from three hours to twenty minutes. I built the React front end and the Postgres database, and wrote the tests.",
      "Last summer I interned at a small software company, where I fixed bugs in a dashboard that businesses use every day. That taught me to read other people's code before changing it.",
      "I'm applying here because your team builds tools for schools, and I'd like my first job to be on a product people use daily.",
    ],
  },
  {
    who: "BCom fresher applying for an accounts job",
    text: [
      "I'm Rohan. I finished my BCom this year in Indore, with accounting and taxation as my main subjects.",
      "In college I handled the accounts for our annual fest: about ₹4 lakh across 40 vendors. I kept the books in Tally and Excel, and we closed the accounts within a week, with every bill matched.",
      "Before that I did a two-month internship with a chartered accountant, where I prepared GST return data for small shops.",
      "I'm careful with numbers and I like finding where a mismatch came from. This role is mostly reconciliation, which is the work I enjoy most.",
    ],
  },
  {
    who: "MBA fresher with earlier work experience",
    text: [
      "I'm Meera. I'm finishing my MBA in marketing in Bengaluru, and before that I worked for two years in customer support at a software company.",
      "In support, I noticed that one in five tickets asked the same question about billing. I wrote a help page and a short video, and those tickets dropped by about half in two months. That is what made me want to move into marketing.",
      "During my MBA I ran a live project for a local food brand. We tested three ads on a small budget and doubled their online orders over six weeks.",
      "I'm applying for this role because it sits between customers and the product, and I've done both sides.",
    ],
  },
];

const FAQ: [string, string][] = [
  ["How do I introduce myself in an interview as a fresher?", "In about a minute: who you are now (degree and college), one or two things you have done with a result, and why you want this job. Skip your family background, hobbies and a list of every subject, unless they connect to the role."],
  ["How long should a self introduction be?", "45 to 90 seconds, about 110 to 220 spoken words. In an HR round, about a minute is enough. Stop there and let them ask about the part that interests them."],
  ["Should I say my father's name and native place?", "You don't need to. It used to be common in Indian interviews, but interviewers want to know what you can do. If an interviewer asks, answer briefly and come back to your work."],
  ["How do I introduce myself with no experience?", "Use a project, a college activity, volunteering or part-time work as your experience. Say what you did, how many people it helped or what changed, and what you learned from it."],
  ["Should I memorise my self introduction?", "Memorise the three or four points, not every word. A word-for-word script sounds flat and is easy to lose halfway. Say it out loud five or six times until the points come naturally."],
];

export default function Page() {
  return (
    <ToolShell
      slug="tell-me-about-yourself"
      wide
      checked="2026-12-10"
      heading="Self introduction for interview (tell me about yourself)"
      lead="Fill in short notes on who you are now, one or two things you did, and why this job. Get a spoken answer timed to 30, 60 or 90 seconds, then practise it out loud."
      summary={
        <p>
          A good self introduction takes about a minute: who you are now, one or two things you did with a result, and why
          this job. Leave out family details and your full subject list. The FirstJobKit answer builder turns your notes into
          a spoken answer, estimates how long it takes and flags weak phrases. It is free and needs no sign-up.
        </p>
      }
      faq={FAQ}
      guide={
        <>
          <h2>The structure that works</h2>
          <ol>
            <li><strong>Now.</strong> Your degree, college and year, or your current role. One sentence.</li>
            <li><strong>What you did.</strong> One or two projects, internships or jobs, each with a number or a result.</li>
            <li><strong>Why this job.</strong> One reason that connects you to this company or role.</li>
          </ol>
          <p>Then stop. The interviewer will pick something you said and ask about it, so only mention things you want to talk about.</p>

          {SAMPLES.map((s) => (
            <section key={s.who}>
              <h2>Sample self introduction: {s.who}</h2>
              {s.text.map((p) => <p key={p}>{p}</p>)}
            </section>
          ))}
          <p>These people are invented. Use the shape of each answer, then put in your own project and numbers.</p>

          <h2>Mistakes to avoid</h2>
          <ul>
            <li>Reciting your resume line by line. They have it in front of them.</li>
            <li>Starting with your family, school or native place.</li>
            <li>Saying you are hard-working, honest and a team player with nothing to show for it.</li>
            <li>Going past two minutes.</li>
          </ul>
          <p>
            Next, prepare for the follow-ups with the{" "}
            <Link href="/tools/interview-questions/freshers/">interview questions for freshers</Link>, turn your projects into
            stories with the <Link href="/tools/star-stories/">STAR story builder</Link>, and practise out loud with the{" "}
            <Link href="/tools/mock-interview/">mock interview timer</Link>.
          </p>
        </>
      }
    >
      <TellMeAboutYourself />
    </ToolShell>
  );
}
