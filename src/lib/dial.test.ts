import assert from "node:assert/strict";
import test from "node:test";

const { STEP, fromMarker, picked, settle, swell, turnTo } = (await import(new URL("./dial.ts", import.meta.url).href)) as typeof import("./dial");

const N = 7;

test("the chosen button starts under the marker, with its neighbours a step away", () => {
  assert.equal(fromMarker(3, 0, N, 3), 0);
  assert.equal(fromMarker(2, 0, N, 3), STEP);
  assert.equal(fromMarker(4, 0, N, 3), -STEP);
  assert.equal(picked(0, N, 3), 3);
});

test("the wheel has no end in either direction", () => {
  for (const turns of [-5, -1, 1, 5]) {
    assert.equal(picked(turns * N * STEP, N, 3), 3);
    assert.equal(fromMarker(3, turns * N * STEP, N, 3), 0);
  }
});

test("turning it by any amount settles with exactly one button under the marker", () => {
  for (let turn = -400; turn <= 400; turn += 7) {
    const rest = settle(turn);
    assert.ok(Math.abs(rest - turn) <= STEP / 2);
    const there = Array.from({ length: N }, (_, i) => i).filter((i) => fromMarker(i, rest, N, 3) === 0);
    assert.deepEqual(there, [picked(rest, N, 3)]);
  }
});

test("any button can be brought to the marker the short way round", () => {
  for (let turn = -200; turn <= 200; turn += 20)
    for (let i = 0; i < N; i++) {
      const to = turnTo(i, turn, N, 3);
      assert.equal(picked(to, N, 3), i);
      assert.ok(Math.abs(to - turn) <= (N * STEP) / 2);
    }
});

test("the button at the marker grows most, its neighbours less, the rest not at all", () => {
  assert.equal(swell(0), 1);
  assert.ok(Math.abs(swell(STEP) - 0.25) < 1e-9);
  assert.equal(swell(-STEP), swell(STEP));
  assert.ok(swell(STEP * 1.5) < 1e-9 && swell(STEP * 3) < 1e-9);
});
