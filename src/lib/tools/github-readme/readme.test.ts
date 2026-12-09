// Run: node --test --experimental-strip-types src/lib/tools/github-readme/readme.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { buildReadme, escapeMd, oneLine, parseWebUrl, parseLinkedIn, parseEmail, shieldsBadge, skillGroups, cleanUsername, mdLink, EMPTY_FORM, SAMPLE_FORM } = (await import(
  "./readme"
)) as typeof import("./readme");
const { parseMarkdown, parseInline, inlineText, safeHref } = (await import("./markdown")) as typeof import("./markdown");

type Form = typeof EMPTY_FORM;
const form = (over: Partial<Form>): Form => ({ ...EMPTY_FORM, ...over });

// ---------------------------------------------------------------- escaping

test("oneLine collapses breaks, tabs and control characters", () => {
  assert.equal(oneLine("  a\n\nb\t c\u0000d  "), "a b c d");
  assert.equal(oneLine(""), "");
});

test("escapeMd keeps text as typed and leaves ordinary symbols readable", () => {
  assert.equal(escapeMd("C++ and Node.js"), "C++ and Node.js");
  assert.equal(escapeMd("snake_case"), "snake_case");
  assert.equal(escapeMd("_italic_"), "\\_italic\\_");
  assert.equal(escapeMd("**bold**"), "\\*\\*bold\\*\\*");
  assert.equal(escapeMd("[link](http://x.com)"), "\\[link\\](http://x.com)");
  assert.equal(escapeMd("<script>alert(1)</script>"), "\\<script\\>alert(1)\\</script\\>");
  assert.equal(escapeMd("`code`"), "\\`code\\`");
  assert.equal(escapeMd("back\\slash"), "back\\\\slash");
  assert.equal(escapeMd("~~gone~~"), "\\~\\~gone\\~\\~");
  assert.equal(escapeMd("# not a heading"), "\\# not a heading");
  assert.equal(escapeMd("- not a list"), "\\- not a list");
  assert.equal(escapeMd("+ not a list"), "\\+ not a list");
  assert.equal(escapeMd("2. not a list"), "2\\. not a list");
  assert.equal(escapeMd("3) not a list"), "3\\) not a list");
  assert.equal(escapeMd("R&D &copy;"), "R&D &amp;copy;");
  assert.equal(escapeMd("C#"), "C#");
  assert.equal(escapeMd("line one\nline two"), "line one line two");
});

test("escaped text reads back exactly as typed through the preview parser", () => {
  const nasty = [
    "**bold** _em_ `code` [x](javascript:alert(1)) <img src=x onerror=alert(1)> ~~s~~ \\ &copy; &amp; # 1. - +",
    "snake_case __init__ C++ C# F# .NET R&D 100% $5 {braces} |pipes| !bang",
    "Ünïcödé 日本語 हिन्दी 😀",
  ];
  for (const s of nasty) assert.equal(inlineText(parseInline(escapeMd(s))), oneLine(s));
});

// ---------------------------------------------------------------- links

test("parseWebUrl adds https, keeps http(s) only, and makes a short label", () => {
  assert.deepEqual(parseWebUrl("github.com/me/app"), { href: "https://github.com/me/app", label: "github.com/me/app" });
  assert.deepEqual(parseWebUrl("https://www.me.dev/"), { href: "https://www.me.dev/", label: "me.dev" });
  assert.equal(parseWebUrl("http://me.dev/a?b=1").label, "me.dev/a?b=1");
  assert.equal(parseWebUrl("").href, null);
  assert.equal(parseWebUrl("").error, undefined);
  for (const bad of ["javascript:alert(1)", "data:text/html,hi", "ftp://me.dev/x", "vbscript:x", "file:///etc/passwd"]) {
    const r = parseWebUrl(bad);
    assert.equal(r.href, null, bad);
    assert.ok(r.error, bad);
  }
  assert.ok(parseWebUrl("not a link").error);
  assert.ok(parseWebUrl("localhost:3000").error);
  assert.ok(parseWebUrl("https://user:pw@me.dev").error);
});

test("parseWebUrl encodes characters that would break a Markdown link", () => {
  const r = parseWebUrl("https://en.wikipedia.org/wiki/Foo_(bar)");
  assert.equal(r.href, "https://en.wikipedia.org/wiki/Foo_%28bar%29");
  assert.equal(parseWebUrl("me.dev/a b").href, "https://me.dev/a%20b");
  assert.ok(!parseWebUrl('me.dev/"x"').href!.includes('"'));
});

