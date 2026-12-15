// Run: node --test --experimental-strip-types src/lib/jobs/places.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { CompactJob } from "./schema";

await import(new URL("../text/test-hooks.ts", import.meta.url).href);
const { EARLY_PARAM, PLACES, countPlaces } = (await import("./places")) as typeof import("./places");
const { matchesFilters, paramsToFilters } = (await import("./filter")) as typeof import("./filter");
const { landPoints } = (await import("../globe/land")) as typeof import("../globe/land");

const TODAY = "2026-12-15";
const job = (l: string, co: string[], lv: CompactJob["lv"] = "senior", t = "Analyst"): CompactJob =>
  ({ i: "0", t, c: "Acme", u: "https://acme.example", s: "greenhouse", l, co, r: [], w: "onsite", lv, ca: "data", d: "2026-12-14", v: "unknown", k: [] }) as unknown as CompactJob;

const JOBS = [
  job("Bangalore, India", ["IN"]),
  job("Bengaluru, India", ["IN"], "internship"),
  job("Gurugram, India", ["IN"], "entry"),
  job("London, United Kingdom", ["GB"]),
  job("London, Ontario, Canada", ["CA"]),
  job("Singapore", ["SG"], "new_grad"),
  job("Pune or London", ["IN", "GB"]),
];

test("every place is a real point on the map with a country", () => {
  for (const p of PLACES) assert.ok(/^[A-Z]{2}$/.test(p.co) && Math.abs(p.lat) < 70 && Math.abs(p.lon) <= 180 && p.name, JSON.stringify(p));
  assert.equal(new Set(PLACES.map((p) => p.name)).size, PLACES.length);
});

test("the number on the globe is what its link finds", () => {
  const places = countPlaces(JOBS, TODAY, 1);
  for (const [name, , , all, early, params] of places) {
    const found = (q: string) => JOBS.filter((j) => matchesFilters(j, paramsToFilters(new URLSearchParams(q)), TODAY)).length;
    assert.equal(found(params), all, name);
    assert.equal(found(params + EARLY_PARAM), early, `${name}, freshers`);
  }
  const all = Object.fromEntries(places.map((p) => [p[0], p[3]]));
  assert.deepEqual(all, { Bengaluru: 2, London: 2, "Delhi NCR": 1, Singapore: 1, Pune: 1 });
});

test("places with hardly any jobs are left out", () => {
  assert.deepEqual(countPlaces(JOBS, TODAY, 2).map((p) => p[0]).sort(), ["Bengaluru", "London"]);
});

test("the land map has India and no mid-Atlantic", () => {
  const land = landPoints();
  const near = (lat: number, lon: number) => {
    const r = Math.PI / 180, x = Math.cos(lat * r) * Math.sin(lon * r), y = Math.sin(lat * r), z = Math.cos(lat * r) * Math.cos(lon * r);
    let n = 0;
    for (let i = 0; i < land.length; i += 3) if (land[i] * x + land[i + 1] * y + land[i + 2] * z > Math.cos(5 * r)) n++;
    return n;
  };
  assert.equal(land.length / 3, 1859);
  assert.ok(near(21, 78) > 8);
  assert.equal(near(30, -40), 0);
});
