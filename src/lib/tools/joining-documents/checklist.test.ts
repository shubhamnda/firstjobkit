// Run: node --test --experimental-strip-types --no-warnings src/lib/tools/joining-documents/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const data = (await import("./data")) as typeof import("./data");
const { COUNTRIES, CATEGORIES, SITUATIONS, PRIVACY_TIPS, STATUS_NAME } = data;
const { itemsFor, groupItems, progress, addCustom, normalizeState, toText, toCSV, toPrintHtml, nextCustomId, csvCell, cleanTitle, INITIAL_STATE, MAX_CUSTOM } = (await import(
  "./checklist"
)) as typeof import("./checklist");

const EXPECTED = ["in", "us", "uk", "ca", "au", "de", "sg", "ie", "other"];

test("every country listed in the brief is present once", () => {
  assert.deepEqual(
    COUNTRIES.map((c) => c.id),
    EXPECTED,
  );
});

test("every country has items for every situation, and a source note", () => {
  for (const c of COUNTRIES) {
    assert.ok(c.source.length > 20, `${c.id} source`);
    for (const s of SITUATIONS) {
      const items = itemsFor(c.id, s.id);
      assert.ok(items.length >= 6, `${c.id}/${s.id} has ${items.length}`);
      assert.ok(items.some((i) => i.category === "identity"), `${c.id}/${s.id} identity`);
      assert.ok(items.some((i) => i.category === "bank"), `${c.id}/${s.id} bank`);
    }
  }
});

test("item ids are unique across all countries and carry the country prefix", () => {
  const ids = COUNTRIES.flatMap((c) => c.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const c of COUNTRIES) for (const i of c.items) assert.ok(i.id.startsWith(`${c.id}-`), i.id);
});

test("items are well formed", () => {
  const cats = new Set(CATEGORIES.map((c) => c.id));
  const sits = new Set(SITUATIONS.map((s) => s.id));
  for (const c of COUNTRIES) {
    for (const i of c.items) {
      assert.ok(cats.has(i.category), `${i.id} category`);
      assert.ok(i.status in STATUS_NAME, `${i.id} status`);
      assert.ok(i.for.length > 0 && i.for.every((s) => sits.has(s)), `${i.id} for`);
      assert.ok(i.title.trim() && i.detail.trim(), `${i.id} text`);
      assert.match(i.detail, /[.)]$/, `${i.id} detail ends with a full stop`);
      assert.doesNotMatch(i.title + i.detail, /!|  /, `${i.id} style`);
    }
  }
});

test("'required by law' is used only for the checks we are sure of", () => {
  const law = COUNTRIES.flatMap((c) => c.items.filter((i) => i.status === "law").map((i) => i.id)).sort();
  assert.deepEqual(law, ["au-fwis", "ca-sin", "de-permit", "de-terms", "ie-terms", "in-pan", "sg-kets", "sg-pass", "uk-rtw", "uk-statement", "us-i9"].sort());
});

test("country essentials are present with official names", () => {
  const titles = (c: (typeof EXPECTED)[number]) =>
    COUNTRIES.find((x) => x.id === c)!
      .items.map((i) => `${i.title} ${i.detail}`)
      .join(" | ");
  for (const w of ["Aadhaar", "PAN", "Form 16", "Form 12B", "UAN", "Relieving letter", "payslips", "Class 10"]) assert.ok(titles("in").includes(w), `in: ${w}`);
  for (const w of ["Form I-9", "Form W-4", "Direct deposit", "List A"]) assert.ok(titles("us").includes(w), `us: ${w}`);
  for (const w of ["Right to work", "P45", "National Insurance number", "starter checklist"]) assert.ok(titles("uk").includes(w), `uk: ${w}`);
  for (const w of ["Social Insurance Number", "TD1"]) assert.ok(titles("ca").includes(w), `ca: ${w}`);
  for (const w of ["TFN", "Superannuation"]) assert.ok(titles("au").includes(w), `au: ${w}`);
  for (const w of ["Steuerliche Identifikationsnummer", "Sozialversicherungsnummer"]) assert.ok(titles("de").includes(w), `de: ${w}`);
  for (const w of ["NRIC", "Work pass"]) assert.ok(titles("sg").includes(w), `sg: ${w}`);
  for (const w of ["PPS number", "Revenue"]) assert.ok(titles("ie").includes(w), `ie: ${w}`);
  const src = (c: string) => COUNTRIES.find((x) => x.id === c)!.source;
  assert.match(src("us"), /USCIS/);
  assert.match(src("uk"), /GOV\.UK/);
  assert.match(src("in"), /EPFO/);
});

