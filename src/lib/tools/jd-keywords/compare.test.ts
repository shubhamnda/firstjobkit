// Run: node --test --experimental-strip-types src/lib/tools/jd-keywords/compare.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { comparePosts, groupFor, postLabel, csvCell, sharedToCsv, sharedToText, sharedToList } = (await import("./compare")) as typeof import("./compare");
const { SAMPLE_POSTS, SAMPLE_RESUME } = (await import("./sample")) as typeof import("./sample");

const term = (r: ReturnType<typeof comparePosts>, label: string) => r.terms.find((t) => t.label.toLowerCase() === label.toLowerCase());

test("groupFor splits by share of posts", () => {
  assert.equal(groupFor(2, 2), "all");
  assert.equal(groupFor(1, 2), "one");
  assert.equal(groupFor(3, 3), "all");
  assert.equal(groupFor(2, 3), "most"); // 2 of 3 is more than half
  assert.equal(groupFor(1, 3), "one");
  assert.equal(groupFor(3, 4), "most");
  assert.equal(groupFor(2, 4), "some"); // exactly half is not most
  assert.equal(groupFor(3, 6), "some");
  assert.equal(groupFor(4, 6), "most");
  assert.equal(groupFor(5, 6), "most");
  assert.equal(groupFor(6, 6), "all");
});

test("postLabel falls back to the box number", () => {
  assert.equal(postLabel({ label: "  Acme   Corp ", text: "" }, 0), "Acme Corp");
  assert.equal(postLabel({ label: "", text: "" }, 2), "Post 3");
});

test("skills are matched by alias and counted per post", () => {
  const r = comparePosts([
    { label: "A", text: "We need SQL and JS. You will handle customer onboarding." },
    { label: "B", text: "Strong SQL, more SQL. JavaScript a plus." },
  ]);
  const sql = term(r, "SQL")!;
  assert.deepEqual(sql.counts, [1, 2]);
  assert.equal(sql.posts, 2);
  assert.equal(sql.total, 3);
  assert.equal(sql.group, "all");
  const js = term(r, "JavaScript")!;
  assert.equal(js.kind, "skill");
  assert.deepEqual(js.counts, [1, 1]); // "JS" and "JavaScript" are one skill
  assert.equal(js.inResume, null);
});

test("empty boxes are skipped but labels keep their box number", () => {
  const r = comparePosts([
    { label: "", text: "Excel and SQL" },
    { label: "", text: "   " },
    { label: "", text: "SQL and Python" },
  ]);
  assert.deepEqual(r.labels, ["Post 1", "Post 3"]);
  assert.equal(r.terms[0].label, "SQL");
  assert.deepEqual(r.terms[0].counts, [1, 1]);
  assert.deepEqual(r.onlyIn.map((ts) => ts.map((t) => t.label)), [["Microsoft Excel"], ["Python"]]);
});

test("phrases: shared ones kept, one-off wording dropped, repeated one-post phrases kept", () => {
  const r = comparePosts([
    { label: "A", text: "Plan store visits each month.\nWrite store visit notes.\nMenu planning for the cafe.\nMenu planning for events." },
    { label: "B", text: "Lead store visits with the area lead.\nShelf audits." },
  ]);
  const visits = term(r, "store visits")!;
  assert.ok(visits, r.terms.map((t) => t.label).join(", "));
  assert.equal(visits.group, "all");
  assert.deepEqual(visits.counts, [2, 1]); // "store visits" and "store visit" share stems
  // "store" and "visits" never appear on their own, so the longer phrase covers them
  assert.equal(term(r, "store"), undefined);
  assert.equal(term(r, "visits"), undefined);
  // repeated twice in A only: kept, in "only one post"
  const menu = term(r, "menu planning")!;
  assert.equal(menu.group, "one");
  assert.deepEqual(menu.counts, [2, 0]);
  // said once in one post: dropped
  assert.equal(term(r, "shelf audits"), undefined);
});

test("company blurbs and benefits are ignored when the post has other sections", () => {
  const r = comparePosts([
    { label: "A", text: "About us\nWe use Kubernetes daily.\n\nRequirements\n- SQL\n- Excel" },
    { label: "B", text: "Requirements\n- SQL and Kubernetes" },
  ]);
  assert.deepEqual(term(r, "Kubernetes")!.counts, [0, 1]);
  assert.equal(term(r, "Kubernetes")!.group, "one");
  // a post that is only a blurb is read whole
  const r2 = comparePosts([
    { label: "A", text: "About us\nWe use Kubernetes daily." },
    { label: "B", text: "Kubernetes" },
  ]);
  assert.equal(term(r2, "Kubernetes")!.group, "all");
});

