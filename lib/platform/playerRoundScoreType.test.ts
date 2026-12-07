import assert from "node:assert/strict";
import test from "node:test";
import { importedRound, type ImportRoundInput } from "./importRound.ts";
import { scoreTypeFrom, type PlayerRound } from "./playerRounds.ts";
import { playerRoundPayload, playerRoundsFromJson, profileHistoryFromJson } from "./playerRoundsRows.ts";

/** Round Setup Phase 2 (owner 2026-12-06): Home / Away / Competition saved on Play and Import rounds. */
const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4];
const importInput = (part: Partial<ImportRoundInput> = {}): ImportRoundInput => ({
  importId: "abc123", datePlayed: "2026-11-28", course: { ref: "c1", name: "Eagle Pointe", place: "TX", par: PAR },
  tee: { name: "Blue", rating: 71.2, slope: 125 }, holes: "18", nines: [42, 40], ...part,
});

test("only home / away / competition are score types", () => {
  assert.equal(scoreTypeFrom("home"), "home");
  assert.equal(scoreTypeFrom("away"), "away");
  assert.equal(scoreTypeFrom("competition"), "competition");
  for (const bad of ["Home", "tournament", "", null, undefined, 3, {}]) assert.equal(scoreTypeFrom(bad), null);
});

test("Import Round keeps the score type; a bad one is dropped, none = none", () => {
  assert.equal(importedRound("p1", importInput({ scoreType: "away" }), "2026-11-30").scoreType, "away");
  assert.equal(importedRound("p1", importInput({ scoreType: "tournament" as never }), "2026-11-30").scoreType, undefined);
  assert.equal("scoreType" in importedRound("p1", importInput(), "2026-11-30"), false);
});

test("the save payload carries it (null when none) and rows read back keep it", () => {
  const round = importedRound("p1", importInput({ scoreType: "competition" }), "2026-11-30");
  assert.equal(playerRoundPayload(round, null).scoreType, "competition");
  const plain: PlayerRound = importedRound("p1", importInput(), "2026-11-30");
  assert.equal(playerRoundPayload(plain, null).scoreType, null);

  const row = { ...playerRoundPayload(round, null), profileId: "p1" };
  assert.equal(playerRoundsFromJson([row])[0].scoreType, "competition");
  assert.equal(profileHistoryFromJson([row])[0].scoreType, "competition");
  // Older rows (before supabase/player_round_score_type.sql) and junk values: no score type.
  assert.equal(playerRoundsFromJson([{ ...row, scoreType: undefined }])[0].scoreType, undefined);
  assert.equal(playerRoundsFromJson([{ ...row, scoreType: "practice" }])[0].scoreType, undefined);
});
