/**
 * Classifier tests. Run: pnpm test:pipeline   (node --test via tsx)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyJob, classifyTitle, experienceYears, graduationYears } from "./lib/classify";
import { categorize } from "./lib/category";
import { correctIndiana, parseLocations } from "./lib/geo";
import { detectVisa } from "./lib/visa";
import { extractSalary } from "./lib/salary";
import { extractSkills } from "./lib/skills";

const NOW = new Date("2026-12-05T00:00:00Z");
const lv = (title: string, text = "", hints = {}) => classifyJob(title, text, hints, NOW).level;

test("tricky titles from the spec", () => {
  assert.equal(lv("Associate Product Manager"), "entry");
  assert.equal(lv("Associate Director, Engineering"), null);
  assert.equal(lv("Software Engineer II"), null);
  assert.equal(lv("Werkstudent Data (m/w/d)"), "internship");
  assert.equal(lv("Senior Intern Coordinator"), null);
  assert.equal(lv("Apprentice Electrician"), "apprenticeship");
  const g = classifyJob("Graduate Software Engineer 2026", "", {}, NOW);
  assert.equal(g.level, "new_grad");
  assert.deepEqual(g.gy, [2026]);
  const j = classifyJob("Junior Data Analyst (3+ years)", "", {}, NOW);
  assert.equal(j.level, "entry");
  assert.equal(j.y, 3);
});

test("internships", () => {
  assert.equal(lv("Software Engineering Intern, Summer 2027"), "internship");
  assert.equal(lv("Product Manager Intern"), "internship");
  assert.equal(lv("Stage - Développeur Full Stack (H/F)"), "internship");
  assert.equal(lv("Praktikum im Bereich Marketing"), "internship");
  assert.equal(lv("Co-op Student, Mechanical Engineering (Fall 2026)"), "internship");
  assert.equal(lv("Summer Analyst - Investment Banking"), "internship");
  assert.equal(lv("Industrial Placement Year - Finance"), "internship");
  assert.equal(lv("Masterarbeit: Machine Learning für Sensordaten"), "internship");
  assert.equal(lv("Becario/a de Marketing Digital"), "internship");
  assert.equal(lv("Estágio em Engenharia de Dados"), "internship");
});

test("new grad / entry / apprenticeship", () => {
  assert.equal(lv("Software Engineer, New Grad"), "new_grad");
  assert.equal(lv("Graduate Engineer Trainee (GET) - 2026 Batch"), "new_grad");
  assert.equal(lv("Software Engineer - Early Career"), "new_grad");
  assert.equal(lv("Fresher - Associate Software Engineer"), "new_grad");
  assert.equal(lv("Graduate Area Manager"), "new_grad");
  assert.equal(lv("Trainee Solicitor 2028 Intake"), "new_grad");
  assert.equal(lv("Junior Frontend Developer"), "entry");
  assert.equal(lv("Software Engineer I"), "entry");
  assert.equal(lv("Associate Software Engineer"), "entry");
  assert.equal(lv("Associate Consultant"), "entry");
  assert.equal(lv("Entry-Level Sales Development Representative"), "entry");
  assert.equal(lv("Junior Account Manager"), "entry");
  assert.equal(lv("Level 3 Software Developer Apprenticeship"), "apprenticeship");
  assert.equal(lv("Ausbildung zum Fachinformatiker für Anwendungsentwicklung (m/w/d)"), "apprenticeship");
  assert.equal(lv("Alternance - Chargé(e) de marketing"), "apprenticeship");
});

test("exclusions", () => {
  for (const t of [
    "Senior Software Engineer",
    "Sr. Data Scientist",
    "Staff Engineer, Infrastructure",
    "Lead Product Designer",
    "Principal Architect",
    "Engineering Manager",
    "Product Manager",
    "Director of Sales",
    "Head of Marketing",
    "VP, Finance",
    "Software Engineer III",
    "SDE-2, Payments",
    "Data Analyst 2",
    "Associate Director, Clinical Operations",
    "Associate Vice President - Risk",
    "Associate Manager, Operations",
    "Assistant Manager",
    "University Recruiter",
    "Campus Recruiting Lead",
    "Early Careers Program Manager",
    "Intern Program Coordinator",
    "Graduate Recruitment Manager",
    "Apprenticeship Skills Coach",
    "Junior Partner",
    "Experienced Hire - Audit",
    "Mid-Level Backend Engineer",
    "Investment Banking Associate",
    "Associate, Private Equity",
    "Associate General Counsel",
  ])
    assert.equal(lv(t), null, t);
});

test("neutral titles need explicit signals", () => {
  assert.equal(lv("Software Engineer"), null);
  assert.equal(lv("Software Engineer", "This is an entry-level role for people who love to build."), "entry");
  assert.equal(lv("Software Engineer", "This is not an entry-level role."), null);
  assert.equal(lv("Software Engineer", "", { intern: true }), "internship");
  // a bare structured "entry level" flag is not enough; it needs early-career wording too
  assert.equal(lv("Software Engineer", "", { entry: true }), null);
  assert.equal(lv("Software Engineer", "A great first job for recent graduates.", { entry: true }), "entry");
  assert.equal(lv("Associate Veterinarian"), null);
  assert.equal(lv("Data Center Technician (freelance), levels 1-2"), null);
  assert.equal(lv("IT Help Desk Tier 1"), "entry");
  assert.equal(lv("Software Engineer", "You have 3+ years of experience.", { entry: true }), null);
  assert.equal(lv("Cashier", "", { entry: true }), null);
  assert.equal(lv("Data Analyst", "No prior experience required. Training provided."), "entry");
});

test("experience years", () => {
  assert.equal(experienceYears("You have 3+ years of professional software engineering experience."), 3);
  assert.equal(experienceYears("2-4 years of relevant experience; ideally 6 years of experience with Go"), 6);
  assert.equal(experienceYears("Our team has 10+ years of experience in fintech."), undefined);
  assert.equal(experienceYears("Pursuing a 4-year degree in CS"), undefined);
  assert.equal(experienceYears("Mindestens 2 Jahre Berufserfahrung"), 2);
  assert.equal(lv("Junior Developer", "Requires 5+ years of experience in Java."), null);
});

test("graduation years", () => {
  assert.deepEqual(graduationYears("Open to the class of 2027.", NOW), [2027]);
  assert.deepEqual(graduationYears("Candidates graduating in May 2026 or December 2026", NOW), [2026]);
  assert.deepEqual(graduationYears("2025/2026 batch B.Tech freshers", NOW), [2025, 2026]);
  assert.deepEqual(graduationYears("Expected graduation between December 2026 and June 2027", NOW), [2026, 2027]);
  assert.equal(graduationYears("Founded in 2015", NOW), undefined);
});

test("title verdict reasons", () => {
  assert.equal(classifyTitle("Senior Intern Coordinator").excluded, true);
  assert.equal(classifyTitle("Lead Generation Intern").level, "internship");
});

test("categories", () => {
  assert.equal(categorize("Machine Learning Engineer Intern", ""), "ai_ml");
  assert.equal(categorize("Data Analyst", ""), "data");
  assert.equal(categorize("Junior Frontend Developer", ""), "software");
  assert.equal(categorize("Product Design Intern", ""), "design");
  assert.equal(categorize("Associate Product Manager", ""), "product");
  assert.equal(categorize("Financial Analyst, New Grad", ""), "finance");
  assert.equal(categorize("Apprentice Electrician", ""), "hardware");
  assert.equal(categorize("Sales Development Representative", ""), "sales");
  assert.equal(categorize("Trainee Solicitor", ""), "legal");
  assert.equal(categorize("Recruiting Coordinator Intern", ""), "people");
  assert.equal(categorize("Intern", "Marketing"), "marketing");
});

test("geo", () => {
  const a = parseLocations(["Bengaluru, Karnataka, India"]);
  assert.deepEqual(a.countries, ["IN"]);
  assert.deepEqual(a.regions, ["india"]);
  assert.deepEqual(parseLocations(["San Francisco, CA"]).countries, ["US"]);
  assert.deepEqual(parseLocations(["Toronto, ON"]).countries, ["CA"]);
  assert.deepEqual(parseLocations(["London, UK"]).regions, ["uk_ireland"]);
  assert.deepEqual(parseLocations(["Berlin"]).regions, ["europe"]);
  assert.deepEqual(parseLocations(["Gurugram"]).countries, ["IN"]);
  assert.deepEqual(parseLocations(["Indianapolis, IN"]).countries, ["US"]);
  // "IN" after a US town is Indiana, not India
  assert.deepEqual(parseLocations(["Clarksville, IN"]).countries, ["US"]);
  assert.deepEqual(parseLocations(["Nappanee, IN, United States"]).countries, ["US"]);
  assert.deepEqual(parseLocations(["Optometrist - Clarksville, IN"]).countries, ["US"]);
  assert.deepEqual(parseLocations(["Munster, IN · Hybrid · Hobart, IN"]).countries, ["US"]);
  assert.deepEqual(parseLocations(["Pune, IN"]).countries, ["IN"]);
  assert.deepEqual(parseLocations(["Bengaluru, KA, IN"]).countries, ["IN"]);
  assert.deepEqual(parseLocations(["Maharashtra, IN"]).countries, ["IN"]);
  assert.deepEqual(parseLocations(["IN"]).countries, ["IN"]);
  assert.deepEqual(parseLocations(["Remote, IN"]).countries, ["IN"]);
  // jobs from an older crawl get the same fix at merge time
  const old = correctIndiana({ l: "Clarksville, IN, United States", co: ["IN", "US"], r: ["india", "north_america"] as never[] });
  assert.deepEqual(old.co, ["US"]);
  assert.equal(correctIndiana({ l: "Pune, IN", co: ["IN"], r: [] }).co[0], "IN");
  const r = parseLocations(["Remote"]);
  assert.equal(r.remote, true);
  assert.deepEqual(r.regions, ["remote_global"]);
  const rc = parseLocations(["Remote - Canada"]);
  assert.deepEqual(rc.countries, ["CA"]);
  assert.equal(rc.remote, true);
  assert.deepEqual(parseLocations(["Remote, EMEA"]).regions.includes("europe"), true);
  assert.deepEqual(parseLocations(["São Paulo, Brazil"]).regions, ["latin_america"]);
  assert.deepEqual(parseLocations(["Dubai"]).regions, ["middle_east_africa"]);
  assert.deepEqual(parseLocations(["Singapore"]).regions, ["asia_pacific"]);
});

test("visa", () => {
  assert.equal(detectVisa("We offer visa sponsorship for this role."), "yes");
  assert.equal(detectVisa("We sponsor H-1B visas."), "yes");
  assert.equal(detectVisa("Relocation and visa support available."), "yes");
  assert.equal(detectVisa("We are unable to sponsor visas for this position."), "no");
  assert.equal(detectVisa("Candidates must have the right to work in the UK without sponsorship."), "no");
  assert.equal(detectVisa("This role is not eligible for visa sponsorship."), "no");
  assert.equal(detectVisa("Great team, great snacks."), "unknown");
});

test("salary", () => {
  assert.deepEqual(extractSalary("The base salary range for this role is $120,000 - $150,000 USD per year."), {
    min: 120000,
    max: 150000,
    cur: "USD",
    per: "year",
  });
  assert.deepEqual(extractSalary("Stipend: ₹40,000 per month"), { min: 40000, max: 40000, cur: "INR", per: "month" });
  assert.deepEqual(extractSalary("CTC: 8-12 LPA"), { min: 800000, max: 1200000, cur: "INR", per: "year" });
  assert.deepEqual(extractSalary("Pay: £25/hour"), { min: 25, max: 25, cur: "GBP", per: "hour" });
  assert.deepEqual(extractSalary("Salary: €45k–€55k"), { min: 45000, max: 55000, cur: "EUR", per: "year" });
  assert.equal(extractSalary("We raised $50M from top investors."), undefined);
});

test("skills", () => {
  const k = extractSkills("Junior Data Engineer", "Python, SQL, Airflow and dbt on AWS. Nice to have: Spark, Docker.");
  for (const s of ["python", "sql", "airflow", "dbt", "aws", "spark", "docker"]) assert.ok(k.includes(s), s);
  assert.ok(k.length <= 8);
  assert.ok(!extractSkills("Intern", "We closed our Series C round").includes("c"));
});