test("logistics words never become keywords", () => {
  const r = comparePosts([
    { label: "A", text: "Remote. Salary 6 LPA. Monthly stipend. Python." },
    { label: "B", text: "Remote role, salary negotiable, monthly stipend. Python." },
  ]);
  for (const w of ["remote", "salary", "monthly stipend", "stipend", "lpa"]) assert.equal(term(r, w), undefined, w);
  assert.equal(term(r, "Python")!.group, "all");
});

test("resume check marks shared keywords found and missing", () => {
  const r = comparePosts(
    [
      { label: "A", text: "SQL, Tableau and customer onboarding." },
      { label: "B", text: "SQL, Tableau, customer onboarding and Excel." },
    ],
    "Skills: SQL. Ran customer onboarding calls.",
  );
  assert.equal(r.resume.given, true);
  assert.equal(term(r, "SQL")!.inResume, true);
  assert.equal(term(r, "Tableau")!.inResume, false);
  assert.deepEqual(r.resume.sharedMissing.map((t) => t.label), ["Tableau"]);
  assert.ok(r.resume.sharedFound.some((t) => t.label === "SQL"));
});

test("one post: no comparison, with a note", () => {
  const r = comparePosts([{ label: "A", text: "SQL and Excel" }]);
  assert.equal(r.labels.length, 1);
  assert.equal(r.shared.length, 0);
  assert.ok(r.notes[0].includes("at least two"));
  assert.deepEqual(comparePosts([]).terms, []);
});

test("unrelated posts share nothing and say so", () => {
  const r = comparePosts([
    { label: "A", text: "Python and Django" },
    { label: "B", text: "Nursing care and phlebotomy" },
  ]);
  assert.equal(r.shared.length, 0);
  assert.ok(r.notes.some((n) => n.includes("share no")));
});

test("odd characters and other scripts do not break it", () => {
  const r = comparePosts([
    { label: "😀 Post", text: "SQL 🚀🚀 — “Excel” • données • डेटा विश्लेषण​ Python" },
    { label: "B", text: "SQL; Excel; Python!!! ✓✓✓" },
  ]);
  assert.deepEqual(
    r.groups.all.map((t) => t.label),
    ["Microsoft Excel", "Python", "SQL"],
  );
});

test("very long posts are handled quickly", () => {
  const block = "Build Power BI dashboards with SQL and Excel for stakeholders. Present weekly sales reporting.\n";
  const posts = Array.from({ length: 6 }, (_, i) => ({ label: `P${i}`, text: block.repeat(400) }));
  const t0 = Date.now();
  const r = comparePosts(posts);
  assert.ok(Date.now() - t0 < 5000);
  assert.deepEqual(term(r, "SQL")!.counts, [400, 400, 400, 400, 400, 400]);
  assert.equal(term(r, "SQL")!.total, 2400);
});

test("sample: shared skills and resume gaps", () => {
  const r = comparePosts(SAMPLE_POSTS, SAMPLE_RESUME);
  assert.deepEqual(r.labels, ["Northwind Foods", "Bluefin Analytics", "Harbour Health"]);
  const all = r.groups.all.map((t) => t.label);
  for (const s of ["SQL", "Microsoft Excel", "Python"]) assert.ok(all.includes(s), all.join(", "));
  assert.equal(term(r, "Power BI")!.group, "most");
  assert.deepEqual(term(r, "Power BI")!.counts, [2, 0, 1]);
  assert.equal(term(r, "Power BI")!.inResume, false);
  assert.equal(term(r, "Tableau")!.inResume, true);
  assert.ok(r.onlyIn[1].some((t) => t.label === "Google Analytics"));
  // skills first within a group
  const firstPhrase = r.groups.all.findIndex((t) => t.kind === "phrase");
  assert.ok(r.groups.all.slice(0, firstPhrase).every((t) => t.kind === "skill"));
});

test("csv cells are quoted and formulas defused", () => {
  assert.equal(csvCell("plain"), "plain");
  assert.equal(csvCell("a,b"), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell("=SUM(A1)"), "'=SUM(A1)");
  assert.equal(csvCell("line\nbreak"), '"line\nbreak"');
  assert.equal(csvCell(3), "3");
});

test("exports list the shared keywords", () => {
  const r = comparePosts(
    [
      { label: "Acme, Inc", text: "SQL and Excel" },
      { label: "B", text: "SQL and Python" },
    ],
    "SQL",
  );
  assert.equal(sharedToList(r), "SQL");
  assert.equal(sharedToCsv(r), 'Keyword,Type,Posts,"Acme, Inc",B,In resume\nSQL,Skill,2 of 2,1,1,Yes\n');
  const txt = sharedToText(r);
  assert.ok(txt.startsWith("Keywords across 2 job posts: Acme, Inc, B"));
  assert.ok(txt.includes("- SQL (2 of 2 posts) - in your resume"));
  assert.ok(!txt.includes("Python"));
});
