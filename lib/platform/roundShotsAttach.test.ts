import assert from "node:assert/strict";
import test from "node:test";
import { attachShots } from "./roundShotsApi";
import { playerRoundsFromJson } from "./playerRoundsRows";
import type { HoleShots } from "./golfGps/shots/model";
import type { PlayerRoundHole } from "./playerRounds";

const card = (): PlayerRoundHole[] => [
  { number: 1, par: 4, strokes: 4, putts: 2, fairway: "center", green: "center" },
  { number: 2, par: 3, strokes: 3, putts: 2, fairway: null, green: "left" },
  { number: 3, par: 5, strokes: 6, putts: 2, fairway: "right", green: "down", penalties: { fairway: true, green: false } },
];
const shotsFor = (hole: number, over: Partial<HoleShots> = {}): HoleShots => ({
  hole, tee: { lat: 33.8, lng: -116.4 }, pin: { lat: 33.802, lng: -116.402 },
  // Four strokes: hole 1's score on the card.
  shots: [
    { end: { lat: 33.8005, lng: -116.4005 }, lie: "fairway" }, { end: { lat: 33.801, lng: -116.401 }, lie: "rough" },
    { end: { lat: 33.8019, lng: -116.4019 }, lie: "green" }, { end: { lat: 33.802, lng: -116.402 }, lie: "green", holed: true },
  ],
  ending: "holed", ...over,
});

test("a hole with saved shots gets them; a hole with none is unchanged", () => {
  const holes = card();
  const out = attachShots(holes, [shotsFor(1)]);
  assert.deepEqual(out[0], { ...holes[0], shots: shotsFor(1) });
  assert.deepEqual(out[1], holes[1]);
  assert.equal("shots" in out[1], false, "no shots key on a hole with none");
  assert.deepEqual(out[2], holes[2]);
  assert.equal("shots" in holes[0], false, "the card passed in is not changed");
});

test("shots marked manual are still attached", () => {
  const out = attachShots(card(), [shotsFor(2, { manual: true })]);
  assert.deepEqual(out[1].shots, shotsFor(2, { manual: true }));
});

test("a holed hole whose shots add up to the card's score is attached unchanged", () => {
  const out = attachShots(card(), [shotsFor(1)]);
  assert.deepEqual(out[0].shots, shotsFor(1));
  assert.equal(out[0].shots?.manual, undefined);
});

test("shots that don't add up to the card's score are attached as manual", () => {
  const out = attachShots(card(), [shotsFor(2), shotsFor(3, { shots: [...shotsFor(3).shots.slice(0, 3), { end: null, lie: null, penalty: 1, replay: true }, shotsFor(3).shots[3]] })]);
  assert.deepEqual(out[1].shots, shotsFor(2, { manual: true }), "4 shots on a hole scored 3");
  assert.equal(out[2].shots?.manual, undefined, "5 shots plus a penalty stroke on a hole scored 6");
});

test("an unfinished hole (no ending) is attached as manual, even when the count matches", () => {
  const out = attachShots(card(), [shotsFor(1, { ending: null })]);
  assert.deepEqual(out[0].shots, shotsFor(1, { ending: null, manual: true }));
});

test("a picked-up hole compares its typed score with the card", () => {
  const picked = (typedStrokes: number) => shotsFor(1, { ending: "picked_up", shots: shotsFor(1).shots.slice(0, 2), typedStrokes });
  assert.deepEqual(attachShots(card(), [picked(4)])[0].shots, picked(4), "typed 4 on a 4: unchanged");
  assert.deepEqual(attachShots(card(), [picked(5)])[0].shots, { ...picked(5), manual: true }, "typed 5 on a 4: manual");
});

test("already-manual shots stay manual, matching or not", () => {
  assert.deepEqual(attachShots(card(), [shotsFor(1, { manual: true })])[0].shots, shotsFor(1, { manual: true }));
});

test("shots for a hole not on the card are ignored", () => {
  const out = attachShots(card(), [shotsFor(9), shotsFor(3)]);
  assert.deepEqual(out.map((h) => h.shots?.hole ?? null), [null, null, 3]);
  assert.equal(out.length, 3);
});

/** A saved round's row as save_player_round / player_round_json answer it. */
const row = (holes: unknown[]) => ({
  sourceKey: "r1", profileId: "p1", source: "personal", datePlayed: "2026-12-19", course: { ref: null, name: "Indian Wells", place: "" },
  tee: null, holesPlayed: 9, format: "stroke", holes, total: 13, countsForHandicap: false, notCountedReason: null, differential: null, enteredBy: "player",
});

test("a saved round read back keeps valid shots and drops invalid ones", () => {
  const [base1, base2, base3] = card();
  const [round] = playerRoundsFromJson([row([
    { ...base1, shots: shotsFor(1) },
    { ...base2, shots: { ...shotsFor(2), shots: "not a list" } },
    { ...base3, shots: shotsFor(7) },
  ])]);
  assert.ok(round);
  assert.deepEqual(round.holes[0], { ...base1, shots: shotsFor(1) });
  assert.deepEqual(round.holes[1], base2, "invalid shots dropped, the hole kept");
  assert.deepEqual(round.holes[2], base3, "shots for another hole number dropped");
});

test("a saved round without shots reads back exactly as before", () => {
  const [round] = playerRoundsFromJson([row(card())]);
  assert.deepEqual(round.holes, card());
});
