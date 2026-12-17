import Link from "next/link";

/**
 * Reading content for tool pages that have none of their own: a short answer ("In short"), how the
 * tool works, common mistakes and a few questions. A page's own summary, guide or faq props win.
 * Keep every claim true to what the tool does; no figures without a source.
 */
export interface ToolHelp {
  summary?: React.ReactNode;
  guide?: React.ReactNode;
  faq?: [string, string][];
}

/** Official pages behind a tool's numbers or advice, listed under the guide as "Sources". */
export const TOOL_SOURCES: Record<string, { label: string; href: string }[]> = {
  "pf-calculator": [
    { label: "EPFO (Employees’ Provident Fund Organisation): rates, member portal and withdrawal rules", href: "https://www.epfindia.gov.in/" },
  ],
  "gratuity-calculator": [
    { label: "Ministry of Labour and Employment: Payment of Gratuity Act, 1972", href: "https://labour.gov.in/" },
    { label: "Income Tax Department: tax-free limit on gratuity", href: "https://www.incometax.gov.in/" },
  ],
  "in-hand-salary-calculator": [
    { label: "Income Tax Department: tax slabs and the new regime", href: "https://www.incometax.gov.in/" },
    { label: "EPFO: PF contribution rules", href: "https://www.epfindia.gov.in/" },
  ],
  "take-home-pay": [{ label: "Income Tax Department (India figures): tax slabs and the new regime", href: "https://www.incometax.gov.in/" }],
  "salary-hike-calculator": [{ label: "Income Tax Department: tax slabs used for in-hand pay", href: "https://www.incometax.gov.in/" }],
  "scam-checker": [
    { label: "National Cyber Crime Reporting Portal (report a job fraud, or call 1930)", href: "https://cybercrime.gov.in/" },
    { label: "Sanchar Saathi: report suspected fraud calls and messages", href: "https://sancharsaathi.gov.in/" },
  ],
  "offer-letter-check": [{ label: "Ministry of Labour and Employment", href: "https://labour.gov.in/" }],
};

const ats = <Link href="/tools/ats-checker/">ATS score checker</Link>;
const builder = <Link href="/tools/resume-builder/">resume builder</Link>;
const pdfTest = <Link href="/tools/pdf-ats-test/">PDF readability test</Link>;
const format = <Link href="/tools/resume-format-for-freshers/">resume format for freshers</Link>;
const inHand = <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link>;
const redFlags = <Link href="/guides/fake-job-offer-red-flags/">fake job offer red flags</Link>;
const ghostGuide = <Link href="/guides/ghost-jobs/">what ghost jobs are</Link>;
const negotiate = <Link href="/guides/first-salary-negotiation-india/">first salary negotiation</Link>;
const jobs = <Link href="/jobs/">job search</Link>;

