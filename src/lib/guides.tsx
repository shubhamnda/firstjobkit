import { DATA_GUIDES, Ext, L } from "./guides-data";

/**
 * Guides: plain answers to the questions people search while looking for a job. Each one
 * links to the tools and job lists that act on it. `updated` is the date the facts were last
 * checked by hand; it is the guide's sitemap lastmod and the date shown on the page.
 */
export interface Guide {
  slug: string;
  /** h1 and title */
  title: string;
  /** a shorter document title when `title` is over 60 characters (search results cut it off) */
  seoTitle?: string;
  /** meta description, under 155 characters */
  description: string;
  /** one or two sentences under the h1 */
  lead: string;
  /** YYYY-MM-DD first published */
  published: string;
  /** YYYY-MM-DD the facts were last checked */
  updated: string;
  /** for guides built on counted data: what was counted, and when */
  dataDate?: { label: string; date: string };
  /** share card: the small line above the title, and a shorter title */
  kicker?: string;
  shareTitle?: string;
  /** a two- or three-sentence answer, quoted by search and AI answers */
  summary: React.ReactNode;
  body: React.ReactNode;
  sources?: { label: string; href: string }[];
}

export const GUIDES: Guide[] = [
  ...DATA_GUIDES,
  {
    slug: "best-job-sites-for-freshers-india",
    title: "Best job sites for freshers in India, compared",
    description: "Naukri, LinkedIn, Internshala, Indeed, Foundit and company career pages compared for freshers in India: what each is good for and how to use them.",
    lead: "Where freshers in India actually find jobs and internships, what each site is good at, and how to split your time between them.",
    published: "2026-12-14",
    updated: "2026-12-14",
    summary: (
      <p>
        No single job site has every fresher job in India. Use LinkedIn for referrals and company news, Naukri and Foundit for
        the widest list of Indian openings, Internshala for internships and small companies, and company career pages (which
        FirstJobKit collects daily) to apply directly without a recruiter in between.
      </p>
    ),
    body: (
      <>
        <h2>The sites at a glance</h2>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr><th>Site</th><th>Best for</th><th>Watch out for</th></tr>
            </thead>
            <tbody>
              <tr><td>Naukri (and Naukri Campus)</td><td>The largest number of Indian listings, recruiters searching resumes</td><td>Consultancy reposts of the same job; keep your profile updated or it sinks</td></tr>
              <tr><td>LinkedIn</td><td>Referrals, following companies, recruiters who post openings</td><td>Easy Apply jobs get hundreds of applicants; a referral works better</td></tr>
              <tr><td>Internshala</td><td>Internships with the stipend shown, fresher jobs at startups</td><td>Quality varies; check the company before you start work</td></tr>
              <tr><td>Indeed</td><td>Searching many sources at once, including smaller employers</td><td>Duplicate and expired listings</td></tr>
              <tr><td>Foundit (formerly Monster India)</td><td>Another large Indian listing pool, campus and walk-in drives</td><td>Overlap with Naukri</td></tr>
              <tr><td>Company career pages</td><td>Applying straight to the employer, roles that never reach portals</td><td>Hard to check hundreds of pages yourself; that is what <L href="/jobs/fresher-jobs-in-india/">FirstJobKit’s fresher list</L> does</td></tr>
              <tr><td>National Career Service (ncs.gov.in)</td><td>Government-run listings and job fairs</td><td>Fewer private tech roles</td></tr>
            </tbody>
          </table>
        </div>

        <h2>How to split your week</h2>
        <ol>
          <li><strong>Daily, 15 minutes:</strong> check new postings from the last few days on <L href="/jobs/fresher-jobs-in-india/">company career pages</L> and one portal. Early applicants get read.</li>
          <li><strong>Twice a week:</strong> ask for one or two referrals on LinkedIn for roles you have already found. The <L href="/tools/outreach-messages/">referral message templates</L> help.</li>
          <li><strong>Once a week:</strong> update your Naukri profile and resume so recruiter searches find you.</li>
        </ol>

        <h2>Apply the same way everywhere</h2>
        <p>
          Whichever site you use, recruiters see the same thing: your resume. Keep it to one page in the{" "}
          <L href="/tools/resume-format-for-freshers/">fresher resume format</L>, check it against each job post with the{" "}
          <L href="/tools/ats-checker/">ATS score checker</L>, and track every application in one place with the{" "}
          <L href="/tools/tracker/">application tracker</L>.
        </p>

        <h2>One rule on every site</h2>
        <p>
          No genuine employer or job site charges you to apply, interview or join. A fee request is a scam, whichever platform it
          came from: see <L href="/guides/fake-job-offer-red-flags/">fake job offer red flags</L>.
        </p>

        <h2>Find fresher jobs by city</h2>
        <ul>
          <li><L href="/jobs/fresher-jobs-in-bangalore/">Bengaluru</L>, <L href="/jobs/fresher-jobs-in-hyderabad/">Hyderabad</L>, <L href="/jobs/fresher-jobs-in-pune/">Pune</L></li>
          <li><L href="/jobs/fresher-jobs-in-chennai/">Chennai</L>, <L href="/jobs/fresher-jobs-in-mumbai/">Mumbai</L>, <L href="/jobs/fresher-jobs-in-delhi-ncr/">Delhi NCR</L></li>
          <li><L href="/jobs/internships-in-india/">Internships in India</L> and <L href="/jobs/remote-internships/">remote internships</L></li>
        </ul>
      </>
    ),
    sources: [{ label: "National Career Service, Ministry of Labour and Employment", href: "https://www.ncs.gov.in/" }],
  },
  {
    slug: "fake-job-offer-red-flags",
    title: "Fake job offer red flags: how to spot a job scam in India",
    description: "The signs of a fake job offer in India: fees, task-based scams, chat-only interviews and fake offer letters, plus how to verify a company and report fraud.",
    lead: "The warning signs behind most job scams aimed at students and freshers in India, how to check an offer, and where to report it.",
    published: "2026-12-14",
    updated: "2026-12-14",
    summary: (
      <p>
        A real employer never asks you to pay to apply, train, get equipment or join. The most common job scams in India
        start with a message on WhatsApp or Telegram, pay small amounts for simple online tasks, then demand a deposit. If
        you have lost money, report it at once on cybercrime.gov.in or by calling 1930.
      </p>
    ),
    body: (
      <>
        <h2>Red flags</h2>
        <ol>
          <li><strong>Any fee.</strong> Registration, training, a “refundable” security deposit, a laptop, a uniform, a background check you pay for. Stop here.</li>
          <li><strong>Task-based “part-time jobs”.</strong> Like videos, rate hotels or review products for money. Small payouts come first to build trust, then a “deposit” or “VIP task” you must pay for. The Government has blocked over a hundred websites running these schemes.</li>
          <li><strong>Hiring only on chat.</strong> An offer over WhatsApp or Telegram, with no call, no interview and no company email address.</li>
          <li><strong>Pay far above the market</strong> for no experience and a few hours a day.</li>
          <li><strong>Requests for OTPs, bank logins, UPI PINs or ID scans</strong> before any written offer. No employer needs your OTP.</li>
          <li><strong>A rushed deadline:</strong> “join today or lose the seat”.</li>
          <li><strong>Overseas jobs through unregistered agents.</strong> Fake “data entry” or “customer support” jobs in Southeast Asia have been used to traffic people into scam centres.</li>
        </ol>

        <h2>How to check a job offer</h2>
        <ul>
          <li>Find the same job on the company’s own careers page. If it is not there, ask the company through the contact on its official website, not the number that messaged you.</li>
          <li>Check the sender’s email domain matches the company’s website. Offers from free email accounts are a warning sign.</li>
          <li>For overseas jobs, use only recruiting agents registered on the Government’s eMigrate portal.</li>
          <li>Paste the message into the <L href="/tools/scam-checker/">job scam checker</L>, and run any offer letter through the <L href="/tools/offer-letter-check/">offer letter check</L>.</li>
        </ul>

        <h2>If you have been targeted</h2>
        <ol>
          <li>Stop replying. Do not pay anything more to “recover” money; that is a second scam.</li>
          <li>If money has moved, call <strong>1930</strong> or file a complaint on <Ext href="https://cybercrime.gov.in/">cybercrime.gov.in</Ext> as soon as possible. Speed helps banks hold the funds.</li>
          <li>Report the number or message on <Ext href="https://sancharsaathi.gov.in/">Sancharsaathi</Ext> (Chakshu).</li>
          <li>Keep screenshots of chats, payment IDs and profiles.</li>
        </ol>

        <p>
          Every job on <L href="/jobs/">FirstJobKit’s job search</L> links to the company’s own posting, and applying is always
          free.
        </p>
      </>
    ),
    sources: [
      { label: "National Cyber Crime Reporting Portal (helpline 1930)", href: "https://cybercrime.gov.in/" },
      { label: "Sanchar Saathi: Chakshu, report fraud calls and messages", href: "https://sancharsaathi.gov.in/" },
      { label: "eMigrate: registered recruiting agents for overseas jobs", href: "https://emigrate.gov.in/" },
    ],
  },
  {
    slug: "first-salary-negotiation-india",
    title: "How to negotiate your first salary in India",
    description: "How freshers in India can negotiate a first job offer: when it works, what to ask for besides CTC, and a short script to use on a call or email.",
    lead: "Most fresher offers in India have little room on base pay, but more than people think on joining date, bonus, relocation and clauses. Here is how to ask.",
    published: "2026-12-14",
    updated: "2026-12-14",
    summary: (
      <p>
        You can negotiate a first offer, politely and once, especially when you have another offer, a scarce skill or
        relevant internship experience. Mass campus hiring often has fixed pay, so ask instead about joining bonus,
        relocation, the bond, the notice period or the joining date. Always compare the in-hand amount, not the CTC.
      </p>
    ),
    body: (
      <>
        <h2>When negotiating works</h2>
        <ul>
          <li><strong>Off-campus offers at startups and product companies:</strong> pay bands are wider.</li>
          <li><strong>A competing offer:</strong> the strongest reason to ask. Be honest about it.</li>
          <li><strong>Relevant experience:</strong> a paid internship in the same work, or a skill the team is short of.</li>
        </ul>
        <p>Mass campus offers for a batch of hundreds usually have one fixed package; pushing on base pay rarely works there.</p>

        <h2>Know your number first</h2>
        <ol>
          <li>Turn the CTC into monthly in-hand pay with the <L href="/tools/in-hand-salary-calculator/">in-hand salary calculator</L>. See <L href="/guides/12-lpa-in-hand-salary/">a 12 LPA offer worked through</L>.</li>
          <li>Compare offers line by line (variable pay, joining bonus, insurance, location) with the <L href="/tools/offer-compare/">offer comparison</L>.</li>
          <li>Read the letter for bonds and long notice periods with the <L href="/tools/offer-letter-check/">offer letter check</L>.</li>
        </ol>

        <h2>What to ask for besides base pay</h2>
        <ul>
          <li>A joining bonus or relocation allowance.</li>
          <li>Removing or shortening a training bond.</li>
          <li>A later joining date to finish exams, or an earlier one to start sooner.</li>
          <li>A review of pay after six months, in writing.</li>
        </ul>

        <h2>A short script</h2>
        <blockquote>
          <p>
            “Thank you for the offer, I’m excited about the role. I have another offer at a higher in-hand amount, but I’d
            prefer to join you. Is there any flexibility on the fixed pay or a joining bonus? If not, could we look at
            relocation support?”
          </p>
        </blockquote>
        <p>
          Ask once, by call or email, then accept or decline gracefully. The <L href="/tools/negotiation-script/">negotiation
          script tool</L> writes a version for your situation, and <L href="/tools/offer-reply/">offer reply emails</L> handle
          the acceptance.
        </p>
      </>
    ),
  },
  {
    slug: "ghost-jobs",
    title: "Ghost jobs: what they are and how to avoid wasting applications",
    seoTitle: "Ghost jobs: what they are and how to avoid them",
    description: "Ghost jobs are postings a company is not actively filling. How to spot one, why companies leave them up, and where to spend your applications instead.",
    lead: "Why some job posts stay up for months with no one hired, how to tell, and how to put your time into openings that are live.",
    published: "2026-12-14",
    updated: "2026-12-14",
    summary: (
      <p>
        A ghost job is a posting for a role the company is not actively filling: it was filled, frozen or is kept up to
        collect resumes. Signs include a post that is many weeks old, reposted with the same text, and vague about the team.
        Apply to fresh posts first, and use FirstJobKit’s ghost job checker to see how long a post has been up.
      </p>
    ),
    body: (
      <>
        <h2>Why companies leave jobs up</h2>
        <ul>
          <li>The role was filled or put on hold and no one took the post down.</li>
          <li>The company wants a pool of resumes for future openings.</li>
          <li>The post is there to look like the company is growing.</li>
          <li>An internal candidate is already chosen, but the role must be advertised.</li>
        </ul>

        <h2>Signs of a ghost job</h2>
        <ul>
          <li>Posted more than a month or two ago, or reposted with the same text.</li>
          <li>No team, manager, location detail or start date.</li>
          <li>The company has announced a hiring freeze or layoffs.</li>
          <li>Many people online say they applied and never heard back.</li>
        </ul>
        <p>Check a specific post with the <L href="/tools/ghost-job-checker/">ghost job checker</L>.</p>

        <h2>Where to put your time instead</h2>
        <ol>
          <li>Filter for jobs posted in the last 7 days in the <L href="/jobs/">job search</L>.</li>
          <li>See whether a company is posting new roles with the <L href="/tools/company-hiring/">company hiring check</L>.</li>
          <li>For a role you really want, message someone on the team. A reply tells you if the job is real.</li>
        </ol>
        <p>A ghost job wastes time but is not a scam. A posting that asks for money is: see <L href="/guides/fake-job-offer-red-flags/">fake job offer red flags</L>.</p>
      </>
    ),
  },
  {
    slug: "visa-sponsorship-for-new-grads",
    title: "Visa sponsorship for new graduates: US, UK, Canada and Germany",
    seoTitle: "Visa sponsorship for new grads: US, UK, Canada, Germany",
    description: "How new graduates get work visas in the US, UK, Canada and Germany: post-study work routes, employer sponsorship, and how to find jobs that sponsor.",
    lead: "The main ways a new graduate can work abroad after studying or from India, explained simply, with links to the official pages to check before you apply.",
    published: "2026-12-14",
    updated: "2026-12-14",
    summary: (
      <p>
        Most new graduates work abroad first on a post-study route (OPT in the US, the Graduate visa in the UK, the
        post-graduation work permit in Canada), then move to an employer-sponsored work visa. Hiring from India directly
        usually needs a sponsor-licensed employer. Rules change often, so check the official immigration site before relying
        on any detail.
      </p>
    ),
    body: (
      <>
        <h2>United States</h2>
        <ul>
          <li><strong>OPT:</strong> F-1 students can work for up to 12 months after graduating, with a further STEM extension for eligible degrees.</li>
          <li><strong>H-1B:</strong> the main employer-sponsored work visa, with a yearly cap and a lottery. Its rules and fees changed in 2025; check USCIS for the current position.</li>
        </ul>
        <h2>United Kingdom</h2>
        <ul>
          <li><strong>Graduate visa:</strong> lets people who studied in the UK stay and work without a sponsor for a set period after their degree.</li>
          <li><strong>Skilled Worker visa:</strong> needs a job offer from a licensed sponsor and a salary above the threshold for the role.</li>
        </ul>
        <h2>Canada</h2>
        <ul>
          <li><strong>Post-graduation work permit (PGWP):</strong> for graduates of eligible Canadian programmes.</li>
          <li><strong>Employer-backed permits and Express Entry:</strong> routes to work and permanent residence for skilled workers.</li>
        </ul>
        <h2>Germany</h2>
        <ul>
          <li><strong>EU Blue Card:</strong> for graduates with a job offer above a salary threshold; lower thresholds apply to shortage jobs and new graduates.</li>
          <li><strong>Opportunity Card (Chancenkarte):</strong> lets qualified people come to Germany to look for work.</li>
        </ul>

        <h2>Finding jobs that sponsor</h2>
        <p>
          Most job posts do not say whether they sponsor. <L href="/jobs/visa-sponsorship-jobs/">FirstJobKit’s visa sponsorship
          list</L> shows only postings that say they do. For the UK, the Government publishes a register of licensed sponsors;
          check a company there before you apply. See also <L href="/jobs/graduate-jobs-uk/">graduate jobs in the UK</L> and{" "}
          <L href="/jobs/entry-level-jobs-usa/">entry-level jobs in the US</L>.
        </p>
        <p>Never pay an agent who promises a visa or a guaranteed job abroad: see <L href="/guides/fake-job-offer-red-flags/">fake job offer red flags</L>.</p>
      </>
    ),
    sources: [
      { label: "USCIS: OPT and H-1B", href: "https://www.uscis.gov/" },
      { label: "GOV.UK: Graduate visa", href: "https://www.gov.uk/graduate-visa" },
      { label: "GOV.UK: Skilled Worker visa and the register of licensed sponsors", href: "https://www.gov.uk/skilled-worker-visa" },
      { label: "Government of Canada: post-graduation work permit", href: "https://www.canada.ca/en/immigration-refugees-citizenship.html" },
      { label: "Make it in Germany: EU Blue Card and Opportunity Card", href: "https://www.make-it-in-germany.com/" },
    ],
  },
  {
    slug: "pf-withdrawal-rules",
    title: "PF withdrawal rules after leaving a job (checked December 2026)",
    seoTitle: "PF withdrawal rules after leaving a job (December 2026)",
    description: "When you can withdraw your EPF after leaving a job or losing work, what changed in 2026, and why transferring PF to a new employer is usually better.",
    lead: "What you can withdraw from EPF after a job ends, what was reported to change in 2026, and when to transfer instead.",
    published: "2026-12-14",
    updated: "2026-12-14",
    summary: (
      <p>
        As widely reported in 2026, EPFO members who lose their job can withdraw up to 75% of their PF balance soon after,
        and the rest after 12 months without work. A shorter waiting period has been reported as pending. If you are moving
        to a new job, transfer your PF to the same UAN instead: withdrawing loses the interest and may be taxable.
      </p>
    ),
    body: (
      <>
        <h2>The rule as reported in 2026</h2>
        <ul>
          <li><strong>Up to 75%</strong> of the PF balance (your share, your employer’s share and interest) can be withdrawn after you lose your job.</li>
          <li><strong>The remaining 25%</strong> after 12 months of continuous unemployment.</li>
          <li>Some reports say the final-settlement wait may be cut to two months; this was reported as awaiting official notification when we checked.</li>
        </ul>
        <p>
          News reports disagree on the details, so check the current rule on the <Ext href="https://www.epfindia.gov.in/">EPFO website</Ext> or
          the member portal before you file a claim. We will update this page when EPFO publishes a change.
        </p>

        <h2>Changing jobs? Transfer, don’t withdraw</h2>
        <ol>
          <li>Give your UAN to your new employer.</li>
          <li>Transfer the old balance on the EPFO member portal.</li>
          <li>Your interest keeps compounding, and your years of service add up for tax and pension rules.</li>
        </ol>

        <h2>Tax on early withdrawal</h2>
        <p>
          A withdrawal before five years of continuous service can be taxable and may have TDS deducted. Service with earlier
          employers counts if you transferred the balance. Check the Income Tax Department’s rules for your case.
        </p>

        <h2>Related tools</h2>
        <ul>
          <li><L href="/tools/pf-calculator/">PF calculator</L>: monthly contributions and balance at retirement.</li>
          <li><L href="/tools/gratuity-calculator/">Gratuity calculator</L>: whether you qualify after leaving.</li>
          <li><L href="/tools/resignation-letter/">Resignation letter and notice period</L>.</li>
        </ul>
      </>
    ),
    sources: [
      { label: "EPFO: member portal and current withdrawal rules", href: "https://www.epfindia.gov.in/" },
      { label: "Income Tax Department", href: "https://www.incometax.gov.in/" },
    ],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