test("parseLinkedIn accepts a handle, in/handle or a full address", () => {
  for (const v of ["aisha-r", "@aisha-r", "in/aisha-r", "linkedin.com/in/aisha-r", "https://www.linkedin.com/in/aisha-r/", "https://in.linkedin.com/in/aisha-r"]) {
    const r = parseLinkedIn(v);
    assert.ok(r.href?.includes("linkedin.com/in/aisha-r"), `${v} -> ${r.href} ${r.error}`);
  }
  assert.equal(parseLinkedIn("aisha-r").href, "https://www.linkedin.com/in/aisha-r");
  assert.equal(parseLinkedIn("aisha-r").label, "linkedin.com/in/aisha-r");
  assert.ok(parseLinkedIn("github.com/aisha").error);
  assert.ok(parseLinkedIn("javascript:alert(1)").error);
});

test("parseEmail checks the shape and links with mailto", () => {
  assert.deepEqual(parseEmail("aisha@example.com"), { href: "mailto:aisha@example.com", label: "aisha@example.com" });
  assert.equal(parseEmail("mailto:a.b+c@mail.example.co.in").label, "a.b+c@mail.example.co.in");
  for (const bad of ["aisha", "aisha@", "@x.com", "a b@x.com", "a@x", "a@-x.com"]) assert.ok(parseEmail(bad).error, bad);
  assert.equal(parseEmail("").href, null);
});

test("mdLink escapes the text and drops the link when there is none", () => {
  assert.equal(mdLink("a_b_ [x]", "https://x.com"), "[a_b\\_ \\[x\\]](https://x.com)");
  assert.equal(mdLink("*x*", null), "\\*x\\*");
});

test("shields badges escape dashes, underscores and spaces", () => {
  assert.equal(shieldsBadge("Python"), "![Python](https://img.shields.io/badge/Python-24292f?style=flat)");
  assert.equal(shieldsBadge("C++"), "![C++](https://img.shields.io/badge/C%2B%2B-24292f?style=flat)");
  assert.equal(shieldsBadge("Spring Boot"), "![Spring Boot](https://img.shields.io/badge/Spring_Boot-24292f?style=flat)");
  assert.equal(shieldsBadge("scikit-learn"), "![scikit-learn](https://img.shields.io/badge/scikit--learn-24292f?style=flat)");
  assert.equal(shieldsBadge("snake_case"), "![snake_case](https://img.shields.io/badge/snake__case-24292f?style=flat)");
  assert.equal(shieldsBadge("C#"), "![C#](https://img.shields.io/badge/C%23-24292f?style=flat)");
  assert.equal(shieldsBadge("a]b"), "![a\\]b](https://img.shields.io/badge/a%5Db-24292f?style=flat)");
});

test("cleanUsername accepts GitHub user names and profile links", () => {
  assert.equal(cleanUsername("aisha-r"), "aisha-r");
  assert.equal(cleanUsername("@aisha-r"), "aisha-r");
  assert.equal(cleanUsername("https://github.com/aisha-r/"), "aisha-r");
  assert.equal(cleanUsername("github.com/aisha-r/repo"), "aisha-r");
  for (const bad of ["", "-aisha", "aisha-", "ai--sha", "ai sha", "a".repeat(40), "aisha_r"]) assert.equal(cleanUsername(bad), null, bad);
  assert.equal(cleanUsername("a".repeat(39)), "a".repeat(39));
});

// ---------------------------------------------------------------- skills and the README

test("skills are grouped in chip order, free text last, no duplicates", () => {
  const g = skillGroups({ skills: ["React", "Python", "Git", "SQL"], otherSkills: "python, Figma; REST APIs\nfigma,  ,  WCAG " });
  assert.deepEqual(g, [
    { name: "Languages", skills: ["Python", "SQL"] },
    { name: "Web and mobile", skills: ["React"] },
    { name: "Tools and cloud", skills: ["Git"] },
    { name: "Also", skills: ["Figma", "REST APIs", "WCAG"] },
  ]);
  assert.deepEqual(skillGroups({ skills: [], otherSkills: "Excel" }), [{ name: "Skills", skills: ["Excel"] }]);
  assert.deepEqual(skillGroups({ skills: [], otherSkills: "" }), []);
});

