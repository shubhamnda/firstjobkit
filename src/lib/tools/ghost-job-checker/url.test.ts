// Run: node --test --experimental-strip-types src/lib/tools/ghost-job-checker/url.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const U = (await import("./url")) as typeof import("./url");

test("links normalise to one comparable form", () => {
  assert.equal(U.normalizeUrl("https://www.Example.com/Jobs/123/?utm_source=x&utm_medium=y#apply"), "example.com/jobs/123");
  assert.equal(U.normalizeUrl("example.com/jobs/123"), "example.com/jobs/123");
  assert.equal(U.normalizeUrl("http://example.com/jobs/123/apply"), "example.com/jobs/123");
  assert.equal(U.normalizeUrl("https://example.com/job?id=7&ref=li&b=2"), "example.com/job?b=2&id=7");
  assert.equal(U.normalizeUrl("https://jobs.lever.co/acme/489e5747-e223-40e1-9804-0f17880dc888/apply?lever-source=LinkedIn"), "jobs.lever.co/acme/489e5747-e223-40e1-9804-0f17880dc888");
  assert.equal(U.normalizeUrl("https://example.com/jobs/caf%C3%A9-manager"), "example.com/jobs/café-manager");
  assert.equal(U.normalizeUrl("  <https://example.com/a>  "), "example.com/a");
});

test("text that is not a link", () => {
  assert.equal(U.normalizeUrl(""), null);
  assert.equal(U.normalizeUrl("software engineer at acme"), null);
  assert.equal(U.normalizeUrl("localhost"), null);
  assert.equal(U.normalizeUrl("ftp://example.com/x"), null);
  assert.equal(U.normalizeUrl("javascript:alert(1)"), null);
  assert.equal(U.parseUrl("https://"), null);
});

test("posting ids of the common systems", () => {
  assert.deepEqual(U.postingKeys("https://job-boards.greenhouse.io/acme/jobs/4895007008"), ["gh:4895007008"]);
  assert.deepEqual(U.postingKeys("https://boards.greenhouse.io/embed/job_app?for=acme&token=4895007008"), ["gh:4895007008"]);
  assert.deepEqual(U.postingKeys("https://www.acme.com/careers/apply?gh_jid=8438426"), ["gh:8438426"]);
  assert.deepEqual(U.postingKeys("https://jobs.lever.co/acme/489E5747-E223-40E1-9804-0F17880DC888"), ["lever:489e5747-e223-40e1-9804-0f17880dc888"]);
  assert.deepEqual(U.postingKeys("https://jobs.ashbyhq.com/acme/d717d2d4-a0a4-4e11-922d-e81bfe7eaf19/application"), ["ashby:d717d2d4-a0a4-4e11-922d-e81bfe7eaf19"]);
  assert.deepEqual(U.postingKeys("https://jobs.smartrecruiters.com/RedBull/744000165337229-student-marketeer"), ["sr:744000165337229"]);
  assert.deepEqual(U.postingKeys("https://apply.workable.com/j/5506685b89"), ["wk:5506685B89"]);
  assert.deepEqual(U.postingKeys("https://apply.workable.com/acme/j/5506685B89/"), ["wk:5506685B89"]);
  assert.deepEqual(U.postingKeys("https://jobicy.com/jobs/150065-data-engineer"), ["jobicy:150065"]);
  assert.deepEqual(U.postingKeys("https://remoteOK.com/remote-jobs/remote-director-docker-1138551"), ["remoteok:1138551"]);
  assert.deepEqual(U.postingKeys("https://careers.acme.com/job/0b1c2d3e-0000-4000-8000-123456789abc"), ["id:0b1c2d3e-0000-4000-8000-123456789abc"]);
  assert.deepEqual(U.postingKeys("https://acme.com/careers"), []);
  assert.deepEqual(U.postingKeys("not a link"), []);
});

