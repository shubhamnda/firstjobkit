// Run: node --test --experimental-strip-types src/lib/tools/tell-me-about-yourself/pitch.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const m = (await import("./pitch")) as typeof import("./pitch");
const { buildAnswer, estimate, targetWords, lengthStatus, findWeakPhrases, structureCheck, usesField, formatSeconds, formatClock, answerToText, splitSentences, EMPTY, EXAMPLE, WPM } = m;

type Input = import("./pitch").PitchInput;
const make = (patch: Partial<Input>): Input => ({ ...EMPTY, ...patch, highlights: patch.highlights ?? EMPTY.highlights });

test("assumed pace is 140 words per minute and targets convert by hand", () => {
  assert.equal(WPM, 140);
  assert.equal(targetWords(30), 70);
  assert.equal(targetWords(60), 140);
  assert.equal(targetWords(90), 210);
  assert.equal(targetWords(60, 120), 120);
});

test("estimate counts words and rounds seconds", () => {
  assert.deepEqual(estimate(""), { words: 0, seconds: 0 });
  assert.deepEqual(estimate("   \n "), { words: 0, seconds: 0 });
  // 140 words at 140 wpm = 60 s; 70 words = 30 s; 7 words = 3 s
  assert.deepEqual(estimate(Array(140).fill("word").join(" ")), { words: 140, seconds: 60 });
  assert.deepEqual(estimate(Array(70).fill("word").join(" ")), { words: 70, seconds: 30 });
  assert.deepEqual(estimate("one two three four five six seven"), { words: 7, seconds: 3 });
  // hyphenated and apostrophe words count once: I'm, final-year
  assert.equal(estimate("I'm a final-year student.").words, 4);
  // 100 words at 120 wpm = 50 s
  assert.equal(estimate(Array(100).fill("w").join(" "), 120).seconds, 50);
});

test("length status: long above 115% of target, short under 60%", () => {
  assert.equal(lengthStatus({ words: 0, seconds: 0 }, 60).level, "empty");
  assert.equal(lengthStatus({ words: 140, seconds: 60 }, 60).level, "ok");
  assert.equal(lengthStatus({ words: 161, seconds: 69 }, 60).level, "ok"); // exactly 115%
  const long = lengthStatus({ words: 163, seconds: 70 }, 60);
  assert.equal(long.level, "long");
  assert.match(long.message, /Cut about 23 words/); // 163 - 140
  assert.equal(lengthStatus({ words: 80, seconds: 34 }, 60).level, "short"); // 34 < 36
  assert.equal(lengthStatus({ words: 84, seconds: 36 }, 60).level, "ok"); // 36 = 60%
  assert.equal(lengthStatus({ words: 71, seconds: 30 }, 30).level, "ok");
  assert.match(lengthStatus({ words: 71, seconds: 1 }, 30).message, /1 second\b/);
});

test("formatting helpers", () => {
  assert.equal(formatSeconds(45), "45 seconds");
  assert.equal(formatSeconds(60), "1 min");
  assert.equal(formatSeconds(75), "1 min 15 s");
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(65_000), "1:05");
  assert.equal(formatClock(-5), "0:00");
  assert.equal(formatClock(600_999), "10:00");
});

test("example answer: first person, three paragraphs, near the 60-second target", () => {
  const a = buildAnswer(EXAMPLE);
  const paras = a.split("\n\n");
  assert.equal(paras.length, 3);
  assert.ok(paras[0].startsWith("I'm a final-year computer science student"));
  assert.ok(paras[1].startsWith("Recently, I built a canteen pre-order app"));
  assert.ok(a.includes("About 300 students now use it each week"));
  assert.ok(a.includes("daily delivery report, cutting the time it takes"));
  assert.ok(a.includes("the Junior Software Developer role at Kestrel Labs because I want"));
  assert.ok(a.includes("Kestrel Labs stands out to me because you build tools"));
  assert.ok(!a.includes(".."), a);
  assert.ok(!/\s,/.test(a));
  assert.equal(lengthStatus(estimate(a), 60).level, "ok");
  assert.deepEqual(findWeakPhrases(a), []);
});

test("length choice decides which parts are used", () => {
  const short = buildAnswer({ ...EXAMPLE, target: 30 });
  const mid = buildAnswer({ ...EXAMPLE, target: 60 });
  const long = buildAnswer({ ...EXAMPLE, target: 90 });
  assert.ok(!short.includes("Most of my time"));
  assert.ok(!short.includes("internship"));
  assert.ok(!short.includes("stands out"));
  assert.ok(mid.includes("Most of my time") && mid.includes("internship") && !mid.includes("first few months"));
  assert.ok(long.includes("In the first few months, I'd like to learn your codebase"));
  assert.ok(estimate(short).words < estimate(mid).words && estimate(mid).words < estimate(long).words);
  assert.equal(usesField({ target: 30, profile: "student" }, "h2"), false);
  assert.equal(usesField({ target: 60, profile: "student" }, "bridge"), false);
  assert.equal(usesField({ target: 30, profile: "switcher" }, "bridge"), true);
  assert.equal(usesField({ target: 60, profile: "experienced" }, "previous"), true);
  assert.equal(usesField({ target: 30, profile: "experienced" }, "previous"), false);
  assert.equal(usesField({ target: 60, profile: "student" }, "next"), false);
});