export const TOOL_HELP: Record<string, ToolHelp> = {
  "resume-builder": {
    summary: (
      <p>
        The FirstJobKit resume builder makes a one-page, single-column resume with real text that applicant tracking systems
        can read, and downloads it as a PDF. It saves as you type in your browser, needs no account and is free.
      </p>
    ),
    guide: (
      <>
        <h2>How to build a resume that gets read</h2>
        <ol>
          <li><strong>Start with contact details and education.</strong> Name, email, phone, city, one link (LinkedIn, GitHub or portfolio). Students and freshers put education near the top.</li>
          <li><strong>Add projects and experience as bullets.</strong> Each bullet starts with a verb, says what you did and ends with a result you can count. The tips under each bullet flag weak ones.</li>
          <li><strong>List skills by name.</strong> Use the words job posts use (“SQL”, “React”), not ratings or bars.</li>
          <li><strong>Check the preview stays on one page,</strong> then download the PDF and run it through the {pdfTest} to see what a parser reads.</li>
        </ol>
        <h2>Common mistakes</h2>
        <ul>
          <li>Two columns, tables or text inside images: many parsers read them out of order or not at all.</li>
          <li>A photo, date of birth or marital status: not needed for most jobs, and some employers must ignore them.</li>
          <li>One resume for every job. Match the words of each post with the {ats}.</li>
        </ul>
        <p>Not sure of the order? See the {format}, with a full sample.</p>
      </>
    ),
    faq: [
      ["Is this resume builder really free?", "Yes. Every template and the PDF download are free, with no watermark and no sign-up."],
      ["Where is my resume saved?", "In this browser’s local storage on your device. Download the JSON file to move it to another device or keep a backup."],
      ["Is the PDF ATS-friendly?", "It is a single-column PDF with real, selectable text and standard section headings, which is what applicant tracking systems read best."],
    ],
  },
  "bullet-checker": {
    summary: (
      <p>
        The FirstJobKit bullet point checker scores each resume bullet for a strong opening verb, a number or result, and
        length, then suggests a fix. Paste your bullets one per line; nothing is uploaded.
      </p>
    ),
    guide: (
      <>
        <h2>What a strong bullet looks like</h2>
        <p>A recruiter skims each bullet in a second or two. The ones that land follow one pattern: <em>verb + what you did + how + result</em>.</p>
        <ul>
          <li>Weak: “Responsible for the college fest website.”</li>
          <li>Strong: “Built the college fest website in React, used by 3,000 students for event registration.”</li>
        </ul>
        <h2>How the checker scores</h2>
        <ul>
          <li><strong>Opening verb:</strong> “Built”, “Reduced”, “Led” beat “Responsible for” or “Worked on”.</li>
          <li><strong>A number:</strong> users, time saved, size, rank or percentage. If you don’t have an exact figure, an honest estimate (“about 200 users”) is fine.</li>
          <li><strong>Length:</strong> one or two lines. Longer bullets get skipped.</li>
        </ul>
        <p>Then build the full page in the {builder} and match it to a job with the {ats}.</p>
      </>
    ),
    faq: [
      ["How many bullets should each job or project have?", "Two to four. Put the strongest first; drop any that repeat the same skill."],
      ["What if my work has no numbers?", "Count something real: people who used it, hours saved, pages, tickets closed, marks or rank. Never invent a figure."],
    ],
  },
  "job-decoder": {
    summary: (
      <p>
        The FirstJobKit job post decoder splits a job description into what is required, what is optional and what is
        missing, and flags warning signs like unpaid trials or vague pay, so you can decide quickly whether to apply.
      </p>
    ),
    guide: (
      <>
        <h2>How to read a job post</h2>
        <ul>
          <li><strong>Must-haves vs nice-to-haves.</strong> Posts mix the two. If you meet most of the required list, apply; few people meet every line.</li>
          <li><strong>Years of experience.</strong> “0–2 years” or “freshers” is open to you. An “entry-level” title that asks for 3+ years usually wants an experienced hire.</li>
          <li><strong>What is left out.</strong> No pay, no location or no team named is worth a question before you spend an evening on the application.</li>
        </ul>
        <h2>Warning signs</h2>
        <p>
          A fee for training or equipment, pay only “on commission”, or an interview on a chat app are common scam signs. Check
          anything suspicious with the <Link href="/tools/scam-checker/">job scam checker</Link> and read {redFlags}.
        </p>
      </>
    ),
    faq: [
      ["Should I apply if I don’t meet every requirement?", "Usually yes, if you meet most of the must-haves. Nice-to-haves are a wish list."],
      ["Does the decoder send the job post anywhere?", "No. It runs in your browser and nothing you paste leaves your device."],
    ],
  },
  "star-stories": {
    summary: (
      <p>
        The FirstJobKit STAR story builder turns your experiences into short Situation, Task, Action, Result answers for
        behavioural interview questions, and shows which common competencies still have no story.
      </p>
    ),
    guide: (
      <>
        <h2>The STAR method in one minute</h2>
        <ul>
          <li><strong>Situation:</strong> one sentence of context. Where, when, what was at stake.</li>
          <li><strong>Task:</strong> what you were responsible for.</li>
          <li><strong>Action:</strong> what <em>you</em> did, step by step. This is most of the answer; say “I”, not “we”.</li>
          <li><strong>Result:</strong> what changed, with a number if you have one, and what you learned.</li>
        </ul>
        <h2>Which stories to prepare</h2>
        <p>
          Five or six stories cover most behavioural rounds: a conflict, a failure, leading something, a tight deadline,
          learning something fast and going beyond your role. One story can answer several questions. Practise saying each in
          60 to 90 seconds with the <Link href="/tools/mock-interview/">mock interview timer</Link>.
        </p>
      </>
    ),
    faq: [
      ["Can freshers use college projects for STAR answers?", "Yes. Projects, internships, clubs, events and part-time work all count."],
      ["How long should a STAR answer be?", "About 60 to 90 seconds spoken. Keep the situation short and spend the time on your actions."],
    ],
  },
  tracker: {
    summary: (
      <p>
        The FirstJobKit application tracker keeps every job you apply to on one board, with its stage, next step and date.
        It is free, saved in your browser and exports to CSV for a spreadsheet.
      </p>
    ),
    guide: (
      <>
        <h2>Why track applications</h2>
        <p>
          After 20 applications it is easy to forget which company you heard from, who interviewed you or when to follow up.
          A board shows what needs action today and how many applications turn into interviews, which tells you whether to
          fix your resume or apply more widely.
        </p>
        <h2>A simple routine</h2>
        <ol>
          <li>Add each job the day you apply, with the link and the contact if you have one.</li>
          <li>Set a next step and date: follow up after about a week of silence (the <Link href="/tools/follow-up/">follow-up planner</Link> writes the email).</li>
          <li>Move cards as you hear back. If few applications reach a first call, rework your resume with the {ats}.</li>
        </ol>
      </>
    ),
    faq: [
      ["Is my data private?", "Yes. The board is stored in this browser only. Export to CSV to keep a copy or move devices."],
    ],
  },
  "pdf-ats-test": {
    summary: (
      <p>
        The FirstJobKit PDF readability test shows the plain text an applicant tracking system pulls from your resume PDF,
        in reading order, with a checklist of what could break it. The file stays on your device.
      </p>
    ),
    guide: (
      <>
        <h2>Why this matters</h2>
        <p>
          Many employers store resumes in an applicant tracking system that extracts the text before a recruiter searches it.
          If your name, dates or skills come out jumbled or missing, your resume can be skipped even when you match the job.
        </p>
        <h2>What usually goes wrong</h2>
        <ul>
          <li><strong>Two columns:</strong> lines from both columns get mixed together.</li>
          <li><strong>Text in images or icons:</strong> a skill bar or an icon for your phone number reads as nothing.</li>
          <li><strong>Headers and footers:</strong> contact details placed there are sometimes dropped.</li>
          <li><strong>Scanned PDFs:</strong> a photo of a page has no text at all.</li>
        </ul>
        <p>If the text comes out wrong, rebuild it in the {builder}, which exports a single-column PDF with real text.</p>
      </>
    ),
    faq: [
      ["Is my resume uploaded?", "No. The PDF is read in your browser; nothing is sent to a server."],
      ["Does a good result guarantee I pass an ATS?", "No tool can promise that, because every system differs. Clean, single-column text is the best you can control."],
    ],
  },
  "company-hiring": {
    summary: (
      <p>
        The FirstJobKit company hiring check shows how many roles a company has open in this site’s job list, at which
        levels, in which places, and how recently it posted, all from the company’s own career page.
      </p>
    ),
    guide: (
      <>
        <h2>How to use it</h2>
        <ul>
          <li><strong>Before applying:</strong> a company with recent postings at your level is actively hiring people like you.</li>
          <li><strong>Before an interview:</strong> the open roles show which teams are growing, a good question to ask.</li>
          <li><strong>When a post looks old:</strong> if the company has posted nothing new in months, check the job with the <Link href="/tools/ghost-job-checker/">ghost job checker</Link>.</li>
          <li><strong>When you do not have a company in mind:</strong> start with the <Link href="/guides/companies-hiring-most-in-india/">companies with the most open jobs in India</Link>.</li>
        </ul>
        <h2>What it covers</h2>
        <p>
          It covers companies whose career pages this site collects each day. A company missing here may still be hiring on
          another system, so check its own careers page too. Browse all openings in the {jobs}.
        </p>
      </>
    ),
    faq: [["Why is a company I know not listed?", "Its jobs may be on a hiring system this site does not read yet, or it may have no open roles today."]],
  },
  "ghost-job-checker": {
    summary: (
      <p>
        The FirstJobKit ghost job checker shows how long a job post has been up and looks for signs that no one is actively
        hiring for it, so you can spend your time on live openings.
      </p>
    ),
    guide: (
      <>
        <h2>Signs a job may be a ghost job</h2>
        <ul>
          <li>Posted many weeks ago and reposted with the same text.</li>
          <li>A vague description with no team, manager or start date.</li>
          <li>“Always accepting applications” or “building a talent pool”.</li>
          <li>The company has frozen hiring or laid people off, but the post stays up.</li>
        </ul>
        <h2>What to do</h2>
        <p>
          An old post is not always dead: some roles take months to fill. Apply if it fits, but also message someone on the
          team, and spend most of your effort on jobs posted in the last two weeks. Read more about {ghostGuide}.
        </p>
      </>
    ),
    faq: [["Is a ghost job a scam?", "Usually not. It is a real company listing a job it is not actively filling. A scam asks for money or personal data."]],
  },
  "jd-keywords": {
    summary: (
      <p>
        FirstJobKit’s keywords across job posts tool compares two to six job descriptions for the same kind of role and
        lists the skills and phrases they share, so you know what to put in your resume first.
      </p>
    ),
    guide: (
      <>
        <h2>Why compare several posts</h2>
        <p>
          One job post mixes the company’s own wish list with what the role really needs. The words that appear in most posts
          for the same role are the core of it: learn those first and make sure your resume uses the same terms.
        </p>
        <h2>How to use the result</h2>
        <ol>
          <li>Paste posts for one role and level, for example five junior data analyst posts.</li>
          <li>Add the shared skills you really have to your resume, in the words the posts use.</li>
          <li>For a specific application, check the match with the {ats}.</li>
        </ol>
        <p>For a wider view across thousands of posts, see <Link href="/tools/skills-in-demand/">skills in demand</Link>.</p>
      </>
    ),
  },
  "follow-up": {
    summary: (
      <p>
        The FirstJobKit follow-up planner tells you when to follow up after applying or interviewing, counted in working
        days, and writes the email. It can also save the reminders to your calendar.
      </p>
    ),
    guide: (
      <>
        <h2>When to follow up</h2>
        <ul>
          <li><strong>After an interview:</strong> a short thank-you the same day, then a check-in if you have heard nothing by the date they gave, or after about a week.</li>
          <li><strong>After applying:</strong> about a week later, only if you have a person to write to.</li>
          <li><strong>After an offer deadline passes:</strong> one polite message asking for an update.</li>
        </ul>
        <h2>Keep it short</h2>
        <p>
          Three or four sentences: thank them, restate your interest in one line, ask about next steps. Two follow-ups with no
          reply is a good place to stop and move on. Track it all in the <Link href="/tools/tracker/">application tracker</Link>.
        </p>
      </>
    ),
  },
  "skills-in-demand": {
    summary: (
      <p>
        FirstJobKit’s skills in demand counts the skills named in the newest job posts on this site for a field and level,
        so you can see what employers ask for now rather than guess.
      </p>
    ),
    guide: (
      <>
        <h2>How to use it</h2>
        <ul>
          <li><strong>Choosing what to learn:</strong> start with the skills at the top for your target role and level.</li>
          <li><strong>Writing your resume:</strong> use the same names the posts use (“Power BI”, not “dashboards tool”).</li>
          <li><strong>Picking a project:</strong> one project that uses two or three top skills beats a list of certificates.</li>
          <li><strong>Job hunting in India:</strong> see the <Link href="/guides/skills-in-demand-india/">most in-demand skills in India</Link>, counted from the full text of thousands of posts.</li>
        </ul>
        <p>
          The counts come from real postings on company career pages, collected daily. Compare a few specific posts with{" "}
          <Link href="/tools/jd-keywords/">keywords across job posts</Link>.
        </p>
      </>
    ),
  },
  "mock-interview": {
    summary: (
      <p>
        The FirstJobKit mock interview timer asks random interview questions and times your spoken answer. You can record
        yourself; the recording stays in this browser tab and is never uploaded.
      </p>
    ),
    guide: (
      <>
        <h2>How to practise</h2>
        <ol>
          <li>Pick a question set and a time limit (about two minutes suits most answers).</li>
          <li>Answer out loud as if the interviewer were there. Speaking is different from thinking an answer through.</li>
          <li>Play back the recording and rate yourself: did you answer the question, give an example and finish on time?</li>
        </ol>
        <h2>What to listen for</h2>
        <ul>
          <li>A clear first sentence that answers the question.</li>
          <li>A specific example, ideally in STAR form (build them with the <Link href="/tools/star-stories/">STAR story builder</Link>).</li>
          <li>Filler words and long pauses: they drop with a few rounds of practice.</li>
        </ul>
      </>
    ),
    faq: [["Does it need my microphone?", "Only if you choose to record. The browser asks first, and the audio stays on your device."]],
  },
  "aptitude-practice": {
    summary: (
      <p>
        FirstJobKit aptitude test practice gives free, timed quant, logical reasoning and verbal questions like those in
        online placement tests, with a worked answer for every question and your score by topic.
      </p>
    ),
    guide: (
      <>
        <h2>What online aptitude tests cover</h2>
        <ul>
          <li><strong>Quantitative:</strong> percentages, profit and loss, ratios, time and work, speed and distance, averages.</li>
          <li><strong>Logical reasoning:</strong> series, coding-decoding, blood relations, seating arrangements, syllogisms.</li>
          <li><strong>Verbal:</strong> reading comprehension, sentence correction, vocabulary.</li>
        </ul>
        <h2>How to prepare in two weeks</h2>
        <ol>
          <li>Take one timed set across all topics to find your weakest two.</li>
          <li>Practise those daily, reading every worked answer, even for questions you got right.</li>
          <li>Finish with full timed sets: speed matters, since many tests allow about a minute per question.</li>
        </ol>
        <p>
          After the test, the next round is usually an interview: see <Link href="/tools/interview-questions/freshers/">interview questions for freshers</Link>.
        </p>
      </>
    ),
    faq: [
      ["Is this aptitude test free?", "Yes, every question, timer and explanation is free with no sign-up."],
      ["Should I guess if I am unsure?", "Check the test’s rules first: some placement tests take marks off for wrong answers."],
    ],
  },
  "salary-converter": {
    summary: (
      <p>
        The FirstJobKit salary converter turns pay between hourly, daily, weekly, monthly and yearly figures, works out an
        internship stipend for the whole duration, and converts India LPA (lakhs per annum) to a monthly amount.
      </p>
    ),
    guide: (
      <>
        <h2>LPA to monthly, quickly</h2>
        <p>
          1 lakh is 1,00,000 rupees, so 6 LPA is ₹6,00,000 a year, or ₹50,000 a month before deductions. That gross monthly
          figure is not what reaches your bank: PF, professional tax and income tax come out first, and a CTC may include
          parts paid once a year. Use the {inHand} for the real monthly amount, or see{" "}
          <Link href="/guides/12-lpa-in-hand-salary/">12 LPA in hand, worked through</Link>.
        </p>
        <table>
          <thead>
            <tr><th>LPA</th><th>Per month, before deductions</th></tr>
          </thead>
          <tbody>
            <tr><td>3 LPA</td><td>₹25,000</td></tr>
            <tr><td>5 LPA</td><td>₹41,667</td></tr>
            <tr><td>8 LPA</td><td>₹66,667</td></tr>
            <tr><td>10 LPA</td><td>₹83,333</td></tr>
            <tr><td>12 LPA</td><td>₹1,00,000</td></tr>
            <tr><td>20 LPA</td><td>₹1,66,667</td></tr>
            <tr><td>30 LPA</td><td>₹2,50,000</td></tr>
          </tbody>
        </table>
        <h2>Monthly salary to LPA</h2>
        <p>
          Multiply your monthly pay by 12, then divide by 1,00,000. For example, ₹65,000 a month is ₹7,80,000 a year, or
          7.8 LPA.
        </p>
        <table>
          <thead>
            <tr><th>Per month, before deductions</th><th>LPA</th></tr>
          </thead>
          <tbody>
            <tr><td>₹25,000</td><td>3 LPA</td></tr>
            <tr><td>₹40,000</td><td>4.8 LPA</td></tr>
            <tr><td>₹50,000</td><td>6 LPA</td></tr>
            <tr><td>₹65,000</td><td>7.8 LPA</td></tr>
            <tr><td>₹80,000</td><td>9.6 LPA</td></tr>
            <tr><td>₹1,00,000</td><td>12 LPA</td></tr>
            <tr><td>₹1,50,000</td><td>18 LPA</td></tr>
          </tbody>
        </table>
        <h2>Hourly and yearly pay</h2>
        <p>
          Yearly pay to hourly depends on the hours you assume: 40 hours for 52 weeks is 2,080 hours a year, the usual US
          convention. Change the hours to match your contract.
        </p>
      </>
    ),
    faq: [
      ["How much is 6 LPA per month?", "₹50,000 a month before deductions. In-hand pay is lower after PF and tax."],
      ["Is ₹50,000 in hand the same as 6 LPA?", "No. 6 LPA is ₹50,000 a month before deductions. To get ₹50,000 in hand, your CTC has to be higher than 6 LPA."],
      ["What does CTC mean?", "Cost to company: everything the employer spends on you in a year, including parts you do not get as monthly pay."],
    ],
  },
  "scam-checker": {
    summary: (
      <p>
        The FirstJobKit job scam checker reads a job message, post or email for common fraud signs, such as fees, chat-app
        interviews and too-good-to-be-true pay, and explains each one. It runs in your browser.
      </p>
    ),
    guide: (
      <>
        <h2>The signs that matter most</h2>
        <ul>
          <li><strong>Any payment:</strong> registration, training, laptop, security deposit or “refundable” fee. Real employers do not charge you.</li>
          <li><strong>Task-based earning:</strong> liking videos or rating products for money, then a “deposit” to unlock higher-paying tasks.</li>
          <li><strong>Interview only on chat:</strong> a job offered over WhatsApp or Telegram without a call or a company email.</li>
          <li><strong>Pressure:</strong> “offer expires today”, or a request for OTPs, bank details or ID before any offer letter.</li>
        </ul>
        <h2>If you have been targeted</h2>
        <p>
          Stop replying and do not pay. In India, report it on the National Cyber Crime Reporting Portal or call 1930 as soon
          as possible, especially if money has moved. More examples are in {redFlags}.
        </p>
      </>
    ),
    faq: [
      ["Can the checker tell me a job is definitely real?", "No. It flags warning signs in the text. A message with no flags can still be a scam, so verify the company yourself."],
      ["Where do I report a job scam in India?", "On cybercrime.gov.in, or by calling the 1930 helpline."],
    ],
  },
  "offer-reply": {
    summary: (
      <p>
        FirstJobKit’s offer reply emails give you a short, polite email to accept a job offer, decline it, or ask for more
        time, in a warm or formal tone, with a subject line ready to copy.
      </p>
    ),
    guide: (
      <>
        <h2>Before you reply</h2>
        <ul>
          <li>Read the offer letter fully; check bonds, notice period and pay with the <Link href="/tools/offer-letter-check/">offer letter check</Link>.</li>
          <li>Work out the real monthly pay with the {inHand}.</li>
          <li>If you want to discuss pay, do it before accepting: see {negotiate}.</li>
        </ul>
        <h2>Tips for each reply</h2>
        <ul>
          <li><strong>Accepting:</strong> confirm the role, start date and salary in writing.</li>
          <li><strong>Declining:</strong> be brief and thankful; you may apply there again.</li>
          <li><strong>Asking for time:</strong> give a specific date, usually a few days to a week.</li>
        </ul>
      </>
    ),
  },
  "github-readme": {
    summary: (
      <p>
        The FirstJobKit GitHub profile README generator builds a clean README for your GitHub profile page: who you are,
        your skills, your best projects and how to reach you. Copy the Markdown or download README.md.
      </p>
    ),
    guide: (
      <>
        <h2>How to add it to GitHub</h2>
        <ol>
          <li>Create a public repository with exactly your GitHub username as its name.</li>
          <li>Add the README.md file from this tool to it.</li>
          <li>It now shows at the top of your GitHub profile.</li>
        </ol>
        <h2>What recruiters look for</h2>
        <ul>
          <li>Two or three pinned projects with a one-line description and a live link or screenshot.</li>
          <li>Skills named plainly, matching your resume.</li>
          <li>A way to contact you. Skip long badge walls and visitor counters.</li>
        </ul>
      </>
    ),
  },
  "take-home-pay": {
    summary: (
      <p>
        The FirstJobKit take-home pay calculator estimates monthly pay after tax and social contributions in eight
        countries, with a full breakdown. For India it splits a CTC offer into gross and in-hand pay.
      </p>
    ),
  },
};
