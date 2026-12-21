import { test } from "node:test";
import assert from "node:assert/strict";
import { newClocks, onTheClock } from "./onTheClock.ts";

const room = { type: "Response", started: "t0", completed: false, turn: { round: "r1", match: 2, team: 1 as const }, locked: [null, null] as [string | null, string | null] };

test("Response: the team on turn is on the clock; a new turn is a new clock", () => {
  const before = onTheClock("box", room);
  assert.deepEqual(before.map((c) => c.team), [1]);
  assert.deepEqual(newClocks(before, onTheClock("box", room)), []);
  assert.deepEqual(newClocks(before, onTheClock("box", { ...room, turn: { round: "r1", match: 3, team: 0 } })).map((c) => c.team), [0]);
});

test("Ranks: each team not locked in; nothing once finished or before it starts", () => {
  assert.deepEqual(onTheClock("box", { ...room, type: "Ranks", locked: ["x", null] }).map((c) => c.team), [1]);
  assert.deepEqual(newClocks([], onTheClock("box", { ...room, type: "Ranks" })).length, 2);
  assert.deepEqual(onTheClock("box", { ...room, completed: true }), []);
  assert.deepEqual(onTheClock("box", { ...room, started: null }), []);
  assert.deepEqual(onTheClock("box", { ...room, type: "Manual" }), []);
});
