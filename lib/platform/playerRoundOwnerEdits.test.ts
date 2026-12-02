import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlayerRound, holesFromCard, type PlayerRoundInput } from "./playerRounds.ts";
import { ownerCanChange, ownerCanEditStrokes, withEditedStrokes } from "./playerRoundOwnerEdits.ts";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const card = { strokes: PAR.map((p) => p + 1), putts: PAR.map(() => 2), fairways: PAR.map(() => null), greens: PAR.map(() => null) };
const round = (extra: Partial<PlayerRoundInput> = {}) => buildPlayerRound({
  id: "personal:p1", profileId: "cade", source: "personal", personalRoundId: "p1", datePlayed: "2026-11-30",
  course: { ref: "c1", name: "Pebble", place: "CA" }, tee: { name: "Blue", rating: 72, slope: 113 }, holesPlayed: 18, format: "Stroke Play",
  holes: holesFromCard(card, PAR), enteredBy: "player", ...extra,
});

test("only Play / Import rounds can be changed; totals-only can be deleted but not edited", () => {
  assert.equal(ownerCanChange(round()), true);
  for (const source of ["trip", "tournament", "tourney", "league", "history", "legacy"] as const) assert.equal(ownerCanChange(round({ source })), false, source);
  assert.equal(ownerCanEditStrokes(round({ holes: [], total: 85 })), false);
  assert.equal(ownerCanEditStrokes(round()), true);
});

test("new strokes recompute total and differential, and keep everything else", () => {
  const before = round();
  const strokes = PAR.map((p) => p); // even par
  const after = withEditedStrokes(before, strokes);
  assert.equal(after.total, 72);
  assert.equal(after.countsForHandicap, true);
  assert.equal(after.differential, 0);
  assert.deepEqual(after.holes.map((h) => h.putts), before.holes.map((h) => h.putts), "stats kept");
  assert.equal(after.id, before.id);
  assert.equal(after.personalRoundId, "p1");
});

test("bad edits are refused", () => {
  assert.throws(() => withEditedStrokes(round({ source: "trip" }), PAR), /Play rounds/);
  assert.throws(() => withEditedStrokes(round(), PAR.slice(1)), /every hole/);
  assert.throws(() => withEditedStrokes(round(), PAR.map((p, i) => i ? p : 0)), /1–20/);
  assert.throws(() => withEditedStrokes(round({ holes: [], total: 85 }), []), /total only/);
});
