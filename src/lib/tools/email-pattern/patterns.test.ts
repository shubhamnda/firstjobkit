// Run: node --test --experimental-strip-types src/lib/tools/email-pattern/patterns.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { parseDomain, registrableDomain, foldAccents, parseName, guessEmails, detectFormat, preferFormats, coldEmail, FORMATS } = (await import(
  "./patterns"
)) as typeof import("./patterns");

const locals = (first: string, last: string, middle = "") => guessEmails(parseName(first, last, middle), "acme.com").guesses.map((g) => g.local);
const variants = (first: string, last: string) => guessEmails(parseName(first, last), "acme.com").variants.map((g) => g.local);

// ---------------------------------------------------------------- domains

test("domain: plain, URL, email, protocol, www, path, port", () => {
  const cases: [string, string][] = [
    ["acme.com", "acme.com"],
    ["  ACME.com  ", "acme.com"],
    ["https://www.acme.com/careers?team=data#open", "acme.com"],
    ["http://acme.com", "acme.com"],
    ["www.acme.co.in", "acme.co.in"],
    ["www2.acme.com:8080/", "acme.com"],
    ["acme.com.", "acme.com"],
    ["jo.smith@acme.io", "acme.io"],
    ["mailto:hr@acme.co.uk", "acme.co.uk"],
    ["https://user:pass@acme.com/x", "acme.com"],
    ["acme.com\\about", "acme.com"],
    ["sub.team.acme.com", "sub.team.acme.com"],
    ["my-company.dev", "my-company.dev"],
  ];
  for (const [input, want] of cases) {
    const r = parseDomain(input);
    assert.equal(r.ok, true, `${input}: ${r.error}`);
    assert.equal(r.domain, want, input);
  }
});

test("domain: careers and jobs subdomains fall back to the main domain", () => {
  const r = parseDomain("https://careers.acme.com/jobs/123");
  assert.equal(r.domain, "acme.com");
  assert.ok(r.note?.includes("careers."));
  assert.equal(parseDomain("jobs.acme.co.uk").domain, "acme.co.uk");
  // a real company whose name is "jobs" under co.uk is not stripped
  assert.equal(parseDomain("jobs.co.uk").domain, "jobs.co.uk");
  // a subdomain that is not a careers site is kept
  assert.equal(parseDomain("mail.acme.com").domain, "mail.acme.com");
  assert.equal(parseDomain("acme.com").note, undefined);
});

test("domain: rejects what is not a domain", () => {
  for (const bad of ["", "   ", "acme", "acme .com", "-acme.com", "acme-.com", "acme..com", "acme.c", "acme.123", "192.168.1.10", "localhost", "co.uk", "https://", "a_b.com"]) {
    const r = parseDomain(bad);
    assert.equal(r.ok, false, `accepted: "${bad}" -> ${r.domain}`);
    assert.ok(r.error && r.error.length > 10);
  }
  assert.ok(parseDomain("co.uk").error!.includes("only the ending"));
  assert.ok(parseDomain("acme").error!.includes(".com"));
  const long = `${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(63)}.com`;
  assert.equal(parseDomain(long).ok, false);
  assert.equal(parseDomain(`${"a".repeat(64)}.com`).ok, false);
  assert.equal(parseDomain(`${"a".repeat(63)}.com`).ok, true);
});

test("domain: non-Latin domains become their ASCII form", () => {
  assert.equal(parseDomain("münchen.de").domain, "xn--mnchen-3ya.de");
  assert.equal(parseDomain("https://www.bücher.de/").domain, "xn--bcher-kva.de");
});

test("domain: warns about personal email providers and job sites", () => {
  assert.ok(parseDomain("gmail.com").warning?.includes("personal"));
  assert.ok(parseDomain("someone@yahoo.co.in").warning?.includes("personal"));
  assert.ok(parseDomain("https://www.linkedin.com/company/acme").warning?.includes("job site"));
  assert.ok(parseDomain("boards.greenhouse.io/acme").warning?.includes("job site"));
  assert.ok(parseDomain("https://www.google.com/search?q=acme+careers").warning?.includes("search link"));
  assert.equal(parseDomain("google.com").warning, undefined); // Google is also an employer
  assert.equal(parseDomain("acme.com").warning, undefined);
});

test("registrableDomain handles two-label endings", () => {
  assert.equal(registrableDomain("a.b.acme.com"), "acme.com");
  assert.equal(registrableDomain("careers.acme.co.uk"), "acme.co.uk");
  assert.equal(registrableDomain("acme.com.au"), "acme.com.au");
  assert.equal(registrableDomain("acme.com"), "acme.com");
});

