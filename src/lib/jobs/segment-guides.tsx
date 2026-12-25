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


// ---------------------------------------------------------------- more pages: each its own note

const takeHome = <Link href="/tools/take-home-pay/">take-home pay calculator</Link>;
const converter = <Link href="/tools/salary-converter/">salary converter</Link>;
const visaGuide = <Link href="/guides/visa-sponsorship-for-new-grads/">how visa sponsorship works for new grads</Link>;
const visaJobs = <Link href="/jobs/visa-sponsorship-jobs/">jobs that say they sponsor a visa</Link>;
const ghost = <Link href="/guides/ghost-jobs/">ghost jobs</Link>;
const negotiate = <Link href="/tools/negotiation-script/">negotiation script</Link>;
const star = <Link href="/tools/star-stories/">STAR answer builder</Link>;
const iq = (slug: string, label: string) => <Link href={`/tools/interview-questions/${slug}/`}>{label}</Link>;

/** Country pages: where the take-home calculator covers the country, say so. */
const TAKE_HOME_COUNTRIES = new Set(["the United States", "the United Kingdom", "Germany", "Canada", "Ireland", "Australia", "Singapore"]);
function countryGuide(country: string): SegmentGuide {
  return {
    heading: `Applying for jobs in ${country}`,
    body: (
      <>
        <p>
          Most employers in {country} hire people who already have the right to work there. A posting is marked “Visa
          sponsorship” only when it says so; most say nothing either way, so ask the recruiter early if you need one. To see
          only the postings that offer it, use {visaJobs}, and read {visaGuide}.
        </p>
        <p>
          When a company publishes a pay range it is shown in the local currency.{" "}
          {TAKE_HOME_COUNTRIES.has(country) ? <>Work out what reaches your bank account after tax with the {takeHome}, or</> : <>Compare it</>}{" "}
          with your current pay in the {converter}. If a role has been open for months, it may be a {ghost} posting: check the date
          under each title.
        </p>
      </>
    ),
  };
}

function regionGuide(region: string, countries: string): SegmentGuide {
  return {
    heading: `About jobs in ${region}`,
    body: (
      <p>
        This list covers {countries}. Hiring rules differ by country, so read the location under each title: “Remote” followed
        by a country usually means remote within that country only. Postings that say they sponsor a visa are marked, and
        pay is shown in the local currency when the company publishes it; the {converter} puts it in yours.
      </p>
    ),
  };
}

function cityGuide(city: string): SegmentGuide {
  return {
    heading: `Fresher jobs in ${city}: how this list is made`,
    body: (
      <>
        <p>
          These are internships, new grad and entry-level roles whose location names {city}, taken from companies’ own career
          pages. Companies that list only “India” or “Remote, India” are not on this page; see{" "}
          <Link href="/jobs/fresher-jobs-in-india/">fresher jobs in India</Link> and{" "}
          <Link href="/jobs/remote-jobs-in-india/">remote jobs in India</Link> for those.
        </p>
        <p>
          Before you accept an offer in {city}, turn the CTC into monthly pay with the {inHand} and run the {offerCheck}. A
          fee for training, a laptop or “registration” means a scam: see {redFlags}.
        </p>
      </>
    ),
  };
}

const field = (heading: string, body: React.ReactNode): SegmentGuide => ({ heading, body: <p>{body}</p> });

