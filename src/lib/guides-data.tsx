import Link from "next/link";
import hiringData from "./guide-data/jobs-in-india.json";
import skillData from "./guide-data/skills-in-india.json";
import type { Guide } from "./guides";
import { DEFAULT_STATE } from "./tools/take-home-pay";
import { calcIndia, type IndiaInput } from "./tools/take-home-pay/india";
import { skillLabel } from "./tools/skills-in-demand/count";

/**
 * The guides built on numbers. Job and skill figures come from src/lib/guide-data/*.json, written by
 * pipeline/scripts/guide-stats.ts and guide-skills.ts; salary figures come from the in-hand salary
 * calculator's own code. When the JSON is refreshed, re-read every sentence here that names a company,
 * a skill or an order, and move `updated`. The hand-read remote sample (READ) is refreshed by hand.
 */

export const L = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href}>{children}</Link>;
export const Ext = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener">{children}</a>
);

const n = (x: number) => Math.round(x).toLocaleString("en-IN");
const inr = (x: number) => `₹${n(x)}`;
const pct = (x: number) => `${Math.round(x)}%`;
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Table({ head, rows }: { head: React.ReactNode[]; rows: React.ReactNode[][] }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A ready-made credit line: people and AI answers quote the date and the page with the number. */
const Cite = ({ title, date, slug }: { title: string; date: string; slug: string }) => (
  <p>
    <strong>To quote this page:</strong> FirstJobKit, “{title}”, data of {date}, firstjobkit.site/guides/{slug}/
  </p>
);

// ---------------------------------------------------------------- 1. companies hiring

const H = hiringData.hiring;
const CRAWL = day(hiringData.crawl);

/** The month in a dated title follows the data, so a refreshed count renames itself. */
const MONTH = new Date(`${hiringData.crawl}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** What each employer's open jobs are mostly for, read from the job titles. */
const MOSTLY: Record<string, string> = {
  "Kotak Mahindra Bank": "Branch banking, sales, loans and relationship managers",
  "Marriott International": "Hotel front office, housekeeping, kitchen and food service",
  "CSB Bank": "Branch banking and gold loans",
  "Adani Group": "Power, mining, airports, ports, solar and property",
  Genpact: "Software, data, and finance and accounting operations",
  Accor: "Hotel front office, housekeeping and kitchen",
  Bosch: "Software, embedded and mechanical engineering",
  "KPMG Global Services": "Audit support, technology and operations",
  WSP: "Civil, electrical and building engineering",
  Hilton: "Hotel front office, housekeeping and kitchen",
  Oracle: "Software, cloud infrastructure and consulting",
  Paytm: "Sales and lending",
  EXL: "Operations, analytics and software",
  Fortis: "Nurses, doctors and hospital staff",
  "JPMorgan Chase": "Software, finance and operations",
  Emerson: "Software, firmware and automation engineering",
  JioStar: "Software, ad sales and data",
  "Digitide Solutions": "Customer care and team leaders",
  Zensar: "Software, cloud and SAP",
  Honeywell: "Engineering, software and field service",
  PhonePe: "Sales, software and finance",
  Vertiv: "Application support, mechanical and service engineering",
  "SBI Card": "Collections, operations and sales",
  Nokia: "Software, network and hardware engineering",
  Capco: "Data, business analysis and risk consulting for banks",
  WPP: "Technology, marketing and finance, across its agencies",
  "SVKM (NMIMS)": "Teachers, professors and campus staff",
};

const MISSING: [string, string][] = [
  ["TCS", "https://www.tcs.com/careers"],
  ["Infosys", "https://www.infosys.com/careers/"],
  ["Wipro", "https://careers.wipro.com/"],
  ["HCLTech", "https://careers.hcltech.com/"],
  ["Cognizant", "https://careers.cognizant.com/"],
  ["Tech Mahindra", "https://careers.techmahindra.com/"],
  ["IBM", "https://www.ibm.com/in-en/careers"],
  ["Deloitte", "https://www.deloitte.com/in/en/careers.html"],
  ["EY", "https://www.ey.com/en_in/careers"],
  ["PwC", "https://www.pwc.in/careers.html"],
  ["Amazon", "https://www.amazon.jobs/"],
  ["Google", "https://www.google.com/about/careers/applications/"],
  ["Microsoft", "https://careers.microsoft.com/"],
  ["Flipkart", "https://www.flipkartcareers.com/"],
  ["HDFC Bank", "https://www.hdfc.bank.in/careers"],
  ["ICICI Bank", "https://careers.icici.bank.in/"],
  ["Axis Bank", "https://www.axis.bank.in/careers"],
  ["State Bank of India", "https://sbi.bank.in/web/careers"],
  ["Reliance", "https://careers.ril.com/"],
  ["Larsen & Toubro", "https://www.larsentoubro.com/careers"],
  ["Taj Hotels (IHCL)", "https://careers.ihcltata.com/"],
];

const hiring: Guide = {
  slug: "companies-hiring-most-in-india",
  title: `Companies hiring the most in India right now (${MONTH})`,
  description: `Which companies have the most open jobs in India? ${n(H.ownJobs)} live jobs at ${n(H.employers)} employers: the top 25, by city and for tech, and who we miss.`,
  lead: `We counted ${n(H.ownJobs)} open jobs in India at ${n(H.employers)} employers on ${CRAWL}, mostly from companies’ own career pages. Here is who has the most, city by city, and which big names the count leaves out.`,
  published: "2026-12-17",
  updated: "2026-12-17",
  dataDate: { label: "Jobs counted", date: hiringData.crawl },
  kicker: "Job data",
  shareTitle: "The 25 companies with the most open jobs in India",
  summary: (
    <p>
      On {CRAWL}, {H.top[0].name} had the most open jobs in India in our count, with {n(H.top[0].jobs)}. Next came{" "}
      {H.top[1].name} ({n(H.top[1].jobs)}), {H.top[2].name} ({n(H.top[2].jobs)}), {H.top[3].name} ({n(H.top[3].jobs)}) and{" "}
      {H.top[4].name} ({n(H.top[4].jobs)}). The count does not include TCS, Infosys, Wipro, EY, Amazon and some other
      very large employers, so read it as the top of {n(H.employers)} employers we can see, not of every company in India.
    </p>
  ),
  body: (
    <>
      <h2>Which companies have the most open jobs in India?</h2>
      <p>
        These 25 employers have the most open jobs in our count. The third column shows how many of those jobs carry a
        posting date of {day(H.recentSince)} or later, which tells you who is adding jobs now.
      </p>
      <Table
        head={["Rank", "Company", "Open jobs", `Posted since ${new Date(`${H.recentSince}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`, "Mostly hiring for"]}
        rows={H.top.map((e, i) => [i + 1, <strong key="c">{e.name}</strong>, n(e.jobs), n(e.recent), MOSTLY[e.name] ?? ""])}
      />
      <p>
        Three things stand out. Two banks and two hotel groups are in the top six, and no software product company is, though{" "}
        {H.tech[0].name}, at number {H.top.findIndex((e) => e.name === H.tech[0].name) + 1}, has the most tech openings in our count. {H.top[0].name} is far ahead
        because it lists branch and sales jobs separately for each place. And hiring is spread thin: {n(H.fiveOrFewer)} of
        the {n(H.employers)} employers have five open jobs or fewer, so a search that stops at big names misses most companies.
      </p>

      <h2>Which big companies are missing from this list?</h2>
      <p>
        We do not collect jobs from every career site yet. These large employers are not in the count, and several of them
        would probably rank high. Check their own career pages:
      </p>
      <p>
        {MISSING.map(([name, href], i) => (
          <span key={name}>{i > 0 && ", "}<Ext href={href}>{name}</Ext></span>
        ))}.
      </p>
      <p>
        Some companies are only partly covered, so their own site may list more. Capgemini, for example, has 78 jobs in our
        count, and Accenture appears only through NeuraFlash, one of its companies. Government jobs, shop-floor jobs and small firms that post only on Naukri or on WhatsApp are mostly missing too.
      </p>

      <h2>Which companies are hiring the most for tech jobs?</h2>
      <p>
        {n(H.techJobs)} of the {n(H.ownJobs)} jobs are in software, data, cloud, AI or IT, going by job title. On {CRAWL}, {H.tech[0].name}
        had the most open tech jobs in our count ({n(H.tech[0].jobs)}), followed by {H.tech[1].name} ({n(H.tech[1].jobs)}) and{" "}
        {H.tech[2].name} ({n(H.tech[2].jobs)}).
      </p>
      <Table head={["Rank", "Company", "Open tech jobs"]} rows={H.tech.slice(0, 10).map((e, i) => [i + 1, e.name, n(e.jobs)])} />
      <p>Miratech often posts the same remote job once for each state, so its real number of openings is lower.</p>

      <h2>Who is hiring in Bengaluru, Delhi NCR, Mumbai and other cities?</h2>
      <p>
        {H.cities[0].name} has the most open jobs in our count: {n(H.cities[0].jobs)} on {CRAWL}. {H.cities[1].name} has{" "}
        {n(H.cities[1].jobs)} and the {H.cities[2].name} {n(H.cities[2].jobs)}. A job open in two cities counts once in each.
      </p>
      <Table
        head={["City", "Open jobs", "Employers with the most"]}
        rows={H.cities.map((c) => [c.name, n(c.jobs), c.top.slice(0, 3).map((t) => `${t.name} (${n(t.jobs)})`).join(", ")])}
      />

      <h2>Are these companies hiring freshers?</h2>
      <p>
        Few posts say so. Only {n(H.earlyJobs)} of the {n(H.ownJobs)} jobs are clearly internships, trainee, new graduate or
        entry-level posts. {H.early[0].name} has the most posts our system tags as entry level ({n(H.early[0].jobs)})
        {H.early[0].name === "Kotak Mahindra Bank" && ", mainly relationship manager, sales and collections roles"}. Many other posts, mainly in banks, hotels and
        customer care, do not state a level, so open the post and look for the years of experience. The{" "}
        <L href="/jobs/fresher-jobs-in-india/">fresher jobs in India</L> page lists the clear ones.
      </p>

      <h2>Does a long list of openings mean a company is really hiring?</h2>
      <p>Not always. Keep three things in mind:</p>
      <ul>
        <li><strong>An open job is not a hire.</strong> Some posts replace people who left. Staffing firm Xpheno <Ext href="https://trak.in/stories/it-services-hiring-demand-jumps-88-in-india-tech-jobs-increase-29/">estimated</Ext> that nearly two-thirds of India’s current tech openings (about 1.3 lakh in November 2026) replace people who left.</li>
        <li><strong>One post can cover many seats, and one seat can have many posts.</strong> A hotel may list one post for five people. A bank may list one job in five cities.</li>
        <li><strong>Some posts stay up after hiring stops.</strong> A company can also refresh the date on an old post. See <L href="/guides/ghost-jobs/">how to spot a ghost job</L>.</li>
      </ul>

      <h2>How to use this list</h2>
      <ol>
        <li>Pick two or three companies that hire for your kind of work, then search <L href="/jobs/jobs-in-india/">open jobs in India</L> and apply on the company’s own page.</li>
        <li>Use the <L href="/tools/company-hiring/">company hiring check</L> to see a company’s current openings before you spend time on an application.</li>
        <li>Match your resume to the post with the <L href="/tools/ats-checker/">ATS checker</L>, and see <L href="/guides/skills-in-demand-india/">which skills India posts ask for most</L>.</li>
        <li>No genuine employer asks for money to hire you. If someone asks in a company’s name, read the <L href="/guides/fake-job-offer-red-flags/">fake job offer red flags</L>.</li>
      </ol>

      <h2>How we counted</h2>
      <ul>
        <li><strong>Source:</strong> the jobs listed on FirstJobKit on {CRAWL}, collected from company career pages and a few public job feeds. Posts more than 60 days old are left out.</li>
        <li><strong>India only:</strong> we removed jobs whose place name looks Indian but is not, such as Salem in the US, Kota Damansara in Malaysia and Lahore in Pakistan, and a few test posts.</li>
        <li><strong>Recruiters removed:</strong> {n(H.resellerJobs)} posts by recruiters and staffing firms that advertise other companies’ jobs, such as Jobgether and Weekday AI, are not counted.</li>
        <li><strong>Names merged:</strong> companies that post under several names are counted once. Adani Group adds up its power, airport, port, solar and property businesses, WPP its agencies such as VML, Burson and Landor, and SVKM its colleges and schools, including NMIMS. A job posted on two of a company’s career sites counts once.</li>
        <li><strong>No trend claims:</strong> this is one day’s count. It does not show whether hiring went up or down.</li>
      </ul>
      <Cite title="Companies hiring the most in India" date={CRAWL} slug="companies-hiring-most-in-india" />
    </>
  ),
  sources: [
    { label: "Xpheno estimate of current tech openings (Trak.in, 2 December 2026)", href: "https://trak.in/stories/it-services-hiring-demand-jumps-88-in-india-tech-jobs-increase-29/" },
    { label: "FirstJobKit: how jobs are collected", href: "https://firstjobkit.site/about/" },
  ],
};