// ---------------------------------------------------------------- names

test("foldAccents strips diacritics and maps special letters", () => {
  assert.equal(foldAccents("José Müller"), "jose muller");
  assert.equal(foldAccents("Søren Æbelø"), "soren aebelo");
  assert.equal(foldAccents("Łukasz Straße"), "lukasz strasse");
  assert.equal(foldAccents("Ðorđe Þór"), "dorde thor");
  assert.equal(foldAccents("Zoë Nuñez Çelik"), "zoe nunez celik");
});

test("the common formats, in order, for a plain name", () => {
  assert.deepEqual(locals("John", "Smith").slice(0, 4), ["john.smith", "jsmith", "john", "johnsmith"]);
  const all = locals("John", "Smith");
  for (const want of ["j.smith", "johns", "john.s", "john_smith", "smith.john", "smithj", "smith", "john-smith", "smithjohn", "smith.j", "s.john", "smith_john"]) {
    assert.ok(all.includes(want), want);
  }
  assert.equal(new Set(all).size, all.length); // no duplicates
  assert.ok(all.indexOf("john.smith") < all.indexOf("john_smith"));
  assert.ok(all.indexOf("j.smith") < all.indexOf("smithj"));
  const g = guessEmails(parseName("John", "Smith"), "acme.com").guesses;
  assert.equal(g[0].email, "john.smith@acme.com");
  assert.equal(g[0].tier, "common");
  assert.equal(g[g.length - 1].tier, "less");
});

test("accents, apostrophes and case", () => {
  assert.equal(locals("José", "Müller")[0], "jose.muller");
  assert.equal(locals("SEAN", "O'Brien")[0], "sean.obrien");
  assert.equal(locals("Aoife", "O’Connor")[0], "aoife.oconnor");
  assert.equal(locals("Clive", "D'Souza")[1], "cdsouza");
  assert.equal(locals("Zoë", "Ñúñez")[0], "zoe.nunez");
});

test("hyphenated names are joined, with other spellings to try", () => {
  assert.equal(locals("Mary-Jane", "Watson")[0], "maryjane.watson");
  assert.equal(locals("Anna", "Smith-Jones")[0], "anna.smithjones");
  const v = variants("Anna", "Smith-Jones");
  assert.ok(v.includes("anna.smith-jones"), v.join(" "));
  assert.ok(v.includes("anna.smith"));
  assert.ok(v.includes("anna.jones"));
  assert.ok(!v.includes("anna.smithjones")); // already in the main list
  const v2 = variants("Mary-Jane", "Watson");
  assert.ok(v2.includes("mary-jane.watson"));
  assert.ok(v2.includes("mary.watson"));
  assert.ok(!v2.includes("jane.watson")); // the second part of a first name is rarely used alone
});

test("multi-word family names and particles", () => {
  assert.equal(locals("Ana", "van der Berg")[0], "ana.vanderberg");
  const v = variants("Ana", "van der Berg");
  assert.ok(v.includes("ana.berg"));
  assert.ok(!v.some((x) => x === "ana.van" || x === "avan"));
  const v2 = variants("Ana", "García López");
  assert.ok(v2.includes("ana.garcia") && v2.includes("ana.lopez"));
  assert.equal(locals("Venkata Ramana", "Reddy")[0], "venkataramana.reddy");
  assert.ok(variants("Venkata Ramana", "Reddy").includes("venkata.reddy"));
});

test("Indian names with initials", () => {
  // last name is only an initial: no formats made of initials alone
  const k = locals("Ramesh", "K");
  assert.deepEqual(k.slice(0, 3), ["ramesh.k", "ramesh", "rameshk"]);
  for (const bad of ["rk", "r.k", "k", "kr", "k.r"]) assert.ok(!k.includes(bad), bad);
  assert.ok(guessEmails(parseName("Ramesh", "K"), "acme.com").notes.some((n) => n.includes("initial")));
  // first name of initials only
  const rk = locals("R.K.", "Narayan");
  assert.deepEqual(rk.slice(0, 3), ["rk.narayan", "rnarayan", "rknarayan"]);
  assert.ok(!rk.includes("rk"));
  assert.ok(rk.includes("narayan"));
  // R K with spaces is the same
  assert.deepEqual(locals("R K", "Narayan").slice(0, 3), ["rk.narayan", "rnarayan", "rknarayan"]);
  // an initial written before a full first name, no last name
  const p = parseName("S. Priya", "");
  assert.equal(p.first?.main, "priya");
  assert.deepEqual(p.extraInitials, ["s"]);
  assert.deepEqual(locals("S. Priya", ""), ["priya", "priya.s", "priyas", "spriya"]);
  // and after it
  assert.deepEqual(locals("Priya S", ""), ["priya", "priya.s", "priyas", "spriya"]);
});

