import Link from "next/link";

/**
 * Hand-written help for the landing pages people search for most: what the list covers and how to
 * apply well. Shown under the jobs. Keep every claim general and true; no stipend or salary figures
 * without a source.
 */
export interface SegmentGuide {
  heading: string;
  body: React.ReactNode;
}

const resume = <Link href="/tools/resume-builder/">resume builder</Link>;
const ats = <Link href="/tools/ats-checker/">ATS check</Link>;
const freshersFormat = <Link href="/tools/resume-format-for-freshers/">resume format for freshers</Link>;
const inHand = <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link>;
const scam = <Link href="/tools/scam-checker/">job scam checker</Link>;
const offerCheck = <Link href="/tools/offer-letter-check/">offer letter check</Link>;
const freshersQs = <Link href="/tools/interview-questions/freshers/">interview questions for freshers</Link>;
const aptitude = <Link href="/tools/aptitude-practice/">aptitude practice</Link>;
const sites = <Link href="/guides/best-job-sites-for-freshers-india/">job sites for freshers compared</Link>;
const redFlags = <Link href="/guides/fake-job-offer-red-flags/">fake job offer red flags</Link>;

const india: SegmentGuide = {
  heading: "How to use this list in India",
  body: (
    <>
      <p>
        These are openings in Indian cities posted on companies’ own hiring pages (Greenhouse, Lever, Ashby and similar
        hiring systems), not reposts from job portals. That means fewer duplicates and no recruiter in between: the Apply button
        opens the company’s own form.
      </p>
      <p>
        Most product companies and startups on this list screen with an online assessment or a short call before any
        interview, so keep your resume to one page and match its words to the job post with the {ats}. Before you accept,
        work out your monthly pay with the {inHand}; a CTC figure includes parts you never receive each month.
      </p>
      <p>
        Not sure where to start? See the <Link href="/guides/companies-hiring-most-in-india/">companies with the most open jobs in India</Link>,{" "}
        the <Link href="/guides/skills-in-demand-india/">skills India posts ask for most</Link> and{" "}
        <Link href="/guides/remote-jobs-open-to-india/">how many remote jobs accept people in India</Link>.
      </p>
      <p>
        A real employer never asks for a fee for training, a laptop or “registration”. If a message does, check it with the{" "}
        {scam} and read our list of {redFlags}.
      </p>
    </>
  ),
};

const freshersIndia: SegmentGuide = {
  heading: "For freshers in India",
  body: (
    <>
      <p>
        This list combines internships, graduate programmes, new grad and entry-level roles in India. Jobs that quietly ask
        for 2 or more years of experience are marked, so you can skip the ones written for experienced hires.
      </p>
      <p>
        Freshers are judged mostly on projects, skills and the first screening round. Use the {freshersFormat} (education
        and projects first, one page), practise with {aptitude} for online tests, and read the {freshersQs} before your
        first call. If you are comparing portals too, see {sites}.
      </p>
      <p>
        Your first offer will usually be quoted as CTC in lakhs per annum. Put it in the {inHand} to see the monthly amount,
        and run the {offerCheck} on the letter before you sign. A fee request at any stage is a scam: see {redFlags}.
      </p>
    </>
  ),
};

const internshipsIndia: SegmentGuide = {
  heading: "Applying for internships in India",
  body: (
    <>
      <p>
        These internships are posted by companies on their own career pages, so the listing, the stipend if stated and the
        duration come straight from the employer. Many summer and winter internships open 3 to 6 months ahead, so check
        back often or set up <Link href="/alerts/">job alerts</Link>.
      </p>
      <p>
        Interns are mostly picked on projects and a short assessment. Put your strongest project at the top of a one-page
        resume (see the {freshersFormat}), and keep a GitHub or portfolio link that opens without a login. A genuine
        internship never asks you to pay for a certificate or a seat: see {redFlags}.
      </p>
    </>
  ),
};

const remoteInternships: SegmentGuide = {
  heading: "About remote internships",
  body: (
    <>
      <p>
        A remote internship can still be limited to one country or time zone because of payroll and tax rules. The location
        under each title shows where the company can hire; “Remote” with a country name means remote within that country. In India? See{" "}
        <Link href="/guides/remote-jobs-open-to-india/">which remote jobs are open to you</Link>.
      </p>
      <p>
        Remote teams hire on written work, so a clear resume, a short note on what you built and a link that works matter
        more than usual. Remote “internships” that charge a fee or pay only in certificates are a common scam; check any
        offer with the {scam}.
      </p>
    </>
  ),
};

const remoteJobs: SegmentGuide = {
  heading: "What “remote” means on this list",
  body: (
    <>
      <p>
        Most remote jobs are limited to one country or region because of payroll and tax rules. The location under each title
        shows where the company can hire. If it says only “Remote”, read the whole post before you apply: the limit is often in
        the last lines.
      </p>
      <p>
        In India? We counted <Link href="/guides/remote-jobs-open-to-india/">how many remote jobs are open to you</Link>, and
        the <Link href="/jobs/remote-jobs-in-india/">remote jobs in India</Link> page lists them.
      </p>
    </>
  ),
};