test("the same posting on different addresses", () => {
  assert.ok(U.sameJobUrl("https://boards.greenhouse.io/acme/jobs/123456", "https://job-boards.greenhouse.io/acme/jobs/123456?gh_src=abc"));
  assert.ok(U.sameJobUrl("https://www.carvana.com/careers/apply?gh_jid=8438426", "https://boards.greenhouse.io/carvana/jobs/8438426"));
  assert.ok(U.sameJobUrl("https://careers.smartrecruiters.com/RedBull/744000165337229", "https://jobs.smartrecruiters.com/RedBull/744000165337229-student-marketeer"));
  assert.ok(U.sameJobUrl("jobs.lever.co/acme/489e5747-e223-40e1-9804-0f17880dc888", "https://jobs.lever.co/acme/489e5747-e223-40e1-9804-0f17880dc888/apply"));
  assert.ok(U.sameJobUrl("https://werkenbij.example.nl/o/junior-officer/", "https://werkenbij.example.nl/o/junior-officer"));
});

test("different postings do not match", () => {
  assert.ok(!U.sameJobUrl("https://boards.greenhouse.io/acme/jobs/123456", "https://boards.greenhouse.io/acme/jobs/123457"));
  assert.ok(!U.sameJobUrl("https://acme.com/jobs/1", "https://acme.com/jobs/2"));
  assert.ok(!U.sameJobUrl("https://acme.com/careers", "https://acme.com/careers/engineer"));
  assert.ok(!U.sameJobUrl("", "https://acme.com/careers"));
  assert.ok(!U.sameJobUrl("not a link", "not a link"));
});

test("search words guessed from links", () => {
  assert.deepEqual(U.urlHints("https://jobs.smartrecruiters.com/RedBull/744000165337229-student-marketeer-dunwoody-college-of-technology"), {
    company: "red bull",
    title: "student marketeer dunwoody college technology",
  });
  assert.deepEqual(U.urlHints("https://job-boards.greenhouse.io/sevenresearch/jobs/4895007008"), { company: "sevenresearch", title: "" });
  assert.deepEqual(U.urlHints("https://boards.greenhouse.io/embed/job_app?for=acme&token=1"), { company: "acme", title: "" });
  assert.deepEqual(U.urlHints("https://jobs.ashbyhq.com/roadsurfer.com/6573011a-6467-4a15-b9b1-38794223157b"), { company: "roadsurfer", title: "" });
  assert.deepEqual(U.urlHints("https://www.carvana.com/careers/apply?gh_jid=8438426"), { company: "carvana", title: "" });
  assert.deepEqual(U.urlHints("https://himalayas.app/companies/wrs-health/jobs/ai-marketing-automation-lead?utm_source=api"), { company: "wrs health", title: "ai marketing automation lead" });
  assert.deepEqual(U.urlHints("https://www.arbeitnow.com/jobs/companies/acme-gmbh/data-analyst-m-w-d-417559"), { company: "acme gmbh", title: "data analyst" });
  assert.deepEqual(U.urlHints("https://acme.recruitee.com/o/junior-product-officer"), { company: "acme", title: "junior product officer" });
  assert.deepEqual(U.urlHints("https://apply.workable.com/j/5506685B89"), { company: "", title: "" });
  assert.deepEqual(U.urlHints("https://jobicy.com/jobs/150065-data-java-engineer-ai-llm-chatbot-customer-service"), { company: "", title: "data java engineer ai llm chatbot" });
  assert.deepEqual(U.urlHints("nonsense"), { company: "", title: "" });
});

test("host labels", () => {
  assert.equal(U.hostLabel("careers.acme.co.uk"), "acme");
  assert.equal(U.hostLabel("www.acme.com"), "acme");
  assert.equal(U.hostLabel("acme"), "acme");
});

test("a very long link stays quick", () => {
  const long = `https://acme.com/jobs/${"a-".repeat(5000)}engineer?${Array.from({ length: 200 }, (_, i) => `p${i}=${i}`).join("&")}`;
  const t = Date.now();
  assert.ok(U.normalizeUrl(long)!.startsWith("acme.com/jobs/a-a-"));
  U.urlHints(long);
  U.postingKeys(long);
  assert.ok(Date.now() - t < 500);
});
