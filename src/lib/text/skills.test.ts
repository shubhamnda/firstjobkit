// Run: node --test --experimental-strip-types src/lib/text/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("./test-hooks.ts", import.meta.url).href);
const { tokenize, isJoined } = (await import("./tokenize")) as typeof import("./tokenize");
const { singularize, stem } = (await import("./stem")) as typeof import("./stem");
const { normalizeText, stripBullet, wordCount } = (await import("./normalize")) as typeof import("./normalize");
const { findSkills, countSkills, skillIds, SKILLS, getSkill } = (await import("./skills")) as typeof import("./skills");
const { extractKeyTerms, stemTokens, containsSequence } = (await import("./keywords")) as typeof import("./keywords");

const names = (text: string) => findSkills(text).map((m) => m.skill.name);

test("tokenize keeps job-text shapes and offsets", () => {
  const t = tokenize("C++, C#, .NET and R&D at AT&T; Excel's 3+");
  assert.deepEqual(
    t.map((x) => x.norm),
    ["c++", "c#", ".net", "and", "r&d", "at", "at&t", "excel", "3+"],
  );
  const src = "Hello  world";
  const [a, b] = tokenize(src);
  assert.equal(src.slice(a.start, a.end), "Hello");
  assert.equal(src.slice(b.start, b.end), "world");
  assert.equal(isJoined("front-end", tokenize("front-end")[0], tokenize("front-end")[1]), true);
  assert.equal(isJoined("front.\nend", tokenize("front.\nend")[0], tokenize("front.\nend")[1]), false);
});

test("stemming folds plurals and verb forms", () => {
  assert.equal(singularize("databases"), "database");
  assert.equal(singularize("companies"), "company");
  assert.equal(singularize("processes"), "process");
  assert.equal(singularize("analytics"), "analytics");
  assert.equal(singularize("sales"), "sales");
  assert.equal(stem("managing"), stem("managed"));
  assert.equal(stem("manage"), stem("managed"));
  assert.equal(stem("planning"), stem("plan"));
  assert.equal(stem("c++"), "c++");
});

test("normalize and bullets", () => {
  assert.equal(normalizeText("“Hi” – it’s me"), "\"Hi\" - it's me");
  assert.equal(stripBullet("• Built a thing"), "Built a thing");
  assert.equal(stripBullet("1. Built a thing"), "Built a thing");
  assert.equal(stripBullet("- Built"), "Built");
  assert.equal(wordCount("Built 3 dashboards in Power BI."), 6);
});

test("skills: aliases resolve to one canonical skill", () => {
  assert.deepEqual(names("js and postgres"), ["JavaScript", "PostgreSQL"]);
  assert.deepEqual(names("Experience with ML and NLP"), ["Machine learning", "Natural language processing"]);
  assert.deepEqual(names("Node.js, nodejs, node js"), ["Node.js", "Node.js", "Node.js"]);
  assert.deepEqual(names("CI/CD pipelines"), ["CI/CD"]);
  assert.deepEqual(names("front-end and front end"), ["Frontend development", "Frontend development"]);
  assert.deepEqual(names("pivot tables"), ["Microsoft Excel"]);
});

test("skills: longest alias wins", () => {
  assert.deepEqual(names("Google Cloud Platform"), ["Google Cloud"]);
  assert.deepEqual(names("Lean Six Sigma Green Belt"), ["Six Sigma Green Belt"]);
  assert.deepEqual(names("regression testing"), ["Manual testing"]);
});

test("skills: exact forms need the right capitalisation", () => {
  assert.deepEqual(names("Python, R and Go"), ["Python", "R", "Go"]);
  assert.deepEqual(names("we go to r&d meetings"), []);
  assert.deepEqual(names("Go-to-market launch"), ["Go-to-market strategy"]);
  assert.deepEqual(names("You will excel in Excel"), ["Microsoft Excel"]);
  assert.deepEqual(names("React and react quickly"), ["React"]);
  assert.deepEqual(names("MS Excel and MS Word"), ["Microsoft Excel", "Microsoft Word"]);
});

test("skills: non-tech roles", () => {
  const n = names("Account reconciliation, GAAP, QuickBooks, accounts payable, FP&A and variance analysis");
  assert.deepEqual(n, ["Account reconciliation", "GAAP", "QuickBooks", "Accounts payable", "FP&A", "Variance analysis"]);
  assert.deepEqual(names("Epic EHR, ICD-10 and CPT codes, prior authorization"), ["Epic", "ICD-10", "CPT coding", "Prior authorization"]);
  assert.deepEqual(names("Salesforce, cold calling and lead gen"), ["Salesforce", "Cold calling", "Lead generation"]);
  assert.deepEqual(names("Figma wireframes and usability testing"), ["Figma", "Wireframing", "Usability testing"]);
  assert.deepEqual(names("SEO, Google Analytics 4 and email campaigns"), ["SEO", "Google Analytics", "Email marketing"]);
});

test("skills: plurals and categories", () => {
  assert.deepEqual(names("financial models and dashboards"), ["Financial modeling", "Data visualization"]);
  const counts = countSkills("SQL, sql and SQL. Python once.");
  assert.equal(counts[0].skill.name, "SQL");
  assert.equal(counts[0].count, 3);
  assert.ok(skillIds("Tableau").has("tableau"));
  assert.equal(getSkill("python")?.category, "technical");
  assert.equal(getSkill("communication")?.category, "soft");
});

test("skills dictionary is large and ids are unique", () => {
  assert.ok(SKILLS.length >= 300, `only ${SKILLS.length} skills`);
  const ids = new Set(SKILLS.map((s) => s.id));
  assert.equal(ids.size, SKILLS.length, "duplicate skill ids");
});

test("key terms are counted by stem, without filler", () => {
  const terms = extractKeyTerms("Own customer onboarding. Improve customer onboarding flows. Strong communication skills required.");
  const t = terms.find((x) => x.display === "customer onboarding");
  assert.ok(t);
  assert.equal(t.count, 2);
  assert.ok(!terms.some((x) => x.display === "strong"));
  assert.ok(containsSequence(stemTokens("Onboarded customers; managed customer onboarding."), t.stems));
  assert.ok(!containsSequence(stemTokens("customer support onboarding"), t.stems));
});
