// Run: node --test --experimental-strip-types src/lib/tools/aptitude-practice/answers.test.ts
//
// Recomputes the answer of every quantitative and logical question that can be computed, without
// reading the stored answer or explanation, and checks it is the option marked correct and that no
// other option has the same value.
import { test } from "node:test";
import assert from "node:assert/strict";

await import(new URL("../../text/test-hooks.ts", import.meta.url).href);
const { BANK, questionById } = (await import("./bank")) as typeof import("./bank");
const { STATIONERY, PLACEMENTS, COMPANY } = (await import("./bank-quant")) as typeof import("./bank-quant");
type Question = import("./types").Question;
type DataTable = import("./types").DataTable;

/* ---------- helpers ---------- */

/** Numeric value of an option: "₹1,200" -> 1200, "15%" -> 15, "7.2 days" -> 7.2, "3/8" -> 0.375. */
function num(option: string): number | null {
  const t = option.replace(/[₹,]/g, "").trim();
  const frac = t.match(/^(-?\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const m = t.match(/^-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const frac = (n: number, d: number) => `${n / gcd(n, d)}/${d / gcd(n, d)}`;
const ratio = (...xs: number[]) => {
  const g = xs.reduce((a, b) => gcd(a, b));
  return xs.map((x) => x / g).join(" : ");
};
const change = (factor: number) => {
  const p = Math.round((factor - 1) * 10000) / 100;
  return p === 0 ? "No change" : `${Math.abs(p)}% ${p > 0 ? "increase" : "decrease"}`;
};
const result = (factor: number) => {
  const p = Math.round((factor - 1) * 10000) / 100;
  return p === 0 ? "No profit, no loss" : `${Math.abs(p)}% ${p > 0 ? "profit" : "loss"}`;
};
const L = (i: number) => String.fromCharCode(65 + i);
const pos = (c: string) => c.charCodeAt(0) - 64; // A = 1
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const col = (t: DataTable, name: string) => t.rows.map((r) => Number(r[t.head.indexOf(name)]));
const label = (t: DataTable) => t.rows.map((r) => String(r[0]));
const argmax = (xs: number[]) => xs.indexOf(Math.max(...xs));
const argmin = (xs: number[]) => xs.indexOf(Math.min(...xs));
/** Numbers in the question text before the "?". */
const termsOf = (q: Question) => (q.text.split(":").pop() ?? "").split("?")[0].match(/\d+/g)!.map(Number);
/** Comma-separated items in the question text after the colon or question mark, before "?". */
const itemsOf = (q: Question) =>
  (q.text.split(/:\s*/).pop() ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== "?");

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield items.slice();
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = items.slice(0, i).concat(items.slice(i + 1));
    for (const p of permutations(rest)) yield [items[i], ...p];
  }
}

/* ---------- kinship: build the family from the statements, then name the relation ---------- */

type Sex = "m" | "f" | "?";
class Family {
  sex = new Map<string, Sex>();
  parents = new Map<string, Set<string>>();
  spouse = new Map<string, string>();
  private hidden = 0;
  person(name: string, sex: Sex = "?") {
    if (!this.sex.has(name) || sex !== "?") this.sex.set(name, sex);
    if (!this.parents.has(name)) this.parents.set(name, new Set());
    return this;
  }
  parent(p: string, sex: Sex, child: string, childSex: Sex = "?") {
    this.person(p, sex).person(child, childSex);
    this.parents.get(child)!.add(p);
    return this;
  }
  marry(a: string, b: string) {
    this.person(a).person(b);
    this.spouse.set(a, b).set(b, a);
    return this;
  }
  /** a and b are siblings: they share all known parents, or a parent not named in the question */
  siblings(a: string, aSex: Sex, b: string, bSex: Sex = "?") {
    this.person(a, aSex).person(b, bSex);
    const pa = this.parents.get(a)!;
    const pb = this.parents.get(b)!;
    if (pa.size === 0 && pb.size === 0) {
      const h = `_parent${this.hidden++}`;
      this.person(h);
      pa.add(h);
      pb.add(h);
    }
    for (const p of [...pa]) pb.add(p);
    for (const p of [...pb]) pa.add(p);
    return this;
  }
  childrenOf(p: string) {
    return [...this.parents.entries()].filter(([, ps]) => ps.has(p)).map(([c]) => c);
  }
  private isParent = (p: string, c: string) => this.parents.get(c)?.has(p) ?? false;
  private areSiblings = (a: string, b: string) => a !== b && [...(this.parents.get(a) ?? [])].some((p) => this.parents.get(b)?.has(p));
  private ps = (x: string) => [...(this.parents.get(x) ?? [])];
  /** what a is to b */
  relation(a: string, b: string): string {
    const s = this.sex.get(a);
    const pick = (m: string, f: string) => {
      assert.ok(s === "m" || s === "f", `sex of ${a} must be known`);
      return s === "m" ? m : f;
    };
    if (this.spouse.get(a) === b) return pick("Husband", "Wife");
    if (this.isParent(a, b)) return pick("Father", "Mother");
    if (this.isParent(b, a)) return pick("Son", "Daughter");
    if (this.areSiblings(a, b)) return pick("Brother", "Sister");
    if (this.ps(b).some((p) => this.isParent(a, p))) return pick("Grandfather", "Grandmother");
    if (this.ps(a).some((p) => this.isParent(b, p))) return pick("Grandson", "Granddaughter");
    if (this.ps(b).some((p) => this.areSiblings(a, p) || this.areSiblings(this.spouse.get(a) ?? "", p))) return pick("Uncle", "Aunt");
    if (this.ps(a).some((p) => this.areSiblings(b, p))) return pick("Nephew", "Niece");
    if (this.ps(a).some((pa) => this.ps(b).some((pb) => this.areSiblings(pa, pb)))) return "Cousin";
    const sb = this.spouse.get(b);
    if (sb && this.isParent(a, sb)) return pick("Father-in-law", "Mother-in-law");
    const sa = this.spouse.get(a);
    if (sa && this.isParent(b, sa)) return pick("Son-in-law", "Daughter-in-law");
    if ((sb && this.areSiblings(a, sb)) || (sa && this.areSiblings(sa, b))) return pick("Brother-in-law", "Sister-in-law");
    return "Unrelated";
  }
}

/* ---------- directions: walk with vectors ---------- */

type Vec = [number, number]; // [east, north]
const HEADING: Record<string, Vec> = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] };
const turnLeft = ([x, y]: Vec): Vec => [-y, x];
const turnRight = ([x, y]: Vec): Vec => [y, -x];
const COMPASS = ["east", "north-east", "north", "north-west", "west", "south-west", "south", "south-east"];
const compass = ([x, y]: Vec) => COMPASS[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
const dist = ([x, y]: Vec) => Math.hypot(x, y);
function walk(start: string, steps: (["L" | "R" | "F", number] | ["F", number])[]): Vec {
  let h = HEADING[start];
  const p: Vec = [0, 0];
  for (const [kind, n] of steps) {
    if (kind === "L") h = turnLeft(h);
    else if (kind === "R") h = turnRight(h);
    else {
      p[0] += h[0] * n;
      p[1] += h[1] * n;
    }
  }
  return p;
}

/* ---------- syllogisms: try every Venn model ---------- */

type Stmt = ["all" | "no" | "some" | "someNot", string, string];
function syllogism(premises: Stmt[], c1: Stmt, c2: Stmt): string {
  const terms = [...new Set([...premises, c1, c2].flatMap((s) => [s[1], s[2]]))];
  const k = terms.length;
  const regions = (1 << k) - 1; // region r (1..2^k-1) = the set of terms its members belong to
  const has = (r: number, t: string) => (r >> terms.indexOf(t)) & 1;
  const holds = (model: number, [kind, a, b]: Stmt) => {
    const inhabited = (r: number) => (model >> (r - 1)) & 1;
    let some = false;
    let someNot = false;
    let allOk = true;
    for (let r = 1; r <= regions; r++) {
      if (!inhabited(r)) continue;
      if (has(r, a) && has(r, b)) some = true;
      if (has(r, a) && !has(r, b)) {
        someNot = true;
        allOk = false;
      }
    }
    if (kind === "all") return allOk;
    if (kind === "no") return !some;
    if (kind === "some") return some;
    return someNot;
  };
  let f1 = true;
  let f2 = true;
  let either = true;
  let models = 0;
  for (let model = 1; model < 2 ** regions; model++) {
    // every term names something
    const nonEmpty = terms.every((t) => {
      for (let r = 1; r <= regions; r++) if ((model >> (r - 1)) & 1 && has(r, t)) return true;
      return false;
    });
    if (!nonEmpty || !premises.every((p) => holds(model, p))) continue;
    models++;
    const h1 = holds(model, c1);
    const h2 = holds(model, c2);
    if (!h1) f1 = false;
    if (!h2) f2 = false;
    if (!h1 && !h2) either = false;
  }
  assert.ok(models > 0, "premises must be consistent");
  if (f1 && f2) return "Both I and II follow";
  if (f1) return "Only I follows";
  if (f2) return "Only II follows";
  if (either) return "Either I or II follows";
  return "Neither I nor II follows";
}

/* ---------- seating: try every arrangement ---------- */

/** A straight row of seats along the west-east line; everyone faces `facing` (north or south). */
function row(names: string[], facing: "north" | "south", rule: (at: Record<string, number>, h: RowHelp) => boolean, ask: (at: Record<string, number>, who: (seat: number) => string, h: RowHelp) => string): string {
  const n = names.length;
  // seat i sits at x = i (x grows to the east)
  const right = turnRight(HEADING[facing])[0]; // +1 if a person's right is east, -1 if west
  const h: RowHelp = {
    n,
    rightOf: (seat, k) => seat + k * right,
    fromLeft: (rank) => (right === 1 ? rank - 1 : n - rank),
    eastEnd: n - 1,
    westEnd: 0,
    isEnd: (seat) => seat === 0 || seat === n - 1,
  };
  return solveAll(names, (perm) => {
    const at = Object.fromEntries(perm.map((name, i) => [name, i]));
    return rule(at, h) ? ask(at, (seat) => perm[seat], h) : null;
  });
}
interface RowHelp {
  n: number;
  rightOf: (seat: number, k: number) => number;
  fromLeft: (rank: number) => number;
  eastEnd: number;
  westEnd: number;
  isEnd: (seat: number) => boolean;
}

/** Seats round a table, numbered anticlockwise seen from above; everyone faces the centre. */
function round(names: string[], rule: (at: Record<string, number>, h: RoundHelp) => boolean, ask: (at: Record<string, number>, who: (seat: number) => string, h: RoundHelp) => string): string {
  const n = names.length;
  const point = (i: number): Vec => [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n)];
  /** the neighbour on this seat's left: the side a person facing the centre has their left hand */
  const leftOf = (i: number) => {
    const p = point(i);
    const left = turnLeft([-p[0], -p[1]]);
    const cand = [(i + 1) % n, (i - 1 + n) % n];
    return cand.find((c) => {
      const q = point(c);
      return (q[0] - p[0]) * left[0] + (q[1] - p[1]) * left[1] > 0;
    })!;
  };
  const rightOf = (i: number) => [(i + 1) % n, (i - 1 + n) % n].find((c) => c !== leftOf(i))!;
  const h: RoundHelp = { n, leftOf, rightOf, opposite: (i) => (i + n / 2) % n, adjacent: (a, b) => leftOf(a) === b || rightOf(a) === b };
  return solveAll(names, (perm) => {
    const at = Object.fromEntries(perm.map((name, i) => [name, i]));
    return rule(at, h) ? ask(at, (seat) => perm[seat], h) : null;
  });
}
interface RoundHelp {
  n: number;
  leftOf: (seat: number) => number;
  rightOf: (seat: number) => number;
  opposite: (seat: number) => number;
  adjacent: (a: number, b: number) => boolean;
}

