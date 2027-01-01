import assert from "node:assert/strict";
import { test } from "node:test";
import { tvHoles, tvRound } from "./tvRound.ts";
import { PIN, TEE, at } from "./golfGps/shots/fixtures.ts";

const r = (number: number, started: boolean, date: string) => ({ number, started, date }), day1 = "2027-01-06", day2 = "2027-01-07";
const pick = (rounds: ReturnType<typeof r>[], today: string) => { const p = tvRound(rounds, today); return p && [p.round.number, p.before]; };
test("which round the TV is on", () => {
  assert.equal(tvRound([], day1), null);
  assert.deepEqual(pick([r(1, false, day1), r(2, false, day2)], "2026-12-31"), [1, true], "before the trip: the first round's holes");
  assert.deepEqual(pick([r(1, true, day1), r(2, false, day1)], day1), [1, false], "same day: the round just played stays up");
  assert.deepEqual(pick([r(1, true, day1), r(2, false, day2)], day1), [1, false], "that evening");
  assert.deepEqual(pick([r(1, true, day1), r(2, false, day2)], day2), [2, true], "next morning");
  assert.deepEqual(pick([r(1, true, day1), r(2, true, day2)], day2), [2, false]);
});
test("only finished holes past the wait, by people on the trip, as plotted; nothing private", () => {
  const hole = (n: number, more = {}) => ({ hole: n, tee: TEE, pin: PIN, ending: "holed", shots: [{ end: at(200, 0), lie: "fairway" }, { end: PIN, lie: "green", holed: true }], ...more });
  const who = { player: "p1", name: "Ann" }, row = (n: number, updatedAt = "2027-01-06T10:00:00Z", more = {}) => ({ hole: n, shots: hole(n, more), updatedAt });
  const holes = tvHoles([{ who, row: row(1) }, { who, row: row(2, "2027-01-06T11:00:00Z") }, { who: null, row: row(3) }, { who, row: row(4, undefined, { manual: true }) }, { who, row: row(5, undefined, { ending: "picked_up" }) }],
    Array(18).fill(4), Date.parse("2027-01-06T10:30:00Z"));
  assert.deepEqual(holes.map((h) => h.hole), [1]);
  assert.deepEqual(Object.keys(holes[0]).sort(), ["hole", "name", "par", "pin", "player", "shots", "tee"]);
});
