// Run: node --test --experimental-strip-types src/lib/text/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("./test-hooks.ts", import.meta.url).href);
const { extractYearsRequired, headlineYears, extractDateRanges, totalYears, describeYears } = (await import("./experience")) as typeof import("./experience");
const { findDegrees, highestDegree, degreeRequirement, extractGradYears, extractGrades } = (await import("./education")) as typeof import("./education");
const { extractSalaries, formatSalary } = (await import("./salary")) as typeof import("./salary");
const { splitJobPost, splitResume } = (await import("./sections")) as typeof import("./sections");
const { extractTitle, classifyJobLines, detectWorkMode, detectSponsorship, guessLevel, extractLocations } = (await import("./jobpost")) as typeof import("./jobpost");

const yrs = (t: string) => extractYearsRequired(t).map((m) => [m.min, m.max]);

test("years of experience: common shapes", () => {
  assert.deepEqual(yrs("3+ years of experience in Python"), [[3, null]]);
  assert.deepEqual(yrs("2-4 yrs exp required"), [[2, 4]]);
  assert.deepEqual(yrs("A minimum of two years of professional experience"), [[2, null]]);
  assert.deepEqual(yrs("Experience: 1 to 3 years"), [[1, 3]]);
  assert.deepEqual(yrs("6 months of experience with Excel"), [[0.5, null]]);
  assert.deepEqual(yrs("Freshers welcome"), [[0, null]]);
  assert.equal(extractYearsRequired("5+ years of experience in B2B sales.")[0].subject, "B2B sales");
});

test("years of experience: ignores ages, bonds and history", () => {
  assert.deepEqual(yrs("Candidates must be 18 years old"), []);
  assert.deepEqual(yrs("We have been around for 20 years"), []);
  assert.deepEqual(yrs("Graduated within the last 2 years"), []);
  assert.deepEqual(yrs("Sign a 2 year bond"), []);
  assert.deepEqual(yrs("Founded in 2015, we are 120 people"), []);
});

test("headline years is the highest minimum", () => {
  const h = headlineYears(extractYearsRequired("1+ years with AWS. 3+ years of experience building APIs."));
  assert.equal(h?.min, 3);
  assert.equal(describeYears({ min: 3, max: null }), "3+ years");
  assert.equal(describeYears({ min: 2, max: 4 }), "2-4 years");
  assert.equal(describeYears({ min: 0.5, max: null }), "6+ months");
  assert.equal(describeYears({ min: 1, max: null }), "1+ year");
});

test("resume date ranges and total years", () => {
  const now = new Date(2026, 5, 1); // June 2026
  const r = extractDateRanges("Analyst, Jun 2024 - Present\nIntern, May 2023 – Aug 2023\nTutor 2021-2022", now);
  assert.equal(r.length, 3);
  assert.equal(r[0].ongoing, true);
  assert.equal(totalYears(r.slice(0, 1)), 2.1); // Jun 2024..Jun 2026 = 25 months
  assert.equal(totalYears([{ from: 0, to: 11 }, { from: 6, to: 17 }]), 1.5);
  assert.equal(extractDateRanges("01/2020 - 03/2021", now).length, 1);
});

test("degrees: worldwide spellings, guarded short forms", () => {
  const lv = (t: string) => findDegrees(t).map((d) => d.level);
  assert.deepEqual(lv("B.Tech in Computer Science"), ["bachelor"]);
  assert.deepEqual(lv("BSc (Hons) Economics"), ["bachelor"]);
  assert.deepEqual(lv("MBA or Master's degree"), ["master", "master"]);
  assert.deepEqual(lv("Proficient in MS Excel"), []);
  assert.deepEqual(lv("Works with the BA team"), []);
  assert.deepEqual(lv("A-levels and a PhD"), ["high-school", "doctorate"]);
  assert.equal(highestDegree("BS in Finance, 2025. High school diploma."), "bachelor");
});

test("degree requirement: minimum, preferred, fields", () => {
  const r = degreeRequirement("Bachelor's degree in Computer Science, Engineering or a related field required; Master's preferred. Or equivalent experience.");
  assert.equal(r.minimum, "bachelor");
  assert.equal(r.preferred, "master");
  assert.equal(r.orEquivalent, true);
  assert.ok(r.fields.includes("Computer Science"));
  assert.ok(r.fields.includes("Engineering"));
  assert.equal(degreeRequirement("Currently pursuing a Bachelor's degree").enrolled, true);
});