test("profiles change the wording", () => {
  const sw = buildAnswer(
    make({
      profile: "switcher",
      who: "a customer support lead moving into UX design",
      bridge: "to find the real problem behind a complaint",
      focus: "learning Figma",
      role: "UX Designer",
      whyRole: "because I want to fix problems before they reach support",
    }),
  );
  assert.ok(sw.startsWith("I'm a customer support lead moving into UX design. That work taught me to find the real problem behind a complaint. To prepare for this move, I've been learning Figma."));
  assert.ok(sw.includes("I'm applying for the UX Designer role because I want to fix problems"), sw);
  assert.ok(!sw.includes("because because"));

  const ex = buildAnswer(
    make({
      profile: "experienced",
      who: "a backend engineer with four years in payments",
      focus: "payment APIs in Go",
      previous: "spent two years at a logistics start-up",
      highlights: [{ action: "led the move to a new card processor", result: "which cut failed payments by 30%" }, { action: "", result: "" }],
      company: "Brightline",
    }),
  );
  assert.ok(ex.includes("Most of my work is payment APIs in Go."));
  assert.ok(ex.includes("Before that, I spent two years at a logistics start-up."));
  assert.ok(ex.includes("Recently, I led the move to a new card processor, which cut failed payments by 30%."));
  assert.ok(ex.includes("which is why I'm applying for this role at Brightline."));
});

test("fragments, full sentences and stray punctuation are handled", () => {
  const a = buildAnswer(
    make({
      who: "  I study commerce at Delhi University.  ",
      highlights: [
        { action: "I led our college fest's sponsorship team.", result: "we raised ₹2.5 lakh" },
        { action: "Organised a coding workshop", result: "" },
      ],
      role: "Business Analyst role",
      whyRole: "i like turning numbers into decisions",
    }),
  );
  assert.ok(a.startsWith("I study commerce at Delhi University."), a);
  assert.ok(a.includes("Recently, I led our college fest's sponsorship team. We raised ₹2.5 lakh."), a);
  assert.ok(a.includes("I also organised a coding workshop."), a);
  assert.ok(a.includes("the Business Analyst role because I like turning numbers"), a);
  assert.ok(!a.includes("role role"));
});

test("empty input gives a sensible minimum, not broken sentences", () => {
  assert.equal(buildAnswer(EMPTY), "I'm now looking for my first full-time role.");
  assert.equal(buildAnswer({ ...EMPTY, profile: "switcher" }), "");
  assert.equal(buildAnswer({ ...EMPTY, profile: "experienced" }), "");
  const onlyResult = buildAnswer(make({ highlights: [{ action: "", result: "top 5% in the state exam" }, { action: "", result: "" }] }));
  assert.ok(onlyResult.includes("Top 5% in the state exam."));
  // second highlight alone leads with "Recently"
  const second = buildAnswer(make({ highlights: [{ action: "", result: "" }, { action: "won a hackathon", result: "" }] }));
  assert.ok(second.includes("Recently, I won a hackathon."), second);
});

test("very long input is kept and reported as long", () => {
  const big = Array(400).fill("built").join(" ");
  const a = buildAnswer(make({ who: big }));
  const e = estimate(a);
  assert.ok(e.words > 400);
  assert.equal(lengthStatus(e, 90).level, "long");
});

test("weak phrases are flagged with a better alternative", () => {
  const text =
    "I am a hardworking and passionate person. I'm a team player and a quick learner. My father is a teacher. Honestly, I want a challenging role where I can learn and grow.";
  const found = findWeakPhrases(text);
  const ids = found.map((f) => f.id);
  for (const id of ["hardworking", "passionate", "team-player", "quick-learner", "family", "honestly", "grow"]) assert.ok(ids.includes(id), `${id} missing: ${ids}`);
  for (const f of found) {
    assert.ok(f.better.length > 10 && f.why.length > 10);
    assert.ok(f.sentence.toLowerCase().includes(f.phrase.toLowerCase()));
  }
  assert.equal(found.find((f) => f.id === "hardworking")?.phrase, "hardworking");
});

test("evidence with a number clears the claim-type flags", () => {
  assert.deepEqual(findWeakPhrases("I'm a quick learner: I learned SQL in 4 weeks for my internship."), []);
  assert.equal(findWeakPhrases("I am a quick learner.").length, 1);
  // passion is still flagged even with a number
  assert.equal(findWeakPhrases("I have been passionate about code since 2019.")[0]?.id, "passionate");
});

test("weak phrase matching avoids false hits", () => {
  assert.deepEqual(findWeakPhrases("I studied dynamic programming and worked with my team on a parser."), []);
  assert.deepEqual(findWeakPhrases(""), []);
  assert.deepEqual(findWeakPhrases("🙂 ✓ — ### ..."), []);
});

test("sentence splitting keeps decimals together", () => {
  assert.deepEqual(splitSentences("I scored 8.6 CGPA. Then I joined."), ["I scored 8.6 CGPA.", "Then I joined."]);
});

test("structure check follows the fields", () => {
  const ok = structureCheck(EXAMPLE);
  assert.ok(ok.every((c) => c.ok), JSON.stringify(ok));
  const empty = structureCheck(EMPTY);
  assert.ok(empty.every((c) => !c.ok));
  const noNumber = structureCheck(make({ who: "x", highlights: [{ action: "led a club", result: "it grew a lot" }, { action: "", result: "" }], whyRole: "y" }));
  assert.equal(noNumber.find((c) => c.id === "number")?.ok, false);
  assert.equal(noNumber.find((c) => c.id === "result")?.ok, true);
  const words = structureCheck(make({ highlights: [{ action: "led a club", result: "membership doubled" }, { action: "", result: "" }] }));
  assert.equal(words.find((c) => c.id === "number")?.ok, true);
});

test("download text carries the answer and its length", () => {
  const t = answerToText("One two three.", 30);
  assert.ok(t.startsWith("Tell me about yourself\n\nOne two three."));
  assert.ok(t.includes("3 words, about 1 second at 140 words per minute. Target: 30 seconds."));
});
