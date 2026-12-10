import { test } from "node:test";
import assert from "node:assert/strict";
import type * as Share from "./share";

const S = (await import(new URL("./share.ts", import.meta.url).href)) as typeof Share;
const job = { i: "3f9a1c04be", t: "R&D Engineer #2", c: "Acme & Co", l: "Pune, India" };
const url = "https://firstjobkit.site/job/?id=3f9a1c04be";

test("a job's link opens the same job", () => {
  const item = S.jobShare(job);
  assert.equal(item.path, "/job/?id=3f9a1c04be");
  assert.equal(S.sharedJobId(item.path.slice(item.path.indexOf("?"))), job.i);
  assert.match(item.text, /^R&D Engineer #2 at Acme & Co \(Pune, India\)\. /);
  assert.doesNotMatch(S.jobShare({ ...job, l: "" }).text, /\(/);
});

test("extra tracking parameters are fine, malformed ids are ignored", () => {
  assert.equal(S.sharedJobId("?id=3F9A1C04BE&fbclid=x"), job.i);
  for (const bad of ["", "?id=", "?id=../../x", "?id=3f9a", "?id=3f9a1c04bez"]) assert.equal(S.sharedJobId(bad), null);
});

test("every app gets the full link, with special characters kept", () => {
  const targets = S.shareTargets(S.jobShare(job), url);
  assert.deepEqual(targets.map((t) => t.name), ["WhatsApp", "Telegram", "LinkedIn", "X", "Email"]);
  for (const t of targets) assert.ok(decodeURIComponent(t.href).includes(url), t.name);
  const wa = new URL(targets[0].href).searchParams.get("text") ?? "";
  assert.ok(wa.includes("R&D Engineer #2 at Acme & Co") && wa.endsWith(url));
});

test("a shared search keeps its filters", () => {
  assert.equal(S.searchShare("Internship · Remote", "lv=internship&w=remote").path, "/jobs/?lv=internship&w=remote");
  assert.equal(S.searchShare("All jobs", "").path, "/jobs/");
});