test("filters: switchers get previous-job documents, freshers and interns do not", () => {
  const ids = (c: Parameters<typeof itemsFor>[0], s: Parameters<typeof itemsFor>[1]) => itemsFor(c, s).map((i) => i.id);
  assert.ok(ids("in", "experienced").includes("in-relieving"));
  assert.ok(ids("in", "experienced").includes("in-uan"));
  assert.ok(ids("in", "experienced").includes("in-form12b"));
  assert.ok(!ids("in", "fresher").includes("in-relieving"));
  assert.ok(!ids("in", "intern").includes("in-payslips"));
  assert.ok(ids("in", "intern").includes("in-noc"));
  assert.ok(!ids("in", "experienced").includes("in-noc"));
  assert.ok(ids("in", "fresher").includes("in-degree"));
  assert.ok(ids("uk", "experienced").includes("uk-p45"));
  assert.ok(!ids("uk", "experienced").includes("uk-starter"));
  assert.ok(ids("uk", "fresher").includes("uk-starter"));
  assert.ok(ids("us", "intern").includes("us-i9"));
  for (const c of COUNTRIES) {
    for (const s of SITUATIONS) {
      for (const i of itemsFor(c.id, s.id)) assert.ok(i.for.includes(s.id));
    }
    const exp = itemsFor(c.id, "experienced");
    assert.ok(exp.some((i) => i.category === "employment"), `${c.id} experienced has previous-job items`);
  }
});

test("unknown country or situation falls back instead of failing", () => {
  assert.deepEqual(itemsFor("xx" as never, "fresher"), itemsFor("other", "fresher"));
  assert.deepEqual(itemsFor("in", "boss" as never), itemsFor("in", "fresher"));
});