test("middle names and middle initials", () => {
  const full = locals("John", "Smith", "Robert");
  assert.ok(full.includes("john.r.smith"));
  assert.ok(full.includes("jrsmith"));
  assert.ok(full.includes("john.robert.smith"));
  const ini = locals("John", "Smith", "R.");
  assert.ok(ini.includes("john.r.smith"));
  assert.equal(ini.filter((x) => x.startsWith("john.r.")).length, 1); // no first.middle.last for an initial
  assert.ok(!locals("John", "Smith").some((x) => x.includes(".r.")));
});

test("missing parts and non-Latin names", () => {
  assert.deepEqual(locals("", ""), []);
  assert.deepEqual(locals("", "Smith"), ["smith"]);
  assert.deepEqual(locals("Madonna", ""), ["madonna"]);
  const hindi = parseName("राहुल", "Sharma");
  assert.equal(hindi.first, null);
  assert.equal(hindi.errors[0].field, "first");
  assert.ok(hindi.errors[0].message.includes("Latin"));
  const mixed = parseName("Rahul राहुल", "Sharma");
  assert.equal(mixed.first?.main, "rahul");
  assert.ok(mixed.errors[0].message.includes("left out"));
  assert.deepEqual(parseName("José", "Müller").errors, []);
});

test("odd characters and very long names", () => {
  assert.equal(locals("  Jo   ", "  Bloggs!! ")[0], "jo.bloggs");
  assert.equal(locals("Jo😀", "Bloggs")[0], "jo.bloggs");
  const long = "a".repeat(40);
  const g = locals(long, long);
  assert.ok(g.every((x) => x.length <= 64));
  assert.ok(!g.includes(`${long}.${long}`)); // 81 characters: too long for an address
  assert.ok(g.includes(`a${long}`)); // flast fits
});

test("every format id is unique", () => {
  const ids = FORMATS.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
});

// ---------------------------------------------------------------- learning from a known address

test("detectFormat finds the format of a known address", () => {
  assert.deepEqual(detectFormat("jsmith@acme.com", "John", "Smith"), { formats: ["flast"], domain: "acme.com" });
  assert.deepEqual(detectFormat("John.Smith@Acme.com", "John", "Smith").formats, ["first.last"]);
  assert.deepEqual(detectFormat("smith.j@acme.com", "John", "Smith").formats, ["last.f"]);
  // ambiguous when the last name is an initial
  assert.deepEqual(detectFormat("rameshk@acme.com", "Ramesh", "K").formats, ["firstlast", "firstl"]);
  // a hyphenated spelling still tells us the format
  assert.deepEqual(detectFormat("anna.smith-jones@acme.com", "Anna", "Smith-Jones").formats, ["first.last"]);
  assert.deepEqual(detectFormat("info@acme.com", "John", "Smith").formats, []);
  assert.deepEqual(detectFormat("not an email", "John", "Smith"), { formats: [], domain: null });
});

test("preferFormats moves the known format to the top", () => {
  const g = guessEmails(parseName("Priya", "Sharma"), "acme.com").guesses;
  const p = preferFormats(g, ["last.first"]);
  assert.equal(p[0].local, "sharma.priya");
  assert.equal(p.length, g.length);
  assert.equal(preferFormats(g, []), g);
});

// ---------------------------------------------------------------- cold email

test("cold email fills in values and leaves clear placeholders", () => {
  const e = coldEmail({ theirFirst: "Priya", yourName: "Aisha Rahman", yourLine: "I'm a final-year commerce student.", role: "Data Analyst", company: "Acme" });
  assert.equal(e.subject, "Data Analyst at Acme: a short question");
  assert.ok(e.body.startsWith("Hi Priya,\n\nI'm a final-year commerce student. I'm interested in the Data Analyst work at Acme"));
  assert.ok(e.body.endsWith("Thank you,\nAisha Rahman"));
  assert.ok(!e.body.includes("I'm I'm"));
  const blank = coldEmail({ theirFirst: "", yourName: "", yourLine: "", role: "", company: "" });
  assert.ok(blank.body.includes("Hi [their first name],"));
  assert.ok(blank.body.includes("[your name]"));
  assert.equal(blank.subject, "[role or team] at [company]: a short question");
  assert.ok(e.body.split(/\s+/).length < 110);
});