/** Run every arrangement; the asked answer must be the same in all that fit the rules. */
function solveAll(names: string[], each: (perm: string[]) => string | null): string {
  const answers = new Set<string>();
  for (const perm of permutations(names)) {
    const a = each(perm);
    if (a !== null) answers.add(a);
  }
  assert.equal(answers.size, 1, `answer must be fixed by the rules, got: ${[...answers].join(", ") || "no arrangement"}`);
  return [...answers][0];
}

/* ---------- the checks: id -> recomputed answer ---------- */

const CHECKS: Record<string, () => number | string> = {
  // percentages
  "q-pct-01": () => (18 / 100) * 650,
  "q-pct-02": () => (12 / 80) * 100,
  "q-pct-03": () => 300 / 1.25,
  "q-pct-04": () => change(1.2 * 0.8),
  "q-pct-05": () => 4800 / ((58 - (100 - 58)) / 100),
  "q-pct-06": () => ((125 - 100) / 125) * 100,
  "q-pct-07": () => 50000 * 1.1 * 1.08,
  "q-pct-08": () => (178 + 22) / 0.4,
  // profit and loss
  "q-pl-01": () => ((920 - 800) / 800) * 100,
  "q-pl-02": () => 1080 / (1 - 0.1),
  "q-pl-03": () => 1500 * (1 - 0.12),
  "q-pl-04": () => ((12 - 10) / 10) * 100,
  "q-pl-05": () => (1.4 * 0.9 - 1) * 100,
  "q-pl-06": () => {
    const cost = 9900 / 1.1 + 9900 / 0.9;
    return result((2 * 9900) / cost);
  },
  "q-pl-07": () => (612 / 0.85) * 1.1,
  // ratios
  "q-rat-01": () => (1200 * 5) / (3 + 5),
  "q-rat-02": () => (5400 * Math.max(2, 3, 4)) / (2 + 3 + 4),
  "q-rat-03": () => ratio(2 * 4, 3 * 5),
  "q-rat-04": () => {
    for (let x = 1; x < 100; x++) if ((5 * x + 6) * 4 === (7 * x + 6) * 3) return 5 * x;
    return NaN;
  },
  "q-rat-05": () => {
    const milk = (60 * 7) / 10;
    const water = (60 * 3) / 10;
    for (let w = 0; w <= 100; w += 0.5) if (milk * 2 === (water + w) * 3) return w;
    return NaN;
  },
  "q-rat-06": () => {
    for (let x = 1; x < 100; x++) if ((4 * x + 5) * 5 === (7 * x + 5) * 3) return 4 * x;
    return NaN;
  },
  "q-rat-07": () => ratio(...[2 * 115, 3 * 110, 5 * 120]),
  // time and work
  "q-tw-01": () => (6 * 10) / 15,
  "q-tw-02": () => 1 / (1 / 12 + 1 / 18),
  "q-tw-03": () => 1 / (1 / 8 - 1 / 12),
  "q-tw-04": () => (1 - 6 * (1 / 20 + 1 / 30)) / (1 / 30),
  "q-tw-05": () => 1 / (1 / 6 - 1 / 9),
  "q-tw-06": () => {
    const b = 1 / 14 / 3;
    return 1 / (2 * b);
  },
  "q-tw-07": () => (12 * 15 * 8) / (10 * 9),
  // speed, time and distance
  "q-sd-01": () => 270 / 4.5,
  "q-sd-02": () => (72 * 1000) / 3600,
  "q-sd-03": () => (240 / 12) * (3600 / 1000),
  "q-sd-04": () => (150 + 300) / ((54 * 1000) / 3600),
  "q-sd-05": () => {
    const d = 120;
    return (2 * d) / (d / 40 + d / 60);
  },
  "q-sd-06": () => (120 + 180) / (((50 + 58) * 1000) / 3600),
  "q-sd-07": () => (30 / 2 - 30 / 3) / 2,
  // interest
  "q-int-01": () => (5000 * 8 * 3) / 100,
  "q-int-02": () => {
    for (let t = 1; t < 100; t++) if ((1000 * 10 * t) / 100 === 1000) return t;
    return NaN;
  },
  "q-int-03": () => Math.round(10000 * 1.1 ** 2 - 10000),
  "q-int-04": () => 7440 / (1 + (8 * 3) / 100),
  "q-int-05": () => Math.round(8000 * 1.05 ** 2 - 8000 - (8000 * 5 * 2) / 100),
  "q-int-06": () => Math.round(13310 / 1.1 ** 3),
  "q-int-07": () => Math.round(12000 * 1.05 ** 2 - 12000),
  // averages
  "q-avg-01": () => sum([12, 15, 21, 24, 18]) / 5,
  "q-avg-02": () => sum(Array.from({ length: 10 }, (_, i) => i + 1)) / 10,
  "q-avg-03": () => 5 * 40 - 4 * 38,
  "q-avg-04": () => 31 * 16 - 30 * 15,
  "q-avg-05": () => (16 * 36 + 87) / 17,
  "q-avg-06": () => 6 * 49 + 6 * 52 - 11 * 50,
  "q-avg-07": () => (20 * 62 + 30 * 72) / (20 + 30),
  // number series: the rule must rebuild the terms shown, then gives the next one
  "q-ns-01": () => series("q-ns-01", (i) => 3 + 4 * i),
  "q-ns-02": () => series("q-ns-02", (i) => 2 * 3 ** i),
  "q-ns-03": () => series("q-ns-03", (i) => (i + 1) ** 2),
  "q-ns-04": () => series("q-ns-04", (i) => (i === 0 ? 5 : 0), (prev) => 2 * prev[prev.length - 1] + 1),
  "q-ns-05": () => series("q-ns-05", (i) => [2, 3][i] ?? 0, (prev) => prev[prev.length - 1] + prev[prev.length - 2], 2),
  "q-ns-06": () => series("q-ns-06", (i) => (i === 0 ? 4 : 0), (prev) => (prev.length % 2 === 1 ? prev[prev.length - 1] + 2 : prev[prev.length - 1] * 2)),
  "q-ns-07": () => series("q-ns-07", (i) => (i === 0 ? 1 : 0), (prev) => prev[prev.length - 1] * (prev.length + 1)),
  "q-ns-08": () => {
    const terms = questionById("q-ns-08")!.text.split("?")[1].match(/\d+/g)!.map(Number);
    const wrong = terms.filter((t, i) => t !== (i + 2) ** 2 - 1);
    assert.equal(wrong.length, 1);
    return wrong[0];
  },
  // probability: count outcomes
  "q-prob-01": () => frac([1, 2, 3, 4, 5, 6].filter((n) => n > 4).length, 6),
  "q-prob-02": () => {
    const all = ["HH", "HT", "TH", "TT"];
    return frac(all.filter((o) => o.split("H").length - 1 === 1).length, all.length);
  },
  "q-prob-03": () => frac(3, 5 + 3),
  "q-prob-04": () => {
    let hit = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === 7) hit++;
    return frac(hit, 36);
  },
  "q-prob-05": () => {
    let hit = 0;
    for (const suit of ["hearts", "spades", "clubs", "diamonds"]) for (let rank = 1; rank <= 13; rank++) if (rank === 13 || suit === "hearts") hit++;
    return frac(hit, 52);
  },
  "q-prob-06": () => {
    const pens = [..."RRRRGGGGGG"];
    let both = 0;
    let pairs = 0;
    for (let i = 0; i < pens.length; i++)
      for (let j = i + 1; j < pens.length; j++) {
        pairs++;
        if (pens[i] === "R" && pens[j] === "R") both++;
      }
    return frac(both, pairs);
  },
  "q-prob-07": () => {
    let hit = 0;
    for (let m = 0; m < 8; m++) if (m !== 0) hit++; // bit set = head
    return frac(hit, 8);
  },
  // data interpretation: read the table
  "q-di-01": () => sum(col(STATIONERY, "Pens")),
  "q-di-02": () => {
    const p = col(STATIONERY, "Pens");
    const n = col(STATIONERY, "Notebooks");
    return label(STATIONERY)[argmax(n.map((x, i) => x / p[i]))];
  },
  "q-di-03": () => {
    const n = col(STATIONERY, "Notebooks");
    return ((n[4] - n[0]) / n[0]) * 100;
  },
  "q-di-04": () => (sum(col(STATIONERY, "Pens")) + sum(col(STATIONERY, "Notebooks"))) / STATIONERY.rows.length,
  "q-di-05": () => {
    const s = col(PLACEMENTS, "Students");
    const p = col(PLACEMENTS, "Placed");
    return label(PLACEMENTS)[argmin(p.map((x, i) => x / s[i]))];
  },
  "q-di-06": () => (sum(col(PLACEMENTS, "Placed")) / sum(col(PLACEMENTS, "Students"))) * 100,
  "q-di-07": () => {
    const i = label(PLACEMENTS).indexOf("Mechanical");
    return ((col(PLACEMENTS, "Placed")[i] * 1.25) / col(PLACEMENTS, "Students")[i]) * 100;
  },
  "q-di-08": () => {
    const r = col(COMPANY, "Revenue");
    const e = col(COMPANY, "Expenses");
    return label(COMPANY)[argmax(r.map((x, i) => x - e[i]))];
  },
  "q-di-09": () => {
    const i = label(COMPANY).indexOf("2022");
    const r = col(COMPANY, "Revenue")[i];
    return ((r - col(COMPANY, "Expenses")[i]) / r) * 100;
  },
  "q-di-10": () => {
    const e = col(COMPANY, "Expenses");
    return e[label(COMPANY).indexOf("2024")] - e[label(COMPANY).indexOf("2021")];
  },

  // letter series: the rule must rebuild the terms shown
  "l-ser-01": () => letterSeries("l-ser-01", (i) => L(2 * i)),
  "l-ser-02": () => letterSeries("l-ser-02", (i) => L(25 - 2 * i)),
  "l-ser-03": () => letterSeries("l-ser-03", (i) => L(1 + 3 * i)),
  "l-ser-04": () => letterSeries("l-ser-04", (i) => L(i) + L(25 - i)),
  "l-ser-05": () => letterSeries("l-ser-05", (i) => L((i * (i + 1)) / 2)),
  "l-ser-06": () => letterSeries("l-ser-06", (i) => L(1 + i) + L(3 + i) + L(5 + i)),
  "l-ser-07": () => letterSeries("l-ser-07", (i) => L(2 + 3 * i) + String(3 + 3 * i)),
  "l-ser-08": () =>
    letterSeries("l-ser-08", (i) => {
      let start = 0;
      for (let g = 0; g < i; g++) start += g + 2 + 1; // group g has g + 2 letters, then one is skipped
      return Array.from({ length: i + 2 }, (_, k) => L(start + k)).join("");
    }),
  // coding and decoding: check the rule on the example, then apply it
  "l-code-01": () => code([["CAT", "DBU"]], (w) => shift(w, 1), "DOG"),
  "l-code-02": () => code([["LAMP", "ODPS"]], (w) => shift(w, 3), "BOOK"),
  "l-code-03": () => shift("FRIEND", -2),
  "l-code-04": () => code([["GIRL", "TRIO"]], mirror, "BOYS"),
  "l-code-05": () => {
    const value = (w: string) => sum([...w].map(pos));
    assert.equal(value("BAD"), 7);
    return value("FACE");
  },
  "l-code-06": () => code([["PENCIL", "LICNEP"]], (w) => [...w].reverse().join(""), "ERASER"),
  "l-code-07": () =>
    code([["TABLE", "UZCKF"]], (w) => [...w].map((c, i) => shift(c, i % 2 === 0 ? 1 : -1)).join(""), "CHAIR"),
  "l-code-08": () => code([["CODE", "FEPD"]], (w) => shift([...w].reverse().join(""), 1), "SEND"),
  // blood relations: build the family, then ask the tree
  "l-rel-01": () => new Family().parent("A", "m", "B", "f").siblings("B", "f", "C").relation("A", "C"),
  "l-rel-02": () => new Family().parent("R", "?", "Q", "f").siblings("P", "m", "Q", "f").relation("P", "R"),
  "l-rel-03": () => {
    const f = new Family().parent("NehasMother", "f", "Neha", "f");
    const daughters = f.childrenOf("NehasMother").filter((c) => f.sex.get(c) === "f");
    assert.equal(daughters.length, 1);
    f.parent(daughters[0], "f", "Boy", "m");
    return f.relation("Neha", "Boy");
  },
  "l-rel-04": () => new Family().parent("Y", "m", "X", "m").siblings("Y", "m", "Z", "f").parent("Z", "f", "W").relation("X", "W"),
  "l-rel-05": () => new Family().person("M", "f").person("N", "m").marry("M", "N").parent("O", "?", "N", "m").relation("M", "O"),
  "l-rel-06": () => new Family().parent("K", "f", "L", "m").marry("L", "M").parent("L", "m", "N", "m").parent("M", "f", "N", "m").relation("K", "N"),
  "l-rel-07": () => new Family().parent("C", "f", "A", "m").siblings("A", "m", "B").parent("D", "m", "C", "f").parent("D", "m", "E", "m").relation("E", "B"),
  "l-rel-08": () => {
    const f = new Family().parent("RavisFather", "m", "Ravi", "m").parent("Grandfather", "m", "RavisFather", "m");
    const sons = f.childrenOf("Grandfather").filter((c) => f.sex.get(c) === "m");
    assert.equal(sons.length, 1);
    f.parent(sons[0], "m", "Woman", "f");
    return f.relation("Woman", "Ravi");
  },
  "l-rel-09": () => {
    const f = new Family().parent("Father", "m", "Woman", "f");
    const daughters = f.childrenOf("Father").filter((c) => f.sex.get(c) === "f");
    assert.equal(daughters.length, 1);
    f.parent(daughters[0], "f", "Raj", "m");
    return f.relation("Raj", "Woman");
  },
  // directions
  "l-dir-01": () => dist(walk("north", [["F", 5], ["R", 0], ["F", 12]])),
  "l-dir-02": () => {
    const h = turnRight(turnRight(HEADING.north));
    return cap(compass(h));
  },
  "l-dir-03": () => {
    const p = walk("south", [["F", 10], ["L", 0], ["F", 6], ["L", 0], ["F", 10]]);
    return `${dist(p)} m ${compass(p)}`;
  },
  "l-dir-04": () => {
    const a: Vec = [-4, 0]; // B at the origin
    const c: Vec = [0, 3];
    return dist([c[0] - a[0], c[1] - a[1]]);
  },
  "l-dir-05": () => {
    const deg = 0 + 135; // east = 0 degrees, anticlockwise positive
    const rad = (deg * Math.PI) / 180;
    return cap(compass([Math.cos(rad), Math.sin(rad)]));
  },
  "l-dir-06": () => dist(walk("north", [["F", 20], ["R", 0], ["F", 15], ["R", 0], ["F", 20]])),
  "l-dir-07": () => {
    const p: Vec = [3 - 6, 4 - 8];
    return `${dist(p)} km ${compass(p)}`;
  },
  "l-dir-08": () => {
    const sun = HEADING.west; // evening
    const shadow: Vec = [-sun[0], -sun[1]];
    const facing = Object.entries(HEADING).filter(([, h]) => {
      const r = turnRight(h);
      return r[0] === shadow[0] && r[1] === shadow[1];
    });
    assert.equal(facing.length, 1);
    return cap(facing[0][0]);
  },
  // syllogisms
  "l-syl-01": () => syllogism([["all", "cat", "animal"], ["all", "animal", "living"]], ["all", "cat", "living"], ["some", "living", "cat"]),
  "l-syl-02": () => syllogism([["all", "pen", "blue"], ["no", "blue", "heavy"]], ["no", "pen", "heavy"], ["some", "heavy", "pen"]),
  "l-syl-03": () => syllogism([["some", "book", "pen"], ["all", "pen", "ruler"]], ["some", "book", "ruler"], ["all", "ruler", "book"]),
  "l-syl-04": () => syllogism([["all", "rose", "flower"], ["some", "flower", "red"]], ["some", "rose", "red"], ["some", "red", "flower"]),
  "l-syl-05": () => syllogism([["no", "doctor", "singer"], ["some", "singer", "dancer"]], ["someNot", "dancer", "doctor"], ["no", "dancer", "doctor"]),
  "l-syl-06": () => syllogism([["some", "cup", "plate"], ["some", "plate", "spoon"]], ["some", "cup", "spoon"], ["no", "cup", "spoon"]),
  "l-syl-07": () => syllogism([["all", "chair", "table"], ["all", "table", "desk"], ["some", "desk", "box"]], ["some", "box", "chair"], ["all", "chair", "desk"]),
  "l-syl-08": () => syllogism([["no", "apple", "mango"], ["all", "mango", "fruit"]], ["someNot", "fruit", "apple"], ["no", "fruit", "apple"]),
  "l-syl-09": () => syllogism([["some", "key", "lock"], ["no", "lock", "door"]], ["some", "door", "key"], ["someNot", "key", "door"]),
  // seating and ranking
  "l-seat-01": () =>
    row(
      [..."ABCDE"],
      "north",
      (at, h) => at.C === h.fromLeft(3) && at.A === h.fromLeft(1) && at.B === h.rightOf(at.A, 1) && at.E !== h.fromLeft(5),
      (_, who, h) => who(h.fromLeft(5)),
    ),
  "l-seat-02": () => 8 + 13 - 1,
  "l-seat-03": () => 35 - 14 + 1,
  "l-seat-04": () =>
    round(
      [..."ABCD"],
      (at, h) => at.A === 0 && at.C === h.opposite(at.A) && at.B === h.leftOf(at.A),
      (at, who, h) => who(h.rightOf(at.A)),
    ),
  "l-seat-05": () =>
    round(
      [..."ABCDEF"],
      (at, h) => at.A === 0 && at.D === h.opposite(at.A) && at.B === h.rightOf(at.A) && at.C === h.leftOf(at.D) && !h.adjacent(at.E, at.A),
      (at, who, h) => who(h.leftOf(at.A)),
    ),
  "l-seat-06": () =>
    row(
      [..."PQRSTU"],
      "north",
      (at, h) =>
        at.P === h.fromLeft(1) &&
        at.R === h.fromLeft(6) &&
        at.Q === h.rightOf(at.R, -1) &&
        Math.abs(at.T - at.S) === 1 &&
        Math.abs(at.U - at.S) === 1 &&
        Math.abs(at.T - at.P) !== 1,
      (_, who, h) => who(h.fromLeft(2)),
    ),
  "l-seat-07": () =>
    row(
      [..."JKLMNOP"],
      "north",
      (at, h) =>
        at.M === 3 &&
        h.isEnd(at.J) &&
        at.K === h.rightOf(at.J, 2) &&
        at.L === h.rightOf(at.M, 1) &&
        !h.isEnd(at.N) &&
        at.O === h.rightOf(at.P, -1),
      (at, who) => {
        const between = [Math.min(at.J, at.K) + 1, Math.max(at.J, at.K) - 1];
        assert.equal(between[0], between[1], "exactly one seat between J and K");
        return who(between[0]);
      },
    ),
  "l-seat-08": () =>
    row(
      [..."ABCDE"],
      "south",
      (at, h) => at.C === 2 && at.B === h.eastEnd && at.D === h.rightOf(at.C, -1) && !h.isEnd(at.E),
      (_, who, h) => who(h.westEnd),
    ),
  // odd one out (numbers and letter patterns)
  "l-odd-01": () => oddOption("l-odd-01", (o) => isPrime(Number(o))),
  "l-odd-02": () => oddOption("l-odd-02", (o) => Number.isInteger(Math.sqrt(Number(o)))),
  "l-odd-03": () => oddOption("l-odd-03", (o) => Number.isInteger(Math.round(Math.cbrt(Number(o)) * 1e9) / 1e9)),
  "l-odd-04": () => oddOption("l-odd-04", (o) => [...o].every((c, i) => i === 0 || pos(c) - pos(o[i - 1]) === 2)),
  "l-odd-05": () =>
    oddOption("l-odd-05", (o) => {
      const [x, y] = o.match(/\d+/g)!.map(Number);
      return y === x * x;
    }),
};

