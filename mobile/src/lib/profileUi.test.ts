/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { nineHolePairs } from "@/lib/platform/playerRounds";
import { profileDay, roundToPar, roundOrigin, roundsLabel, sheetDifferential, signedHandicap, underScore, ROUND_LETTER } from "./profileUi.ts";

test("dates never slip a day", () => {
  assert.equal(profileDay("2026-11-24"), "Nov 24, 2026");
  assert.equal(profileDay(null), null);
});

test("under the score: differential, 9+9, waiting, not counted", () => {
  assert.equal(underScore({ countsForHandicap: true, differential: 12.3 }, undefined), "12.3");
  assert.equal(underScore({ countsForHandicap: false, differential: null }, "waiting"), "");
  assert.equal(underScore({ countsForHandicap: false, differential: null }, { differential: 14.1 }), "14.1");
  assert.equal(underScore({ countsForHandicap: false, differential: null }, undefined), "");
  assert.equal(underScore({ countsForHandicap: false, differential: null, notCountedReason: "Under appeal" }, undefined), "Under appeal");
  assert.equal(sheetDifferential({ countsForHandicap: true, differential: 12 }, undefined), "12.0");
  assert.equal(sheetDifferential({ countsForHandicap: true, differential: -1.26 }, undefined), "+1.3");
  assert.equal(sheetDifferential({ countsForHandicap: true, differential: 0 }, undefined), "0.0");
  assert.equal(sheetDifferential({ countsForHandicap: false, differential: null }, "waiting"), "—");
});

test("to par, labels and letters", () => {
  assert.equal(roundToPar([{ par: 4, strokes: 5 }, { par: 3, strokes: 3 }]), "+1");
  assert.equal(roundToPar([{ par: 4, strokes: 3 }]), "-1");
  assert.equal(roundToPar([{ par: 4, strokes: 4 }]), "E");
  assert.equal(roundToPar([]), "—");
  assert.equal(roundsLabel(1), "1 round");
  assert.equal(roundsLabel(3), "3 rounds");
  assert.equal(ROUND_LETTER.personal?.letter, "P");
  assert.equal(ROUND_LETTER.history, undefined);
});

test("the shared 9-hole pairing runs in the app", () => {
  assert.equal(nineHolePairs([]).size, 0);
});

test("profile rounds show saved event type, name and format", () => {
  assert.equal(roundOrigin({ source: "trip", sourceLabel: "Pinehurst", format: "Stroke play" }), "Golf trip · Pinehurst · Stroke play");
  assert.equal(roundOrigin({ source: "league", sourceLabel: "Thursday League", format: "Stroke play" }), "League · Thursday League · Stroke play");
  assert.equal(roundOrigin({ source: "tourney", sourceLabel: "Club Championship", format: "Stroke play" }), "Tourney · Club Championship · Stroke play");
  assert.equal(roundOrigin({ source: "personal", format: "Skins" }), "Play · Skins");
});

test("handicap index: better than scratch is +, above scratch has no sign", () => {
  assert.equal(signedHandicap(-1.26), "+1.3");
  assert.equal(signedHandicap(8.4), "8.4");
  assert.equal(signedHandicap(0), "0.0");
  assert.equal(signedHandicap(null), "—");
  assert.equal(underScore({ countsForHandicap: true, differential: -2 }, undefined), "+2.0");
});

test("roundOrigin ends with the score type when the round has one", () => {
  assert.equal(roundOrigin({ source: "personal", format: "Stroke Play", scoreType: "home" }), "Play · Stroke Play · Home");
  assert.equal(roundOrigin({ source: "personal", format: "Stroke Play", scoreType: "competition" }), "Play · Stroke Play · Competition");
});