const fieldGuides: Record<string, SegmentGuide> = {
  "software-engineering-jobs": field("What software teams screen for", <>Most software hiring starts with an online coding test or a take-home task, then a technical call on data structures, system design for senior roles, and one behavioural round. Link a GitHub profile with one project you can explain end to end, and practise with the {iq("software-engineer", "software engineer interview questions")}.</>),
  "data-jobs": field("What data hiring looks for", <>Data analyst roles usually test SQL and spreadsheet skills in a timed task; data science roles add statistics and a modelling case. Show one project with a real dataset, the question you asked and the decision it led to, and prepare with the {iq("data-analyst", "data analyst interview questions")}.</>),
  "ai-ml-jobs": field("What AI and ML roles ask for", <>AI and ML postings split into research roles, which ask for papers or a graduate degree, and engineering roles, which ask for shipping models: data pipelines, evaluation and serving. Say which one you are applying for, and link work that shows results on a held-out test set rather than a tutorial notebook.</>),
  "design-jobs": field("What design hiring looks for", <>Design roles are decided on the portfolio. Two or three case studies that show the problem, your options and why you chose one beat ten finished screens. Expect a portfolio review and often a short design exercise; the {iq("ux-designer", "UX designer interview questions")} cover both.</>),
  "product-jobs": field("What product interviews test", <>Product manager interviews usually cover product sense (improve or design a product), metrics (what you would measure and why), and stories about working with engineers and designers. Prepare three examples with the {star} and read the {iq("product-manager", "product manager interview questions")}.</>),
  "marketing-jobs": field("What marketing roles ask for", <>Marketing postings ask for numbers: campaigns you ran, the budget, and what changed (sign-ups, cost per lead, revenue). Put one result with a figure in each resume bullet, and prepare with the {iq("marketing", "marketing interview questions")}.</>),
  "sales-jobs": field("What sales hiring looks for", <>Sales roles hire on targets met and how you got there. Expect a role-play or a mock call and questions on your pipeline. Know your quota attainment for each role, and practise with the {iq("sales", "sales interview questions")}. Ask how commission is paid before you accept.</>),
  "finance-jobs": field("What finance and accounting roles ask for", <>Finance roles test accuracy and tools: Excel modelling, reconciliations and, for many roles, a professional qualification. Mention the systems you have used by name, and prepare with the {iq("finance", "finance and accounting interview questions")}.</>),
  "operations-jobs": field("What operations roles ask for", <>Operations postings cover supply chain, business operations and programme roles. Interviews ask how you fixed a broken process: what you measured before and after. The {iq("operations", "operations interview questions")} have examples of what to cover.</>),
  "hardware-engineering-jobs": field("About hardware and engineering roles", <>Hardware, electrical and mechanical roles usually ask for hands-on work with named tools (CAD, simulation, lab equipment) and often a degree in the field. List the tools and the parts you designed or tested, and be ready to walk through a design decision in detail.</>),
  "research-jobs": field("About research and science roles", <>Research roles are often tied to a grant or a lab, so read who leads the team and what they publish. Many ask for a graduate degree; the ones open to new graduates usually say research assistant or associate in the title.</>),
  "customer-support-jobs": field("What support roles ask for", <>Support roles hire on clear writing and calm problem solving, and often include a written test reply to a difficult customer. Check the shift times and the language requirement in the posting, and prepare with the {iq("customer-success", "customer success interview questions")}.</>),
  "hr-jobs": field("About HR and people roles", <>HR postings range from recruiting coordinators to people partners and payroll. Recruiting roles ask for hiring numbers (roles filled, time to hire); people-partner roles ask for examples of handling a difficult employee case. Mention the HR systems you have used.</>),
  "legal-jobs": field("About legal roles", <>Legal roles almost always ask for a law degree and, for practising roles, admission to the bar where the job is. Paralegal and legal operations roles are the usual way in without full admission.</>),
};

const levelGuides: Record<string, SegmentGuide> = {
  internships: field("How internship hiring works", <>Many companies open summer internships months ahead and close them early, so apply as soon as a posting appears and set up <Link href="/alerts/">job alerts</Link>. Interns are picked mostly on projects and a short test; put your best project first on a one-page resume (see the {freshersFormat}). A real internship never asks you to pay.</>),
  "new-grad-jobs": field("About new grad jobs", <>New grad roles are for people finishing a degree or within about a year of it. Many list the graduation years they accept; check the posting before applying. Applications often open in batches, and the first round is usually an online test, so practise with {aptitude} and the {freshersQs}.</>),
  "entry-level-jobs": field("About entry-level jobs", <>Entry-level roles are open to people with little or no experience, but some postings still ask for 2 or more years. Those are marked on this list so you can skip them. Match your resume to each posting with the {ats}.</>),
  apprenticeships: field("About apprenticeships", <>Apprenticeships combine paid work with training, often towards a qualification. Rules differ by country: in the UK, for example, many are open to people of any age without a degree. Check the length, the training provider and the pay in each posting.</>),
  "early-career-jobs": field("About this early-career list", <>This page combines internships, apprenticeships, new grad and entry-level roles in one list, newest first. Postings that ask for 2 or more years despite the level are marked. For one level only, use the <Link href="/jobs/internships/">internships</Link>, <Link href="/jobs/new-grad-jobs/">new grad</Link> or <Link href="/jobs/entry-level-jobs/">entry-level</Link> pages.</>),
  "mid-level-jobs": field("Applying at mid level", <>Mid-level roles usually ask for about 3 to 6 years and expect you to own work without close supervision. Lead each resume bullet with a result you owned, and prepare two or three stories with the {star}. Before you accept, compare offers with the <Link href="/tools/offer-compare/">offer comparison</Link>.</>),
  "senior-jobs": field("Applying for senior roles", <>Senior roles are judged on scope: the size of the problems you solved and the people you helped. Expect deeper design or strategy rounds. Many senior postings publish a pay range where the law requires it; use the {negotiate} to ask for the top of it.</>),
  "manager-jobs": field("About lead and manager roles", <>Lead, manager and director roles add rounds on hiring, feedback and handling conflict. Prepare examples of a hire you made, a person you helped improve and a decision you reversed, and ask how many people report to the role.</>),
};