/** Logical questions whose answers rest on general knowledge, not a computation. */
const NOT_COMPUTABLE = new Set(["l-odd-06", "l-odd-07", "l-odd-08", "l-odd-09"]);

function series(id: string, first: (i: number) => number, next?: (prev: number[]) => number, seeds = 1): number {
  const shown = termsOf(questionById(id)!);
  const built: number[] = [];
  for (let i = 0; i <= shown.length; i++) built.push(next && i >= seeds ? next(built) : first(i));
  assert.deepEqual(built.slice(0, shown.length), shown, `${id}: rule must rebuild the terms shown`);
  return built[shown.length];
}
function letterSeries(id: string, term: (i: number) => string): string {
  const shown = itemsOf(questionById(id)!);
  shown.forEach((t, i) => assert.equal(term(i), t, `${id}: term ${i + 1}`));
  return term(shown.length);
}
function shift(word: string, k: number): string {
  return [...word].map((c) => L((((pos(c) - 1 + k) % 26) + 26) % 26)).join("");
}
function mirror(word: string): string {
  return [...word].map((c) => L(26 - pos(c))).join("");
}
function code(examples: [string, string][], rule: (w: string) => string, word: string): string {
  for (const [a, b] of examples) assert.equal(rule(a), b, `rule must turn ${a} into ${b}`);
  return rule(word);
}
function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function isPrime(n: number) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
/** The one option that does not share the property the others have. */
function oddOption(id: string, property: (option: string) => boolean): string {
  const odd = questionById(id)!.options.filter((o) => !property(o));
  assert.equal(odd.length, 1, `${id}: exactly one option must lack the property`);
  return odd[0];
}