test("graduation years and grade cut-offs", () => {
  assert.deepEqual(extractGradYears("Open to 2025 and 2026 graduates"), [2025, 2026]);
  assert.deepEqual(extractGradYears("Class of 2026 only"), [2026]);
  assert.deepEqual(extractGradYears("Batch: 2025"), [2025]);
  const g = extractGrades("Minimum CGPA of 7.0/10, 60% throughout in 10th and 12th, no active backlogs. GPA 3.0+ preferred. A 2:1 degree.");
  const kinds = g.map((x) => x.kind);
  assert.ok(kinds.includes("gpa"));
  assert.ok(kinds.includes("percent"));
  assert.ok(kinds.includes("backlogs"));
  assert.ok(kinds.includes("uk-class"));
  const cgpa = g.find((x) => x.kind === "gpa" && x.value === 7);
  assert.equal(cgpa?.scale, 10);
});

test("salaries in many currencies", () => {
  const s = (t: string) => extractSalaries(t).map((x) => [x.currency, x.min, x.max, x.period]);
  assert.deepEqual(s("$80,000 - $100,000 a year"), [["USD", 80000, 100000, "year"]]);
  assert.deepEqual(s("£28k–£32k per annum"), [["GBP", 28000, 32000, "year"]]);
  assert.deepEqual(s("CTC: 6-8 LPA"), [["INR", 600000, 800000, "year"]]);
  assert.deepEqual(s("Stipend: Rs. 25,000 per month"), [["INR", 25000, null, "month"]]);
  assert.deepEqual(s("S$4,500/month"), [["SGD", 4500, null, "month"]]);
  assert.deepEqual(s("$25/hr"), [["USD", 25, null, "hour"]]);
  assert.deepEqual(s("INR 12 lakh per annum"), [["INR", 1200000, null, "year"]]);
  assert.deepEqual(s("3+ years of experience, 2 days a week, founded 2015"), []);
  assert.equal(formatSalary({ currency: "INR", min: 600000, max: 800000, period: "year" }), "₹6–8 lakh a year");
  assert.equal(formatSalary({ currency: "USD", min: 80000, max: 100000, period: "year" }), "$80,000–$100,000 a year");
});

const JD = `Junior Data Analyst - Acme Retail
Location: Pune, India (Hybrid, 3 days a week in office)

About the role
You will build dashboards and help the team decide.

Requirements:
- 2+ years of experience with SQL
- Bachelor's degree in Statistics or a related field
- Strong communication skills

Nice to have
- Python
- Experience with Tableau is a plus

We are unable to sponsor visas for this role.`;

test("sections split a job post by headings", () => {
  const kinds = splitJobPost(JD).map((s) => s.kind);
  assert.ok(kinds.includes("requirements"));
  assert.ok(kinds.includes("preferred"));
  assert.ok(kinds.includes("responsibilities"));
  const resume = splitResume("Asha Rao\nasha@example.com\n\nEducation\nBSc\n\nWork Experience\nIntern\n\nTechnical Skills\nSQL");
  assert.deepEqual(resume.map((s) => s.kind), ["header", "education", "experience", "skills"]);
});

test("job post reading: title, tiers, mode, visa, level", () => {
  assert.equal(extractTitle(JD), "Junior Data Analyst");
  const { lines, hasRequirementHeadings } = classifyJobLines(JD);
  assert.equal(hasRequirementHeadings, true);
  const must = lines.filter((l) => l.tier === "must").map((l) => l.text);
  const nice = lines.filter((l) => l.tier === "nice").map((l) => l.text);
  assert.ok(must.some((l) => l.includes("SQL")));
  assert.ok(nice.some((l) => l.includes("Python")));
  assert.ok(nice.some((l) => l.includes("Tableau")));
  assert.equal(detectWorkMode(JD).mode, "hybrid");
  assert.equal(detectWorkMode("This is a fully remote role (EU only)").mode, "remote");
  assert.equal(detectWorkMode("This is not a remote role. Work on-site in Austin.").mode, "onsite");
  assert.equal(detectSponsorship(JD).status, "no-sponsorship");
  assert.equal(detectSponsorship("Visa sponsorship is available.").status, "sponsors");
  assert.equal(detectSponsorship("Must be authorized to work in Canada.").status, "authorization-required");
  assert.equal(detectSponsorship("Nothing about it.").status, "not-stated");
  assert.ok(extractLocations(JD)[0].startsWith("Pune, India"));
  const lvl = guessLevel("Junior Data Analyst", JD, 2);
  assert.equal(lvl.level, "entry");
  assert.equal(lvl.titleSaysEarly, true);
  assert.equal(guessLevel("Senior Software Engineer", "", 6).level, "senior");
  assert.equal(guessLevel("Software Engineering Intern, Summer 2026", "", null).level, "intern");
});
