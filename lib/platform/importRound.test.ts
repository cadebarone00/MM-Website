import { test } from "node:test";
import assert from "node:assert/strict";
import { importedRound, type ImportRoundInput } from "./importRound.ts";
import { nineHolePairs } from "./playerRounds.ts";

const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4];
const base = (part: Partial<ImportRoundInput> = {}): ImportRoundInput => ({
  importId: "abc123", datePlayed: "2026-11-28", course: { ref: "c1", name: "Eagle Pointe", place: "TX", par: PAR },
  tee: { name: "Blue", rating: 71.2, slope: 125 }, holes: "18", nines: [42, 40], ...part,
});
const TODAY = "2026-11-30";

test("18 holes by totals: front + back = the total, and it counts for handicap", () => {
  const r = importedRound("p1", base(), TODAY);
  assert.equal(r.total, 82);
  assert.deepEqual(r.holes, []);
  assert.equal(r.countsForHandicap, true);
  assert.equal(r.differential, Math.round(((82 - 71.2) * 113 / 125) * 10) / 10);
  assert.equal(r.source, "personal");
  assert.equal(r.format, "Stroke Play");
  assert.equal(r.id, "personal:p1:import:abc123");
});

test("hole by hole: each hole saved with its par", () => {
  const strokes = PAR.map((p) => p + 1);
  const r = importedRound("p1", base({ nines: undefined, strokes }), TODAY);
  assert.equal(r.holes.length, 18);
  assert.equal(r.holes[4].par, 5);
  assert.equal(r.total, 88);
  assert.equal(r.countsForHandicap, true);
});

test("back 9 by hole numbers 10–18; two total-only 9s pair up for handicap", () => {
  const back = importedRound("p1", base({ holes: "back", nines: undefined, strokes: PAR.slice(9) }), TODAY);
  assert.equal(back.holes[0].number, 10);
  assert.equal(back.holesPlayed, 9);
  const a = importedRound("p1", base({ importId: "nine-a", holes: "front", nines: [44] }), TODAY);
  const b = importedRound("p1", base({ importId: "nine-b", holes: "front", nines: [41], datePlayed: "2026-11-29" }), TODAY);
  const pairs = nineHolePairs([a, b]);
  assert.notEqual(pairs.get(a.id), "waiting");
});

test("bad input: a short card, a future date, a silly total", () => {
  assert.throws(() => importedRound("p1", base({ nines: undefined, strokes: [4, 4] }), TODAY), /every hole/);
  assert.throws(() => importedRound("p1", base({ datePlayed: "2026-12-05" }), TODAY), /hasn't happened/);
  assert.throws(() => importedRound("p1", base({ nines: [5, 40] }), TODAY), /front and back/);
  assert.throws(() => importedRound("p1", base({ nines: [40] }), TODAY), /front and back/);
  assert.throws(() => importedRound("p1", base({ course: { ref: "c1", name: "", place: "", par: PAR } }), TODAY), /course/);
});

test("no rating on the tee: saved, not counted", () => {
  const r = importedRound("p1", base({ tee: { name: "Red", rating: null, slope: null } }), TODAY);
  assert.equal(r.countsForHandicap, false);
});

test("a tee with a bad rating or slope (e.g. 0 from course data) saves without them and doesn't count", () => {
  const r = importedRound("p1", base({ tee: { name: "Gold", rating: 0, slope: 0 } }), TODAY);
  assert.deepEqual(r.tee, { name: "Gold", rating: null, slope: null });
  assert.equal(r.countsForHandicap, false);
  assert.equal(importedRound("p1", base({ tee: { name: " ", rating: 70, slope: 120 } }), TODAY).tee, null);
});