test("groups follow the category order and skip empty ones", () => {
  const groups = groupItems(itemsFor("in", "experienced"));
  const order = CATEGORIES.map((c) => c.id);
  const got = groups.map((g) => g.category);
  assert.deepEqual(got, [...got].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
  assert.ok(groups.every((g) => g.items.length > 0));
  assert.equal(
    groups.reduce((n, g) => n + g.items.length, 0),
    itemsFor("in", "experienced").length,
  );
  assert.deepEqual(groupItems([]), []);
});

test("progress counts ticked items in the current list only", () => {
  const items = itemsFor("us", "fresher");
  assert.deepEqual(progress(items, {}), { done: 0, total: items.length });
  assert.deepEqual(progress(items, { "us-i9": true, "us-w4": true, "in-pan": true }), { done: 2, total: items.length });
});

test("custom items: trimmed, no empties, no repeats, capped", () => {
  let list = addCustom([], "  Signed NDA \n copy ", "c1");
  assert.deepEqual(list, [{ id: "c1", title: "Signed NDA copy" }]);
  assert.equal(addCustom(list, "   ", "c2"), list);
  assert.equal(addCustom(list, "signed nda COPY", "c3"), list);
  assert.equal(cleanTitle("x".repeat(500)).length, 160);
  for (let i = 0; i < 60; i++) list = addCustom(list, `Item ${i}`, `n${i}`);
  assert.equal(list.length, MAX_CUSTOM);
});

test("saved state is read defensively", () => {
  assert.deepEqual(normalizeState(null), INITIAL_STATE);
  assert.deepEqual(normalizeState("junk"), INITIAL_STATE);
  const s = normalizeState({ country: "uk", situation: "intern", done: { "uk-rtw": true, x: "yes" }, custom: [{ id: "a", title: "Laptop form" }, { id: 3 }, null, { id: "b", title: "  " }] });
  assert.equal(s.country, "uk");
  assert.equal(s.situation, "intern");
  assert.deepEqual(s.done, { "uk-rtw": true });
  assert.deepEqual(s.custom, [{ id: "a", title: "Laptop form" }]);
  assert.equal(normalizeState({ country: "mars", situation: "ceo" }).country, "in");
});

test("TXT export marks ticks, includes custom items, sources and tips", () => {
  const txt = toText({ country: "in", situation: "experienced", done: { "in-pan": true, c1: true }, custom: [{ id: "c1", title: "Laptop declaration" }, { id: "c2", title: "Parking form" }] });
  assert.ok(txt.startsWith("Joining documents checklist: India, switching jobs\n"));
  assert.match(txt, /\[x\] PAN card \(Required by law\)/);
  assert.match(txt, /\[ \] Relieving letter \(Often asked\)/);
  assert.match(txt, /Your own items\n\[x\] Laptop declaration\n\[ \] Parking form/);
  assert.match(txt, /Sources: UIDAI/);
  for (const t of PRIVACY_TIPS) assert.ok(txt.includes(t));
  assert.ok(!txt.includes("Bonafide"));
});

test("CSV export has a header, one row per item, escapes and guards formulas", () => {
  const csv = toCSV({ country: "uk", situation: "fresher", done: { "uk-rtw": true }, custom: [{ id: "c1", title: '=HYPERLINK("x"), "quoted"' }] });
  const rows = csv.trim().split("\r\n");
  assert.equal(rows[0], "Category,Document,Details,Status,Done");
  assert.equal(rows.length, 1 + itemsFor("uk", "fresher").length + 1);
  assert.ok(rows.some((r) => r.startsWith("Identity and right to work,Right to work check,") && r.endsWith(",Required by law,Yes")));
  assert.equal(rows[rows.length - 1], `Your own items,"'=HYPERLINK(""x""), ""quoted""",,,No`);
  assert.equal(csvCell("plain"), "plain");
  assert.equal(csvCell("a,b"), '"a,b"');
  assert.equal(csvCell("line\nbreak"), "line break");
  assert.equal(csvCell("-5"), "'-5");
  assert.equal(csvCell("@sum"), "'@sum");
});

test("print HTML escapes user text and marks ticks", () => {
  const html = toPrintHtml({ country: "de", situation: "intern", done: { "de-taxid": true }, custom: [{ id: "c1", title: "<img src=x onerror=alert(1)> & co" }] });
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt; &amp; co"));
  assert.ok(!html.includes("<img"));
  assert.match(html, /&#9745; <span class="label">Tax ID/);
  assert.match(html, /Immatrikulationsbescheinigung/);
  assert.match(html, /Sources: Bundeszentralamt/);
});

test("custom ids are unique and never clash with built-in ids", () => {
  assert.equal(nextCustomId([]), "c1");
  assert.equal(nextCustomId([{ id: "c1", title: "a" }, { id: "c7", title: "b" }, { id: "x", title: "c" }]), "c8");
  const builtIn = new Set(COUNTRIES.flatMap((c) => c.items.map((i) => i.id)));
  let list: { id: string; title: string }[] = [];
  for (let i = 0; i < 10; i++) list = addCustom(list, `Doc ${i}`, nextCustomId(list));
  assert.equal(new Set(list.map((c) => c.id)).size, 10);
  for (const c of list) assert.ok(!builtIn.has(c.id));
});