// ---------------------------------------------------------------- 2. skills

const S = skillData;
const READ_ON = day(S.read);
const SKILL_MONTH = new Date(`${S.read}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const label = (k: string) => (k === "llm" ? "Generative AI (including LLMs)" : k === "git" ? "Git or GitHub" : k === "cybersecurity" ? "Security" : skillLabel(k));
const skill = (k: string) => S.top.find((t) => t.name === k)!;
const list = (g: { top: { name: string; pct: number }[] }, count: number) => g.top.slice(0, count).map((t) => `${label(t.name)} ${pct(t.pct)}`).join(", ");
const FIELD_ROWS: [string, keyof typeof S.fields][] = [
  ["Software", "software"], ["Data", "data"], ["AI and machine learning", "ai_ml"], ["Sales", "sales"], ["Marketing", "marketing"],
  ["Finance and accounting", "finance"], ["Operations", "operations"], ["Product", "product"], ["Design", "design"], ["Customer and technical support", "support"],
];

const skills: Guide = {
  slug: "skills-in-demand-india",
  title: `Most in-demand skills in India: ${n(S.posts)} job posts (${SKILL_MONTH})`,
  description: `We read ${n(S.posts)} live job posts in India. ${label(S.top[0].name)}, ${label(S.top[1].name)} and ${label(S.top[2].name)} come up most. See the top 20, skills by field, and what non-tech and entry-level jobs ask for.`,
  lead: `We read the full text of ${n(S.posts)} open job posts in India, from ${n(S.employers)} employers, and counted the skills they name. Here are the results for tech and non-tech jobs.`,
  published: "2026-12-17",
  updated: "2026-12-17",
  dataDate: { label: "Posts read", date: skillData.read },
  kicker: "Job data",
  shareTitle: `The skills ${n(S.posts)} India job posts ask for`,
  summary: (
    <p>
      {label(S.top[0].name)} is the skill India job posts ask for most. It appears in {pct(S.top[0].pct)} of the{" "}
      {n(S.posts)} posts we read on {READ_ON}, followed by {S.top.slice(1, 5).map((t) => `${label(t.name)} (${pct(t.pct)})`).join(", ").replace(/, ([^,]*)$/, " and $1")}.
      Outside tech, {label(S.nonTech.top[0].name)} leads with {pct(S.nonTech.top[0].pct)}. The posts come from three
      career systems that tech companies and multinationals use a lot, so tech skills count for more here than in
      India’s job market as a whole.
    </p>
  ),
  body: (
    <>
      <h2>What are the most in-demand skills in India?</h2>
      <p>
        The top 5 skills in India job posts are{" "}
        {S.top.slice(0, 5).map((t) => `${label(t.name)}, ${pct(t.pct)}`).join("; ").replace(/; ([^;]*)$/, "; and $1")}. This is
        from {n(S.posts)} posts at {n(S.employers)} employers, read on {READ_ON}. CI/CD means the tools that test and release
        software. No single company drives the result: {n(S.top[0].employers)} different employers name {label(S.top[0].name)}. A post
        can name several skills, so the shares add up to more than 100%.
      </p>
      <Table
        head={["Rank", "Skill", "Share of posts", "Posts", "Employers"]}
        rows={S.top.slice(0, 20).map((t, i) => [i + 1, <strong key="s">{label(t.name)}</strong>, pct(t.pct), n(t.jobs), n(t.employers)])}
      />
      <h2>Is AI the most in-demand skill now?</h2>
      <p>
        Not yet, but it is in the top five. {pct(skill("llm").pct)} of posts name generative AI or large language models, fewer
        than {label("python")}, {label("aws")}, {label("sql")} or {label("ci/cd")}. It is also moving outside engineering:{" "}
        {pct(S.nonTech.top.find((t) => t.name === "llm")!.pct)} of non-tech posts name it, including{" "}
        {pct(S.fields.product.top.find((t) => t.name === "llm")!.pct)} in product and{" "}
        {pct(S.fields.marketing.top.find((t) => t.name === "llm")!.pct)} in marketing.
      </p>
      <p>
        Another count points the same way. Analytics India Magazine looked at 1,54,175 ads from global capability centres (the
        India offices of foreign companies) from January to November 2026. <Ext href="https://analyticsindiamag.com/ai-features/ai-skills-gcc-job-ads-asked-for-in-2026">It found</Ext>{" "}
        Python in 18.4% and SQL in 15.8%, ahead of generative AI at 6.1%.
      </p>

      <h2>Which technical skills are in demand in India?</h2>
      <p>In {n(S.tech.posts)} software, data and AI posts, the order is:</p>
      <Table head={["Rank", "Skill", "Share of tech posts"]} rows={S.tech.top.slice(0, 12).map((t, i) => [i + 1, label(t.name), pct(t.pct)])} />
      <p>
        Cloud comes up almost as often as code. AWS is ahead of Azure and Google Cloud, and the tools teams use to test and
        release software (CI/CD, Git, Kubernetes and Docker) all make the list.
      </p>

      <h2>Which skills are in demand for non-tech jobs?</h2>
      <p>
        {label(S.nonTech.top[0].name)} is the skill non-tech job posts in India name most. It appears in {pct(S.nonTech.top[0].pct)} of the{" "}
        {n(S.nonTech.posts)} posts we read outside software, data and AI, ahead of {label(S.nonTech.top[1].name)} ({pct(S.nonTech.top[1].pct)}).
      </p>
      <Table head={["Rank", "Skill", "Share of non-tech posts"]} rows={S.nonTech.top.slice(0, 8).map((t, i) => [i + 1, label(t.name), pct(t.pct)])} />

      <h2>In-demand skills by field</h2>
      <Table
        head={["Field", "Posts read", "Skills named most"]}
        rows={FIELD_ROWS.map(([name, k]) => [name, n(S.fields[k].posts), list(S.fields[k], 4)])}
      />

      <h2>Which skills do entry-level jobs ask for?</h2>
      <p>
        The {n(S.early.posts)} internship, graduate and entry-level posts name fewer tools. The most common are{" "}
        {S.early.top.slice(0, 4).map((t) => `${label(t.name)} (${pct(t.pct)})`).join(", ").replace(/, ([^,]*)$/, " and $1")}.
        This is a small group, so treat the shares as a guide. Excel and SQL are the best first two if you are not sure
        which field you want, because they come up in finance, operations, data and product.
      </p>

      <h2>How is India different from other countries?</h2>
      <p>
        We compared the India posts with {n(S.outside.posts)} posts by the same employers in other countries. The India posts ask
        for technical skills more often, probably because these companies do more of their engineering and data work here.
      </p>
      <Table
        head={["Skill", "India posts", "Same employers, other countries"]}
        rows={["python", "aws", "ci/cd", "java", "salesforce"].map((k) => [label(k), pct(skill(k).pct), pct(skill(k).outsidePct)])}
      />

      <h2>How to use these numbers</h2>
      <ol>
        <li><strong>Start from a job, not from the list.</strong> Open five posts you would apply to and note the skills that repeat. The <L href="/tools/jd-keywords/">keywords across job posts</L> tool does this for you.</li>
        <li><strong>Show it, do not only list it.</strong> One small project or a result at work says more than a long skills section. Check your bullets with the <L href="/tools/bullet-checker/">bullet checker</L>.</li>
        <li><strong>Check your field and level.</strong> The <L href="/tools/skills-in-demand/">skills in demand tool</L> counts the newest posts for any field, level and region.</li>
      </ol>

      <h2>How we counted</h2>
      <ul>
        <li><strong>Posts:</strong> every India job on FirstJobKit’s list of {day(S.crawl)} that a company posts through Greenhouse, Lever or Ashby and that we could still read on {READ_ON}: {n(S.posts)} of {n(S.listed)}. These career systems publish the full text. Posts by recruiters and staffing firms are left out.</li>
        <li><strong>Skills:</strong> we searched each post for about 120 skills and counted each one once per post. {n(S.noSkill)} posts name none of them. A skill that is not on our list, such as nursing or driving, will not show up here. We did not count soft skills such as communication.</li>
        <li><strong>Who is missing:</strong> banks, hotels, factories, government and most small Indian firms use other systems. Large IT services companies such as TCS and Infosys are also not in this group.</li>
        <li><strong>A mention is not a requirement.</strong> “Nice to have” skills count. We removed the most common company boilerplate, such as a product “available on AWS, Google Cloud and Azure”, but some remains, mainly for Agile.</li>
        <li><strong>Other lists differ</strong> because they count other posts. Always check how many posts a list read, and from where.</li>
      </ul>
      <Cite title="Most in-demand skills in India" date={READ_ON} slug="skills-in-demand-india" />
    </>
  ),
  sources: [
    { label: "AI skills in GCC job ads, January to November 2026 (Analytics India Magazine, 7 December 2026)", href: "https://analyticsindiamag.com/ai-features/ai-skills-gcc-job-ads-asked-for-in-2026" },
    { label: "FirstJobKit: how jobs are collected", href: "https://firstjobkit.site/about/" },
  ],
};

// ---------------------------------------------------------------- 3. remote jobs

const R = hiringData.remote;
/** Remote posts with no country, one per company, drawn at random and read by hand on 17 December 2026, then a second read of 112 of them (the stricter reading kept). */
const READ = { read: 238, elsewhere: 112, hints: 86, silent: 38, anywhere: 2 };
const share = (x: number, of: number) => `${((x / of) * 100).toFixed(1)}%`;

const remote: Guide = {
  slug: "remote-jobs-open-to-india",
  title: "Remote jobs open to India: how many exist and how to spot them",
  seoTitle: "Remote jobs open to India: how many and how to spot them",
  description: `Only ${share(R.india, R.world)} of ${n(R.world)} remote jobs we counted name India as a place to work from. What “Remote”, “Remote US” and “Worldwide” mean, and what to ask.`,
  lead: `“Remote” usually means remote inside one country. We counted ${n(R.world)} remote jobs to see how many accept people in India, then read ${READ.read} posts that do not name a country.`,
  published: "2026-12-17",
  updated: "2026-12-17",
  dataDate: { label: "Jobs counted", date: hiringData.crawl },
  kicker: "Job data",
  shareTitle: "How many remote jobs are really open to India",
  summary: (
    <p>
      Of {n(R.world)} remote jobs open on {CRAWL}, {n(R.india)} ({share(R.india, R.world)}, {n(R.indiaResellers)} of them from recruiters) name India as a place you can
      work from. Another {n(R.noCountry)} name no country, and only {n(R.worldwide.jobs)} of those say “worldwide”, “global” or
      “anywhere”. Most of the rest say only “Remote”, which does not mean open to everyone: of {READ.read} such posts we read in
      full, about {READ.elsewhere} were limited to another country or place and only {READ.anywhere} clearly said you can work from anywhere. Before you apply, check the location line and any line about work
      authorisation, then ask the recruiter.
    </p>
  ),
  body: (
    <>
      <h2>How many remote jobs can you apply for from India?</h2>
      <Table
        head={["What the location says", "Remote jobs", "Share"]}
        rows={[
          [<strong key="i">India is named</strong>, n(R.india), share(R.india, R.world)],
          ["Only other countries are named", n(R.elsewhere), share(R.elsewhere, R.world)],
          ["No country is named", n(R.noCountry), share(R.noCountry, R.world)],
          ["All remote jobs", n(R.world), "100%"],
        ]}
      />
      <p>
        Most of the jobs open to India are for India alone: {n(R.indiaOnly)} of the {n(R.india)}. More than half of all remote
        jobs, {n(R.countries[0].jobs)}, are open to people in the United States. Inside India, {pct(R.indiaShareOfIndiaJobs)} of
        the jobs we list are fully remote and another {n(R.hybridIndia)} are hybrid.
      </p>

      <h2>Does “remote” mean you can work from anywhere?</h2>
      <p>
        Usually not. To check, we took remote posts that say only “Remote”, picked one post per company at random, and read the
        full text of {READ.read} of them:
      </p>
      <Table
        head={["What the full post said", "Posts", "Share"]}
        rows={[
          ["Limited to another country or place", READ.elsewhere, pct((READ.elsewhere / READ.read) * 100)],
          ["Did not say, but the pay or benefits were US or UK style", READ.hints, pct((READ.hints / READ.read) * 100)],
          ["Said nothing about where you can live", READ.silent, pct((READ.silent / READ.read) * 100)],
          ["Clearly said you can work from anywhere", READ.anywhere, pct((READ.anywhere / READ.read) * 100)],
        ]}
      />
      <p>
        So a bare “Remote” label is not a yes. Read to the end of the post: the limit is often in the last lines, near the
        benefits or the legal text.
      </p>

      <h2>How many remote jobs are open worldwide?</h2>
      <p>
        Few. On {CRAWL}, {n(R.worldwide.jobs)} of the {n(R.world)} remote jobs said “worldwide”, “global” or “anywhere” in the
        location and named no country. They came from {n(R.worldwide.employers)} employers, and two of those,{" "}
        {R.worldwide.top[0].name} ({n(R.worldwide.top[0].jobs)}) and {R.worldwide.top[1].name} ({n(R.worldwide.top[1].jobs)}), posted{" "}
        {pct(((R.worldwide.top[0].jobs + R.worldwide.top[1].jobs) / R.worldwide.jobs) * 100)} of them. A worldwide job is open to many
        more applicants, so apply early and fit your resume to the post. Many of them, including most from {R.worldwide.top[0].name}, are
        freelance gigs such as AI training, paid per task, not salaried jobs.
      </p>

      <h2>What do remote job labels mean?</h2>
      <Table
        head={["The post says", "What it usually means for someone in India"]}
        rows={[
          ["Remote, India", "Open to you. You work from home in India, normally on an Indian contract."],
          ["Remote, US only (or UK, EU, Canada)", "You must live there, and normally have the right to work there."],
          ["Must be authorised to work in the United States", "The job is based in the US. A US visa or other right to work is needed, so it is not open to you from India."],
          ["Remote, EMEA or Americas", "You must live in that region. EMEA means Europe, the Middle East and Africa, so India is not in it."],
          ["Remote, APAC", "May include India. Ask, because some companies mean only Singapore, Australia or Japan."],
          ["Must overlap with US or UK hours", "The rule is about hours, not place. It can be open to India, but ask."],
          ["Work from anywhere, worldwide", "The best sign. Still check for a list of countries they can hire in."],
          ["Remote, with nothing else", "Unknown. Read the full post, then ask."],
        ]}
      />
      <p>
        Companies write these limits in plain words if you look for them. Mozilla’s posts, for example, <Ext href="https://job-boards.greenhouse.io/mozilla/jobs/8487415">say</Ext>: “Applicants must
        reside in and have permanent work authorization for the country location(s) specified in the posting.”
      </p>

      <h2>Can you apply for US remote jobs from India?</h2>
      <p>
        You can apply, but if the post says “US only” or asks for US work authorisation, you will almost surely be rejected.
        Do not tick “yes” to “Are you authorised to work in the US?” if you are not. Look instead for US companies that
        have an India office or name India in the location.
      </p>
      <p>
        There is a reason for the limit. To employ someone in India, a foreign company needs a legal setup here. GitLab, a
        fully remote company, <Ext href="https://handbook.gitlab.com/handbook/people-group/employment-solutions/">says</Ext> it does not hire in places where it has no company or
        hiring partner. There are three common ways a foreign company can take you on:
      </p>
      <ul>
        <li><strong>Through its India company.</strong> You are an employee with an Indian contract, PF and salary tax.</li>
        <li><strong>Through an employer of record.</strong> Another company in India employs you on paper and runs payroll. You work for the foreign company.</li>
        <li><strong>As a contractor.</strong> You send invoices and handle your own tax. There is no PF, paid leave or notice protection unless the contract gives it.</li>
      </ul>

      <h2>What to ask the recruiter before you apply</h2>
      <p>Copy this message:</p>
      <blockquote>
        <p>
          Hi, I am based in India and interested in the [job title] role. The post says remote. Can you hire someone who lives
          and works in India? If yes, would it be as an employee, through an employer of record, or as a contractor? And which
          hours would I need to overlap with the team?
        </p>
      </blockquote>
      <p>The <L href="/tools/outreach-messages/">outreach message templates</L> have more versions for LinkedIn and email.</p>

      <h2>Which companies offer remote jobs in India?</h2>
      <p>
        Leaving out recruiters, the employers with the most remote jobs open to India in our count are{" "}
        {R.indiaEmployers.slice(0, 7).map((e) => `${e.name} (${e.jobs})`).join(", ").replace(/, ([^,]*)$/, " and $1")}. Miratech
        often posts one job several times, once for each state. By field, software leads with {n(R.indiaFields[0].jobs)} remote jobs,
        then AI and machine learning ({n(R.indiaFields[1].jobs)}) and sales ({n(R.indiaFields[2].jobs)}). Only {n(R.indiaEarly)}{" "}
        are clearly internships or entry-level.
      </p>
      <p>
        See the live list of <L href="/jobs/remote-jobs-in-india/">remote jobs in India</L>. A real employer never asks for a deposit, a
        training fee or payment for a laptop, so check any message that does with the <L href="/tools/scam-checker/">job scam checker</L>.
      </p>

      <h2>Do you pay tax in India on a remote salary from abroad?</h2>
      <p>
        Normally yes. If you are resident and ordinarily resident in India, you <Ext href="https://taxsummaries.pwc.com/india/individual/taxes-on-personal-income">pay tax here on worldwide income</Ext>.
        A contractor has no employer deducting it, and must <Ext href="https://taxsummaries.pwc.com/india/individual/tax-administration">pay advance tax</Ext> if
        the year’s tax is more than ₹10,000. This is general information, so ask a chartered accountant about your case. To compare pay
        in two currencies, use the <L href="/tools/salary-converter/">salary converter</L>.
      </p>

      <h2>How we counted</h2>
      <ul>
        <li><strong>The count:</strong> all jobs marked remote on FirstJobKit on {CRAWL}, from company career pages and a few public job feeds. {n(R.indiaResellers)} of the {n(R.india)} open to India are posted by recruiters.</li>
        <li><strong>The reading:</strong> we drew 260 posts from {n(3081)} that say only “Remote”, one per company, from the Greenhouse and Lever career systems. {260 - READ.read} had closed, which left {READ.read}. Because we took one post per company, the shares are shares of companies, not of posts. A second read of 112 of them moved about one in five to a different row, mostly to “limited to another country”, so treat the split as approximate.</li>
        <li><strong>The limits:</strong> our list has more US companies than Indian ones, so the India share of all remote jobs in the world may be higher.</li>
      </ul>
      <Cite title="Remote jobs open to India" date={CRAWL} slug="remote-jobs-open-to-india" />
    </>
  ),
  sources: [
    { label: "GitLab handbook: where and how it employs people", href: "https://handbook.gitlab.com/handbook/people-group/employment-solutions/" },
    { label: "PwC Tax Summaries: India, taxes on personal income", href: "https://taxsummaries.pwc.com/india/individual/taxes-on-personal-income" },
    { label: "PwC Tax Summaries: India, advance tax", href: "https://taxsummaries.pwc.com/india/individual/tax-administration" },
    { label: "FirstJobKit: how jobs are collected", href: "https://firstjobkit.site/about/" },
  ],
};

// ---------------------------------------------------------------- 4. 12 LPA

const pay = (lpa: number, over: Partial<IndiaInput> = {}) => {
  const c = calcIndia({ amount: lpa * 100_000, ...DEFAULT_STATE.in, ...over });
  const get = (l: string) => c.lines.find((x) => x.label.startsWith(l))?.amount ?? 0;
  const incomeTax = get("Income tax") + get("Surcharge") + get("Health");
  return { ...c, month: c.net / 12, incomeTax, pf: get("Employee PF"), pt: get("Professional") };
};
const base = pay(12);
const capped = pay(12, { pf: "capped" });
const basic50 = pay(12, { basicPct: 50 });
const basic50capped = pay(12, { basicPct: 50, pf: "capped" });
const noPf = pay(12, { pf: "none" });
const variablePaid = pay(12, { variable: 120_000 });
const variableUnpaid = pay(12, { variable: 120_000, variablePayoutPct: 0 });
const old = (other: number) => pay(12, { regime: "old", otherDeductions: other });
const full80C = 150_000 - base.pf;
const oldPlain = old(0);
const old80C = old(full80C);
const oldHra = old(full80C + 25_000 + 192_000);
/** total old-regime deductions at which its tax also falls to zero (taxable income of ₹5 lakh) */
const tie = base.gross - 500_000;
/** CTC at which the new regime starts to charge tax on the default split: ₹12.75 lakh of gross salary */
const taxStarts = 1_275_000 / (base.gross / 1_200_000) / 100_000;
/** Where tax starts on a CTC scan, and the CTC at which monthly in-hand pay climbs back to its level just below that point. */
const dip = (over: Partial<IndiaInput> = {}) => {
  let best = 0, start = 0, back = 0, fell = false;
  for (let i = 1200; i <= 1700 && !back; i++) {
    const p = pay(i / 100, over);
    if (!start && p.incomeTax > 0) start = i / 100;
    if (!start) best = Math.max(best, p.month);
    else if (p.month < best) fell = true;
    else if (fell) back = i / 100;
  }
  return { start, back };
};
const dipFull = dip();
const dipCapped = dip({ pf: "capped" });

const lpa12: Guide = {
  slug: "12-lpa-in-hand-salary",
  title: "12 LPA in-hand salary per month: new vs old regime (FY 2026-27)",
  seoTitle: "12 LPA in-hand salary per month (FY 2026-27)",
  description: `A 12 LPA CTC pays about ${inr(base.month)} a month in hand in FY 2026-27, with no income tax in the new regime. Full breakdown, old regime and new PF limit.`,
  lead: "How much of a 12 LPA offer reaches your bank account each month in FY 2026-27, which tax regime pays more, and why two 12 LPA offers can pay different amounts.",
  published: "2026-12-17",
  updated: "2026-12-17",
  kicker: "Salary",
  shareTitle: `12 LPA in hand: about ${inr(base.month)} a month`,
  summary: (
    <p>
      A 12 LPA CTC gives about {inr(base.month)} a month in hand in FY 2026-27 under the new tax regime, if basic pay is 40% of
      CTC and PF is cut on full basic pay. If your employer caps PF at the legal limit, it is about {inr(capped.month)}. Income
      tax is zero in both cases. The old regime cannot pay more at this salary: with only PF and the standard deduction it gives
      about {inr(oldPlain.month)}.
    </p>
  ),
  body: (
    <>
      <h2>How much is 12 LPA in hand per month?</h2>
      <p>
        LPA means lakh rupees per year, so 12 LPA is a cost to company (CTC) of ₹12,00,000 a year, or ₹1,00,000 a month. You do
        not receive all of it, because the CTC includes the employer’s PF and usually gratuity.
      </p>
      <Table
        head={["Part of the CTC", "A year", "A month"]}
        rows={[
          ["CTC", inr(1_200_000), inr(100_000)],
          ["Minus employer’s PF (12% of basic)", inr(base.breakdown.employerPf), inr(base.breakdown.employerPf / 12)],
          ["Minus gratuity (4.81% of basic)", inr(base.breakdown.gratuity), inr(base.breakdown.gratuity / 12)],
          [<strong key="g">Gross salary</strong>, <strong key="gy">{inr(base.gross)}</strong>, <strong key="gm">{inr(base.gross / 12)}</strong>],
          ["Minus your PF (12% of basic)", inr(base.pf), inr(base.pf / 12)],
          ["Minus professional tax", inr(base.pt), inr(base.pt / 12)],
          ["Minus income tax, new regime", inr(base.incomeTax), inr(base.incomeTax / 12)],
          [<strong key="n">In hand</strong>, <strong key="ny">{inr(base.net)}</strong>, <strong key="nm">{inr(base.month)}</strong>],
        ]}
      />
      <p>
        This uses basic pay of {inr(base.breakdown.basic)} a year (40% of CTC) and ₹2,500 of professional tax, the most a state can
        charge. Enter your own split in the <L href="/tools/in-hand-salary-calculator/">in-hand salary calculator</L>.
      </p>

      <h2>Why do two 12 LPA offers pay different amounts?</h2>
      <p>The CTC is the same, but the split is not. Each of these is a 12 LPA offer in the new regime, with no income tax:</p>
      <Table
        head={["How the offer is built", "In hand a month"]}
        rows={[
          ["Basic 40%, PF on full basic", inr(base.month)],
          ["Basic 40%, PF capped at the legal limit", inr(capped.month)],
          ["Basic 50%, PF on full basic", inr(basic50.month)],
          ["Basic 50%, PF capped at the legal limit", inr(basic50capped.month)],
          ["Basic 40%, no PF", inr(noPf.month)],
          ["Basic 40%, full PF, and ₹1,20,000 of the CTC is variable pay", `${inr(variableUnpaid.month)} in a normal month. ${inr(variablePaid.month)} on average if the whole bonus is paid`],
        ]}
      />
      <p>
        A lower in-hand amount is not always a worse offer. PF is your money, saved with interest: the{" "}
        <L href="/tools/pf-calculator/">PF calculator</L> shows what it grows to. Variable pay is different, because it may not
        be paid in full. Online calculators differ for the same reasons: many leave out gratuity, or use the old PF limit.
      </p>

      <h2>Is 12 LPA tax-free?</h2>
      <p>
        Yes, for most salaried people in the new regime. Tax is zero when taxable income is ₹12,00,000 or less, and you first take
        off a ₹75,000 standard deduction. So a gross salary of up to ₹12,75,000 pays no income tax. On a 12 LPA CTC the gross salary is
        only {inr(base.gross)}, which leaves {inr(1_275_000 - base.gross)} of room for other income such as bank interest. Some
        income, such as profit on shares, is taxed separately and does not get this rebate.
      </p>
      <p>
        PF and professional tax still come out of your pay. Your city does not change income tax in the new regime. Only
        professional tax changes by state, by at most ₹2,500 a year.
      </p>

      <h2>New or old tax regime: which is better for 12 LPA?</h2>
      <p>The new one. The old regime needs large deductions just to reach the same point:</p>
      <Table
        head={["Regime and deductions", "Taxable income", "Tax and cess a year", "In hand a month"]}
        rows={[
          [<strong key="r">New regime</strong>, inr(base.gross - 75_000), inr(base.incomeTax), <strong key="m">{inr(base.month)}</strong>],
          ["Old: standard deduction, professional tax and your PF", inr(oldPlain.gross - 50_000 - 2_500 - base.pf), inr(oldPlain.incomeTax), inr(oldPlain.month)],
          ["Old: the same, with 80C filled to ₹1,50,000", inr(old80C.gross - 50_000 - 2_500 - 150_000), inr(old80C.incomeTax), inr(old80C.month)],
          ["Old: also ₹25,000 of health insurance and ₹1,92,000 of HRA", inr(oldHra.gross - 50_000 - 2_500 - 150_000 - 25_000 - 192_000), inr(oldHra.incomeTax), inr(oldHra.month)],
        ]}
      />
      <p>
        The HRA figure is for someone who pays ₹20,000 a month in rent and gets ₹20,000 a month of house rent allowance. The
        in-hand amounts are before you pay for the insurance and 80C investments.
      </p>
      <p>
        <strong>Can the old regime ever win at 12 LPA?</strong> No. Tax in the new regime is already zero, so the old one can only
        match it, and only if your deductions reach {inr(tie)} in total. It can win at higher salaries, if you have a home
        loan, high rent and full 80C. The new regime is the default, so you do not need to do anything to get it.
      </p>

      <h2>What changed in PF in September 2026?</h2>
      <p>
        The PF wage limit went up from ₹15,000 to ₹25,000 a month on 17 September 2026. If your employer caps PF at the limit,
        the cut from your pay rose from ₹1,800 to ₹3,000 a month. When the employer’s PF is part of your CTC, its share rises by the
        same amount, so in-hand pay falls by about ₹2,400 a month. The money is not lost. It goes into your PF and pension. If your PF was already cut
        on full basic pay, the amount you pay does not change. See the <L href="/guides/pf-withdrawal-rules/">PF withdrawal rules</L> for
        when you can take it out.
      </p>

      <h2>Do the new labour codes reduce in-hand pay?</h2>
      <p>
        They can, for some people. Since 21 November 2025, if allowances are more than half of your total pay, the extra part
        counts as wages for PF and gratuity. With basic pay at 40%, that can mean more PF and a larger gratuity amount inside the same
        CTC. If your PF is capped at ₹25,000 of pay, the PF part does not change. Ask HR how your company applies the rule.
      </p>

      <h2>How much more do 13, 14 or 15 LPA pay?</h2>
      <Table
        head={["CTC", "Tax a year, PF on full basic", "In hand a month, PF on full basic", "Tax a year, PF capped", "In hand a month, PF capped"]}
        rows={[11, 12, 13, 14, 15].map((x) => {
          const a = pay(x);
          const b = pay(x, { pf: "capped" });
          return [`${x} LPA`, inr(a.incomeTax), inr(a.month), inr(b.incomeTax), inr(b.month)];
        })}
      />
      <p>
        With this split, tax starts at about {dipFull.start.toFixed(1)} LPA ({dipCapped.start.toFixed(1)} LPA if PF is capped). Between
        about {dipFull.start.toFixed(1)} and {dipFull.back.toFixed(1)} LPA, a higher CTC pays <em>less</em> in hand each month, because the tax
        rebate falls away faster than pay rises. So when you <L href="/guides/first-salary-negotiation-india/">negotiate</L>, an offer in
        that range is worth no more than one just below it.
      </p>
      <p>
        Other offers worked through the same way:{" "}
        {[6, 8, 10, 15, 20].map((x, i) => (
          <span key={x}>
            {i > 0 && ", "}
            <L href={`/guides/${x}-lpa-in-hand-salary/`}>{x} LPA in hand</L>
          </span>
        ))}
        .
      </p>

      <h2>What to check in a 12 LPA offer letter</h2>
      <p>
        Ask three things: how much of the CTC is variable and how much of it was paid last year, whether PF is on full basic pay
        or capped, and whether a joining bonus must be paid back if you leave early. The{" "}
        <L href="/tools/offer-letter-check/">offer letter check</L> reads a letter for these points, and the{" "}
        <L href="/tools/offer-compare/">offer comparison</L> puts two offers side by side.
      </p>

      <h2>How we worked this out</h2>
      <p>
        The figures come from the same code as our calculator, for tax year 2026-27 (1 April 2026 to 31 March 2027), checked
        against the Income-tax Act, 2025 and the September 2026 PF notification. They are for a person under 60 with no other income. “PF capped” uses the
        new ₹25,000 limit for a full year. Your payslip can differ a little because of your state’s professional tax and rounding. This is general information, not tax advice.
      </p>
    </>
  ),
  sources: [
    { label: "Income-tax Act, 2025 (Gazette of India)", href: "https://egazette.gov.in/WriteReadData/2025/265620.pdf" },
    { label: "Budget 2026-27 memorandum: income tax rates", href: "https://www.indiabudget.gov.in/doc/memo.pdf" },
    { label: "PF wage limit of ₹25,000, S.O. 5109(E), 17 September 2026 (Gazette of India)", href: "https://egazette.gov.in/WriteReadData/2026/276299.pdf" },
    { label: "EPFO press meet on the PF wage ceiling of ₹25,000, 23 September 2026 (PIB)", href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2314111" },
    { label: "Ministry of Labour: questions and answers on the labour codes (October 2026)", href: "https://www.labour.gov.in/static/uploads/2026/11/da640b1558a315e81e22ce5ac12f463f.pdf" },
  ],
};


// ---------------------------------------------------------------- 5. more salary levels (one page each)

/** Old-regime deductions (beyond the standard deduction and your PF) at which it charges the same tax as the new regime. */
function oldTie(lpa: number, newTax: number): number {
  let lo = 0, hi = lpa * 100_000;
  if (pay(lpa, { regime: "old" }).incomeTax <= newTax) return 0;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (pay(lpa, { regime: "old", otherDeductions: mid }).incomeTax <= newTax) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi / 1000) * 1000;
}

function lpaGuide(lpa: number): Guide {
  const b = pay(lpa);
  const cap = pay(lpa, { pf: "capped" });
  const b50 = pay(lpa, { basicPct: 50 });
  const none = pay(lpa, { pf: "none" });
  const varAmt = Math.round(lpa * 10_000); // 10% of CTC as variable pay
  const varPaid = pay(lpa, { variable: varAmt });
  const varUnpaid = pay(lpa, { variable: varAmt, variablePayoutPct: 0 });
  const o0 = pay(lpa, { regime: "old" });
  const o80 = pay(lpa, { regime: "old", otherDeductions: Math.max(0, 150_000 - b.pf) });
  const oAll = pay(lpa, { regime: "old", otherDeductions: Math.max(0, 150_000 - b.pf) + 25_000 + 192_000 });
  const capDiffers = Math.round(cap.month) !== Math.round(b.month);
  const taxFree = b.incomeTax === 0;
  const tie = oldTie(lpa, b.incomeTax);
  const bestOld = Math.max(o0.month, o80.month, oAll.month);
  const slug = `${lpa}-lpa-in-hand-salary`;
  const lakh = `₹${n(lpa * 100_000)}`;
  const near = [lpa - 2, lpa - 1, lpa, lpa + 1, lpa + 2].filter((x) => x >= 3 && x !== 12);
  return {
    slug,
    title: `${lpa} LPA in-hand salary per month (FY 2026-27)`,
    description: `A ${lpa} LPA CTC pays about ${inr(b.month)} a month in hand in FY 2026-27 (new regime, ${taxFree ? "no income tax" : `${inr(b.incomeTax)} tax a year`}). Full breakdown, old regime and PF.`,
    lead: `How much of a ${lpa} LPA offer reaches your bank account each month in FY 2026-27, ${taxFree ? "why it pays no income tax" : "how much income tax it pays"}, and which tax regime pays more.`,
    published: "2026-12-25",
    updated: "2026-12-25",
    kicker: "Salary",
    shareTitle: `${lpa} LPA in hand: about ${inr(b.month)} a month`,
    summary: (
      <p>
        A {lpa} LPA CTC gives about {inr(b.month)} a month in hand in FY 2026-27 under the new tax regime, if basic pay is 40% of
        CTC and PF is cut on full basic pay.{capDiffers ? <> If your employer caps PF at the legal limit, it is about {inr(cap.month)}.</> : null}{" "}
        {taxFree
          ? <>Income tax is zero, because the gross salary is under ₹12,75,000.</>
          : <>Income tax in the new regime is about {inr(b.incomeTax)} a year ({inr(b.incomeTax / 12)} a month).</>}{" "}
        {bestOld > b.month + 1
          ? <>The old regime pays more only with large deductions, above about {inr(tie)} on top of PF.</>
          : <>The old regime does not pay more at this salary with common deductions.</>}
      </p>
    ),
    body: (
      <>
        <h2>How much is {lpa} LPA in hand per month?</h2>
        <p>
          {lpa} LPA is a cost to company (CTC) of {lakh} a year, or {inr(lpa * 100_000 / 12)} a month. You do not receive all of
          it, because the CTC includes the employer’s PF and usually gratuity.
        </p>
        <Table
          head={["Part of the CTC", "A year", "A month"]}
          rows={[
            ["CTC", inr(lpa * 100_000), inr(lpa * 100_000 / 12)],
            ["Minus employer’s PF (12% of basic)", inr(b.breakdown.employerPf), inr(b.breakdown.employerPf / 12)],
            ["Minus gratuity (4.81% of basic)", inr(b.breakdown.gratuity), inr(b.breakdown.gratuity / 12)],
            [<strong key="g">Gross salary</strong>, <strong key="gy">{inr(b.gross)}</strong>, <strong key="gm">{inr(b.gross / 12)}</strong>],
            ["Minus your PF (12% of basic)", inr(b.pf), inr(b.pf / 12)],
            ["Minus professional tax", inr(b.pt), inr(b.pt / 12)],
            ["Minus income tax, new regime", inr(b.incomeTax), inr(b.incomeTax / 12)],
            [<strong key="n">In hand</strong>, <strong key="ny">{inr(b.net)}</strong>, <strong key="nm">{inr(b.month)}</strong>],
          ]}
        />
        <p>
          This uses basic pay of {inr(b.breakdown.basic)} a year (40% of CTC) and ₹2,500 of professional tax, the most a state can
          charge. Enter your own split in the <L href="/tools/in-hand-salary-calculator/">in-hand salary calculator</L>.
        </p>

        <h2>Why do two {lpa} LPA offers pay different amounts?</h2>
        <p>The CTC is the same, but the split is not. Each of these is a {lpa} LPA offer in the new regime:</p>
        <Table
          head={["How the offer is built", "In hand a month"]}
          rows={[
            ["Basic 40%, PF on full basic", inr(b.month)],
            ...(capDiffers ? [["Basic 40%, PF capped at the legal limit", inr(cap.month)]] : []),
            ["Basic 50%, PF on full basic", inr(b50.month)],
            ["Basic 40%, no PF", inr(none.month)],
            [`Basic 40%, full PF, and ${inr(varAmt)} of the CTC is variable pay`, `${inr(varUnpaid.month)} in a normal month. ${inr(varPaid.month)} on average if the whole bonus is paid`],
          ]}
        />
        <p>
          A lower in-hand amount is not always a worse offer. PF is your money, saved with interest: the{" "}
          <L href="/tools/pf-calculator/">PF calculator</L> shows what it grows to. Variable pay is different, because it may not be
          paid in full.{capDiffers ? null : <> At this salary basic pay is under the ₹25,000 PF wage limit, so capping PF changes nothing.</>}
        </p>

        <h2>How much income tax is there on {lpa} LPA?</h2>
        {taxFree ? (
          <p>
            None in the new regime, for most salaried people. Tax is zero when taxable income is ₹12,00,000 or less, and you first
            take off a ₹75,000 standard deduction. On a {lpa} LPA CTC the gross salary is {inr(b.gross)}, well under ₹12,75,000. PF
            and professional tax still come out of your pay. Some income, such as profit on shares, is taxed separately and does
            not get this rebate.
          </p>
        ) : (
          <p>
            About {inr(b.incomeTax)} a year in the new regime, including the 4% cess. The gross salary of {inr(b.gross)} is above
            ₹12,75,000, so the rebate that makes lower salaries tax-free does not apply, and tax is charged by slab on the
            income above ₹4,00,000 after the ₹75,000 standard deduction. Your city does not change income tax; only professional
            tax differs by state, by at most ₹2,500 a year.
          </p>
        )}

        <h2>New or old tax regime: which is better for {lpa} LPA?</h2>
        <Table
          head={["Regime and deductions", "Tax and cess a year", "In hand a month"]}
          rows={[
            [<strong key="r">New regime</strong>, inr(b.incomeTax), <strong key="m">{inr(b.month)}</strong>],
            ["Old: standard deduction, professional tax and your PF", inr(o0.incomeTax), inr(o0.month)],
            ["Old: the same, with 80C filled to ₹1,50,000", inr(o80.incomeTax), inr(o80.month)],
            ["Old: also ₹25,000 of health insurance and ₹1,92,000 of HRA", inr(oAll.incomeTax), inr(oAll.month)],
          ]}
        />
        <p>
          The HRA row is for someone who pays ₹20,000 a month in rent and gets ₹20,000 a month of house rent allowance. In-hand
          amounts are before you pay for the insurance and 80C investments.{" "}
          {taxFree
            ? <>The new regime already charges no tax here, so the old one can at best match it. The new regime is the default, so you do not need to do anything to get it.</>
            : tie > 0
              ? <>The old regime charges less tax only if your deductions beyond the standard deduction and PF add up to more than about {inr(tie)}: typically 80C, HRA and home loan interest together.</>
              : <>At this salary the old regime charges no more tax than the new one even without extra deductions.</>}
        </p>

        <h2>How do nearby salaries compare?</h2>
        <Table
          head={["CTC", "Tax a year (new regime)", "In hand a month"]}
          rows={near.map((x) => {
            const a = pay(x);
            return [x === lpa ? <strong key={x}>{x} LPA</strong> : `${x} LPA`, inr(a.incomeTax), inr(a.month)];
          })}
        />
        <p>
          The same split is used for each row. For 12 LPA, see <L href="/guides/12-lpa-in-hand-salary/">the 12 LPA breakdown</L>,
          which also shows the range just above ₹12.75 lakh of gross pay where a higher CTC pays less in hand.
        </p>

        <h2>What to check in a {lpa} LPA offer letter</h2>
        <p>
          Ask how much of the CTC is variable and how much of it was paid last year, whether PF is on full basic pay or capped,
          and whether a joining bonus must be paid back if you leave early. The <L href="/tools/offer-letter-check/">offer letter check</L>{" "}
          reads a letter for these points, the <L href="/tools/offer-compare/">offer comparison</L> puts two offers side by side,
          and the <L href="/guides/first-salary-negotiation-india/">negotiation guide</L> helps you ask for more.
        </p>

        <h2>How we worked this out</h2>
        <p>
          The figures come from the same code as our calculator, for tax year 2026-27 (1 April 2026 to 31 March 2027), checked
          against the Income-tax Act, 2025 and the September 2026 PF notification. They are for a person under 60 with no other
          income. “PF capped” uses the ₹25,000 limit for a full year. Your payslip can differ a little because of your state’s
          professional tax and rounding. This is general information, not tax advice.
        </p>
      </>
    ),
    sources: lpa12.sources,
  };
}

const LPA_GUIDES = [6, 8, 10, 15, 20].map(lpaGuide);

export const DATA_GUIDES: Guide[] = [hiring, skills, remote, lpa12, ...LPA_GUIDES];