const remoteIndia: SegmentGuide = {
  heading: "About these remote jobs",
  body: (
    <>
      <p>
        Every job here names India, alone or with other countries, as a place you can work from. Some are with Indian
        companies. Others are with foreign companies that hire through an India office, through a partner that employs you
        on their behalf, or as a contractor. Ask which one it is before you accept, because PF, leave and tax depend on it.
      </p>
      <p>
        Read <Link href="/guides/remote-jobs-open-to-india/">how to tell if a remote job is open to India</Link> for what labels such as
        “Remote US” and “Worldwide” mean, with a message you can send the recruiter. If anyone asks for a fee or a deposit, check the
        message with the {scam}.
      </p>
    </>
  ),
};

const softwareEarly: SegmentGuide = {
  heading: "Getting a first software job",
  body: (
    <>
      <p>
        Junior and new grad software roles usually start with an online coding test, then one or two technical interviews.
        The jobs marked “Asks 2+ years” want experience despite the title; the rest are open to recent graduates.
      </p>
      <p>
        List two or three projects with what you built, the stack and a measurable result, and use the {ats} against each
        job post. The {resume} makes a one-page PDF that applicant tracking systems can read.
      </p>
    </>
  ),
};

const aiInternships: SegmentGuide = {
  heading: "What AI and ML internships look for",
  body: (
    <>
      <p>
        These are internships classed as AI or machine learning from the job title and description: research internships,
        ML engineering, applied AI and data roles that work with models. Research internships often ask for a paper, a
        thesis topic or university enrolment; engineering internships ask more for Python, deep learning frameworks and
        shipped projects.
      </p>
      <p>
        Put one model or AI project at the top of your resume with the data, the method and a result you can measure. Many
        of these postings list the exact frameworks they use, so compare your resume against the post with the {ats}.
      </p>
    </>
  ),
};

const dataInternships: SegmentGuide = {
  heading: "What data internships look for",
  body: (
    <p>
      Data analyst and data science internships almost always test SQL and spreadsheets, and often Python and basic
      statistics. A small project with a real dataset, a clear question and a chart of the answer is the strongest thing a
      student resume can show. Use the {ats} to make sure the tools named in the post appear in your resume.
    </p>
  ),
};

const softwareInternships: SegmentGuide = {
  heading: "Applying for software engineering internships",
  body: (
    <p>
      Large companies open summer internships early, often in the autumn before, and many close once they have enough
      applicants. Apply in the first weeks a posting is up, keep your resume to one page, and practise timed coding
      problems before the online assessment. The {resume} and {ats} are free and run in your browser.
    </p>
  ),
};

const visa: SegmentGuide = {
  heading: "How visa sponsorship is marked",
  body: (
    <p>
      A job is listed here only when its description says the company sponsors a work visa. Most postings
      say nothing either way, so this list is a starting point, not every company that sponsors. Before you apply, read
      the posting itself; some sponsor only for senior roles or only for specific countries.
    </p>
  ),
};

const ukGrad: SegmentGuide = {
  heading: "About graduate jobs in the UK",
  body: (
    <p>
      This list covers graduate schemes, graduate and junior roles and internships in the United Kingdom, from employers’
      own hiring pages. Many UK graduate schemes open in the autumn for the next year’s start and use online tests and a
      video interview before an assessment centre. If you need a visa, check the{" "}
      <Link href="/jobs/visa-sponsorship-jobs/">jobs with visa sponsorship</Link> too.
    </p>
  ),
};

const usEntry: SegmentGuide = {
  heading: "About entry-level jobs in the US",
  body: (
    <p>
      These are internships, new grad and entry-level roles in the United States from company career pages. Many US
      postings state a pay range, shown on each listing when present. If you are an international student, filter for
      visa sponsorship in the full search, and read each posting: some roles are open only to people already authorised
      to work in the US.
    </p>
  ),
};

export const SEGMENT_GUIDES: Record<string, SegmentGuide> = {
  "jobs-in-india": india,
  "fresher-jobs-in-india": freshersIndia,
  "internships-in-india": internshipsIndia,
  "remote-jobs": remoteJobs,
  "remote-jobs-in-india": remoteIndia,
  "remote-internships": remoteInternships,
  "remote-entry-level-jobs": remoteInternships,
  "entry-level-software-jobs": softwareEarly,
  "software-engineer-new-grad": softwareEarly,
  "ai-ml-internships": aiInternships,
  "data-science-internships": dataInternships,
  "software-engineering-internships": softwareInternships,
  "visa-sponsorship-jobs": visa,
  "graduate-jobs-uk": ukGrad,
  "entry-level-jobs-usa": usEntry,
};