/* ---------- tests ---------- */

test("every quantitative and logical question is checked or explicitly not computable", () => {
  for (const q of BANK) {
    if (q.section === "verbal") continue;
    assert.ok(CHECKS[q.id] || NOT_COMPUTABLE.has(q.id), `${q.id} has no recomputed answer`);
  }
  for (const id of [...Object.keys(CHECKS), ...NOT_COMPUTABLE]) assert.ok(questionById(id), `check for unknown id ${id}`);
});

for (const [id, check] of Object.entries(CHECKS)) {
  test(`answer ${id}`, () => {
    const q = questionById(id)!;
    const want = check();
    if (typeof want === "number") {
      assert.ok(Number.isFinite(want), `${id}: computed ${want}`);
      const hits = q.options.map((o, i) => [num(o), i] as const).filter(([v]) => v !== null && Math.abs(v - want) < 1e-6);
      assert.equal(hits.length, 1, `${id}: exactly one option must equal ${want}; options ${q.options.join(" | ")}`);
      assert.equal(hits[0][1], q.answer, `${id}: computed ${want}, marked ${q.options[q.answer]}`);
    } else {
      assert.equal(q.options.filter((o) => o === want).length, 1, `${id}: exactly one option must be "${want}"; options ${q.options.join(" | ")}`);
      assert.equal(q.options[q.answer], want, `${id}: computed "${want}", marked "${q.options[q.answer]}"`);
    }
  });
}

test("no two options of a numerically checked question have the same value", () => {
  for (const [id, check] of Object.entries(CHECKS)) {
    if (typeof check() !== "number") continue;
    const values = questionById(id)!.options.map(num);
    assert.ok(values.every((v) => v !== null), `${id}: every option must be a number`);
    const rounded = values.map((v) => Math.round(v! * 1e6));
    assert.equal(new Set(rounded).size, rounded.length, `${id}: options ${questionById(id)!.options.join(" | ")}`);
  }
});
