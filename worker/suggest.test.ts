import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_TEXT, limiter, readSuggestion, sameSite } from "./suggest.js";

test("a suggestion is its text and page, nothing else", () => {
  assert.deepEqual(readSuggestion({ text: "  Add walk-in drives\r\nplease \u0000\u202e", page: "/jobs/", email: "a@b.c" }), { text: "Add walk-in drives\nplease", page: "/jobs/" });
  assert.deepEqual(readSuggestion({ text: "हिंदी में भी चाहिए 🙏", page: "https://evil.example" }), { text: "हिंदी में भी चाहिए 🙏", page: "/" });
});

test("empty, short and very long ones get a clear answer", () => {
  for (const b of [null, "x", {}, { text: "hi" }, { text: 5 }, { text: "a".repeat(MAX_TEXT + 1) }]) assert.ok("error" in readSuggestion(b));
  assert.ok("text" in readSuggestion({ text: "a".repeat(MAX_TEXT) }));
});

test("bots that fill every field are ignored", () => {
  assert.deepEqual(readSuggestion({ text: "Buy cheap things", website: "http://spam.example" }), { ignore: true });
});

test("only this site's own pages can send", () => {
  assert.ok(sameSite("https://firstjobkit.site", "https://firstjobkit.site/api/suggest/"));
  assert.ok(!sameSite("https://evil.example", "https://firstjobkit.site/api/suggest/"));
  assert.ok(!sameSite("", "https://firstjobkit.site/api/suggest/"));
  assert.ok(!sameSite("null", "https://firstjobkit.site/api/suggest/"));
});

test("limits reset after the window", () => {
  const allow = limiter({ perKey: 2, total: 3, windowMs: 1000 });
  assert.deepEqual([allow("a", 5000), allow("a", 5001), allow("a", 5002), allow("b", 5003), allow("c", 5004)], [true, true, false, true, false]);
  assert.ok(allow("a", 7000));
});