const workGuides: Record<string, SegmentGuide> = {
  "hybrid-jobs": field("What hybrid means on this list", <>A job is hybrid when the posting asks for some days in the office. The number of days varies and some companies change it later, so ask in the first call and get it in the offer letter. The location under each title is the office you would go to.</>),
  "jobs-with-salary": field("About jobs that show the salary", <>These postings publish a pay range, often because local law requires it (several US states, for example). The range is what the company expects to pay for the role; aim for the upper half if you meet every requirement, using the {negotiate}. Convert hourly or monthly figures with the {converter}.</>),
};

const popularGuides: Record<string, SegmentGuide> = {
  "senior-software-engineer-jobs": field("What senior software interviews add", <>Senior software interviews usually add a system design round and questions on technical decisions you led. Prepare one design you can draw end to end with its trade-offs, and read the {iq("software-engineer", "software engineer interview questions")}.</>),
  "product-management-internships": field("About product management internships", <>Product internships are few and competitive, and many go to students who have built something: a side project with users, a club product or a hackathon entry. Show what you shipped and the numbers it moved, and read the {iq("product-manager", "product manager interview questions")}.</>),
  "design-internships": field("About design internships", <>Design interns are picked on the portfolio. Two case studies that show research, options and the final choice are enough. Make sure the portfolio link opens without a login, and practise with the {iq("ux-designer", "UX designer interview questions")}.</>),
  "marketing-internships": field("About marketing internships", <>Marketing internships favour people who can show work: a social account you grew, a newsletter, or a campaign for a club, with numbers. Put the result first in each bullet and prepare with the {iq("marketing", "marketing interview questions")}.</>),
  "finance-internships": field("About finance internships", <>Finance internships, especially in banking, often open far ahead of the start date and fill early. Expect numerical tests and questions on accounting basics; the {iq("finance", "finance and accounting interview questions")} cover the common ones.</>),
};

const COUNTRY_PAGES: Record<string, string> = {
  "jobs-in-united-states": "the United States", "jobs-in-united-kingdom": "the United Kingdom", "jobs-in-germany": "Germany",
  "jobs-in-canada": "Canada", "jobs-in-netherlands": "the Netherlands", "jobs-in-france": "France", "jobs-in-spain": "Spain",
  "jobs-in-ireland": "Ireland", "jobs-in-australia": "Australia", "jobs-in-singapore": "Singapore", "jobs-in-poland": "Poland",
  "jobs-in-portugal": "Portugal", "jobs-in-brazil": "Brazil", "jobs-in-japan": "Japan", "jobs-in-uae": "the UAE",
};
const countryGuides = Object.fromEntries(
  Object.entries(COUNTRY_PAGES).map(([slug, name]) => [slug, countryGuide(name)]),
);

const regionGuides: Record<string, SegmentGuide> = {
  "jobs-in-europe": regionGuide("Europe", "the EU and the rest of Europe except the UK and Ireland, which have their own pages"),
  "jobs-in-asia-pacific": regionGuide("Asia Pacific", "East, South-East, South and Central Asia (India has its own page), Australia and New Zealand"),
  "jobs-in-latin-america": regionGuide("Latin America", "Mexico, Central and South America and the Caribbean"),
  "jobs-in-middle-east-africa": regionGuide("the Middle East and Africa", "the Gulf states, the wider Middle East and Africa"),
};

const CITY_PAGES: Record<string, string> = {
  "fresher-jobs-in-bangalore": "Bengaluru", "fresher-jobs-in-hyderabad": "Hyderabad", "fresher-jobs-in-pune": "Pune",
  "fresher-jobs-in-chennai": "Chennai", "fresher-jobs-in-mumbai": "Mumbai", "fresher-jobs-in-delhi-ncr": "Delhi NCR",
};
const cityGuides = Object.fromEntries(Object.entries(CITY_PAGES).map(([slug, city]) => [slug, cityGuide(city)]));

export const SEGMENT_GUIDES: Record<string, SegmentGuide> = {
  ...fieldGuides,
  ...levelGuides,
  ...workGuides,
  ...popularGuides,
  ...countryGuides,
  ...regionGuides,
  ...cityGuides,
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
