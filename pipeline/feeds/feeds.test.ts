/**
 * Offline tests for the public job feeds, against recorded (trimmed) real responses in
 * pipeline/feeds/testdata/, served by a fake global fetch.
 *
 *   pnpm exec tsx --test pipeline/feeds/feeds.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { RawJob } from "../lib/types";
import { FEEDS, NO_REDISTRIBUTION } from "./index";

const HERE = dirname(fileURLToPath(import.meta.url));
const fx = (p: string) => readFileSync(join(HERE, "testdata", p), "utf8");

const calls: string[] = [];
function serve(routes: [RegExp, string | (() => string)][]) {
  calls.length = 0;
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(url);
    for (const [re, body] of routes) if (re.test(url)) return new Response(typeof body === "function" ? body() : body, { status: 200 });
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

const feed = (id: string) => FEEDS.find((f) => f.id === id)!;

/** Pretend "now" is the day the fixtures were recorded, so age filters keep them. */
function atRecordingTime<T>(fn: () => Promise<T>): Promise<T> {
  const real = Date.now;
  Date.now = () => new Date("2026-12-05T18:00:00Z").getTime();
  return fn().finally(() => {
    Date.now = real;
  });
}

function sane(jobs: RawJob[], id: string) {
  assert.ok(jobs.length > 0, `${id}: no jobs`);
  for (const j of jobs) {
    assert.equal(j.source, id);
    assert.ok(j.title && j.company && j.id, `${id}: missing title/company/id`);
    assert.match(j.companySlug, /^[a-z0-9-]+$/, `${id}: companySlug must be slugified`);
    assert.match(j.url, /^https:\/\//);
    assert.ok(j.dates.some(Boolean), `${id}: no date`);
  }
}

test("every feed is registered with attribution and a homepage", () => {
  assert.deepEqual(FEEDS.map((f) => f.id).sort(), ["arbeitnow", "himalayas", "jobicy", "remoteok", "remotive"]);
  for (const f of FEEDS) {
    assert.ok(f.name && f.attribution && /^https:\/\//.test(f.homepage), f.id);
    assert.match(f.attribution, new RegExp(f.name.replace(/\s/g, "\\s?"), "i"), `${f.id}: attribution names the provider`);
  }
  assert.ok(NO_REDISTRIBUTION.has("remotive") && NO_REDISTRIBUTION.has("himalayas"));
});

test("remotive", async () => {
  serve([[/remotive\.com\/api\/remote-jobs$/, fx("remotive.json")]]);
  const jobs = await feed("remotive").fetch();
  sane(jobs, "remotive");
  assert.equal(calls.length, 1);
  const j = jobs[0];
  assert.match(j.url, /^https:\/\/remotive\.com\/remote-jobs\//, "links back to Remotive");
  assert.equal(j.mode, "remote");
  assert.equal(j.company, "Coalition Technologies");
  assert.equal(j.companySlug, "coalition-technologies");
});

test("remoteok skips the legal notice element", async () => {
  serve([[/remoteok\.com\/api$/, fx("remoteok.json")]]);
  const jobs = await feed("remoteok").fetch();
  sane(jobs, "remoteok");
  assert.equal(jobs.length, 3);
  assert.ok(jobs.every((j) => /^https:\/\/remoteok\.com\/remote-jobs\//i.test(j.url)), "links back to Remote OK");
});

test("himalayas uses applicationLink and stops without a cursor", async () => {
  const page = JSON.parse(fx("himalayas.json"));
  page.nextCursor = null;
  serve([[/himalayas\.app\/jobs\/api\?limit=20$/, JSON.stringify(page)]]);
  const jobs = await atRecordingTime(() => feed("himalayas").fetch());
  sane(jobs, "himalayas");
  assert.equal(calls.length, 1);
  const j = jobs[0];
  assert.match(j.url, /^https:\/\/himalayas\.app\/companies\/.+utm_source=api/, "Apply uses applicationLink unchanged");
  assert.deepEqual(j.countryHints, ["France"]);
  assert.equal(j.companySlug, "devoteam");
});

test("himalayas follows nextCursor", async () => {
  const page = JSON.parse(fx("himalayas.json"));
  const last = { ...page, nextCursor: null };
  serve([
    [/cursor=/, JSON.stringify(last)],
    [/himalayas\.app\/jobs\/api\?limit=20$/, JSON.stringify(page)],
  ]);
  await atRecordingTime(() => feed("himalayas").fetch());
  assert.equal(calls.length, 2);
  assert.match(calls[1], /cursor=MjAy/);
});

test("jobicy", async () => {
  serve([[/jobicy\.com\/api\/jobs\?count=100$/, fx("jobicy.json")]]);
  const jobs = await feed("jobicy").fetch();
  sane(jobs, "jobicy");
  const j = jobs[0];
  assert.deepEqual(j.salary, { min: 175000, max: 250000, cur: "USD", per: "year" });
  assert.match(j.url, /^https:\/\/jobicy\.com\/jobs\//);
  assert.equal(j.hints.senior, true); // jobLevel Director
});

test("arbeitnow", async () => {
  serve([[/arbeitnow\.com\/api\/job-board-api\?page=1$/, fx("arbeitnow.json")]]);
  const jobs = await atRecordingTime(() => feed("arbeitnow").fetch());
  sane(jobs, "arbeitnow");
  assert.equal(calls.length, 1, "links.next is null in the fixture");
  const j = jobs[0];
  assert.equal(j.companySlug, "iwerta-gmbh-and-co-kg");
  assert.equal(j.hints.entry, true); // job_types "berufseinstieg"
  assert.match(j.url, /^https:\/\/www\.arbeitnow\.com\/jobs\//);
});