test("empty form gives a placeholder heading and nothing else", () => {
  const r = buildReadme(EMPTY_FORM);
  assert.equal(r.markdown, "# Your name\n");
  assert.equal(r.empty, true);
  assert.deepEqual(r.issues, []);
});

test("the sample builds the expected README", () => {
  const r = buildReadme(SAMPLE_FORM);
  assert.equal(r.empty, false);
  assert.deepEqual(r.issues, []);
  assert.equal(
    r.markdown,
    `# Aisha Rahman

Final-year computer science student who builds accessible web apps.

- **Working on:** a timetable app for my university's student union
- **Learning:** TypeScript testing and PostgreSQL performance

## Skills

- **Languages:** Python, JavaScript, TypeScript, SQL
- **Web and mobile:** React, Node.js
- **Tools and cloud:** Git, PostgreSQL, Figma
- **Also:** Accessibility (WCAG), REST APIs

## Projects

- **[Campus Timetable](https://github.com/aisha-rahman-dev/campus-timetable)**: A React app that turns course codes into a weekly timetable, used by 300 students.
- **[Budget Buddy](https://github.com/aisha-rahman-dev/budget-buddy)**: Track shared flat expenses; Node.js API with PostgreSQL.
- **Alt Text Checker**: A small Python script that flags images without alt text on a web page.

## Contact

- LinkedIn: [linkedin.com/in/aisha-rahman-dev](https://linkedin.com/in/aisha-rahman-dev)
- Portfolio: [aisharahman.dev](https://aisharahman.dev/)
- Email: [aisha@example.com](mailto:aisha@example.com)
`,
  );
  assert.ok(!r.markdown.includes("shields.io"));
});

test("badges are off by default and written as shields.io Markdown when on", () => {
  assert.equal(EMPTY_FORM.badges, false);
  const r = buildReadme(form({ name: "A", skills: ["Python", "C++"], badges: true }));
  assert.ok(r.markdown.includes("**Languages:** ![Python](https://img.shields.io/badge/Python-24292f?style=flat) ![C++](https://img.shields.io/badge/C%2B%2B-24292f?style=flat)"));
});

test("projects: empty rows skipped, bad links reported and not linked, link-only rows named", () => {
  const r = buildReadme(
    form({
      name: "A",
      projects: [
        { name: "", url: "", line: "" },
        { name: "Bad", url: "javascript:alert(1)", line: "ok." },
        { name: "", url: "github.com/a/tool", line: "" },
        { name: "No link", url: "", line: "Just text" },
      ],
    }),
  );
  assert.ok(r.markdown.includes("- **Bad**: ok.\n"));
  assert.ok(r.markdown.includes("- **[github.com/a/tool](https://github.com/a/tool)**\n"));
  assert.ok(r.markdown.includes("- **No link**: Just text."));
  assert.ok(!r.markdown.includes("javascript"));
  assert.deepEqual(r.issues.map((i) => i.field), ["project-1-url"]);
});

test("contact issues are reported per field", () => {
  const r = buildReadme(form({ name: "A", linkedin: "github.com/x", portfolio: "nope", email: "x@" }));
  assert.deepEqual(r.issues.map((i) => i.field), ["linkedin", "portfolio", "email"]);
  assert.ok(!r.markdown.includes("## Contact"));
});

test("hostile input stays text in the Markdown and in the preview", () => {
  const evil = '<img src=x onerror="alert(1)"> [click](javascript:alert(1)) **x**';
  const r = buildReadme(form({ name: evil, intro: evil, workingOn: evil, otherSkills: evil, projects: [{ name: evil, url: "", line: evil }] }));
  const blocks = parseMarkdown(r.markdown);
  const walk = (nodes: ReturnType<typeof parseInline>): void => {
    for (const n of nodes) {
      assert.notEqual(n.t, "image");
      if (n.t === "strong") assert.notEqual(inlineText(n.c), "x"); // the typed **x** stays text
      if (n.t === "link") assert.ok(/^(https?:|mailto:)/.test(n.href));
      if ("c" in n) walk(n.c);
    }
  };
  for (const b of blocks) {
    if (b.t === "heading" || b.t === "paragraph") walk(b.c);
    if (b.t === "list") b.items.forEach(walk);
  }
  assert.equal(blocks[0].t === "heading" && inlineText(blocks[0].c), oneLine(evil));
  assert.equal(blocks[1].t === "paragraph" && inlineText(blocks[1].c), oneLine(evil));
});

test("a name ending in # keeps it in the heading", () => {
  const r = buildReadme(form({ name: "Dev #" }));
  assert.equal(r.markdown, "# Dev \\#\n");
  const h = parseMarkdown(r.markdown)[0];
  assert.equal(h.t === "heading" && inlineText(h.c), "Dev #");
});

test("very long input still builds", () => {
  const long = "word ".repeat(5000);
  const r = buildReadme(form({ name: long, intro: long, otherSkills: Array.from({ length: 300 }, (_, i) => `skill${i}`).join(",") }));
  assert.ok(r.markdown.length > 50000);
  assert.ok(r.markdown.includes("skill299"));
});

// ---------------------------------------------------------------- the preview parser

test("parseMarkdown reads headings, lists, rules, code and paragraphs", () => {
  const b = parseMarkdown("# One\n\n## Two ##\n\nPara line\ncontinues\n\n- a\n- **b**\n  more\n\n1. x\n2) y\n\n---\n\n```\n<b>raw</b>\n```\n");
  assert.deepEqual(
    b.map((x) => x.t),
    ["heading", "heading", "paragraph", "list", "list", "rule", "code"],
  );
  assert.equal(b[1].t === "heading" && inlineText(b[1].c), "Two");
  assert.equal(b[2].t === "paragraph" && inlineText(b[2].c), "Para line continues");
  assert.equal(b[3].t === "list" && inlineText(b[3].items[1]), "b more");
  assert.equal(b[4].t === "list" && b[4].ordered, true);
  assert.equal(b[6].t === "code" && b[6].v, "<b>raw</b>");
  assert.deepEqual(parseMarkdown(""), []);
});

test("parseInline: emphasis, code, links, images, escapes, entities", () => {
  assert.deepEqual(parseInline("**b** *i* _j_ `c`"), [
    { t: "strong", c: [{ t: "text", v: "b" }] },
    { t: "text", v: " " },
    { t: "em", c: [{ t: "text", v: "i" }] },
    { t: "text", v: " " },
    { t: "em", c: [{ t: "text", v: "j" }] },
    { t: "text", v: " " },
    { t: "code", v: "c" },
  ]);
  assert.deepEqual(parseInline("snake_case_name"), [{ t: "text", v: "snake_case_name" }]);
  assert.deepEqual(parseInline("2 * 3 * 4"), [{ t: "text", v: "2 * 3 * 4" }]);
  assert.deepEqual(parseInline("[a](https://x.com/(b))"), [{ t: "link", href: "https://x.com/(b)", c: [{ t: "text", v: "a" }] }]);
  assert.deepEqual(parseInline('[a](https://x.com "title")'), [{ t: "link", href: "https://x.com/", c: [{ t: "text", v: "a" }] }]);
  assert.deepEqual(parseInline("![alt](https://img.shields.io/badge/x-1)"), [{ t: "image", alt: "alt", src: "https://img.shields.io/badge/x-1" }]);
  assert.deepEqual(parseInline("[bad](javascript:alert(1))"), [{ t: "text", v: "bad" }]);
  assert.deepEqual(parseInline("\\*not em\\* &amp; &lt;b&gt; &#65; &bogus;"), [{ t: "text", v: "*not em* & <b> A &bogus;" }]);
  assert.deepEqual(parseInline("[unclosed (x"), [{ t: "text", v: "[unclosed (x" }]);
  assert.deepEqual(parseInline("`unclosed"), [{ t: "text", v: "`unclosed" }]);
});

test("parseInline survives deep nesting and long hostile input", () => {
  const deep = "[".repeat(2000) + "x" + "](https://x.com)".repeat(2000);
  assert.ok(Array.isArray(parseInline(deep)));
  const stars = "*".repeat(5000) + "a";
  const t0 = Date.now();
  assert.equal(inlineText(parseInline(stars)), stars);
  assert.ok(Date.now() - t0 < 3000);
});

test("safeHref keeps http(s) and mailto only", () => {
  assert.equal(safeHref("https://x.com"), "https://x.com/");
  assert.equal(safeHref("mailto:a@b.com"), "mailto:a@b.com");
  for (const bad of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", " data:text/html,x", "vbscript:x", "/relative", "#top", "mailto:"]) assert.equal(safeHref(bad), null, bad);
});
