import { test } from "node:test";
import assert from "node:assert/strict";
import type { SetupBasis } from "./savedTripSetup.ts";
import { defaultRoundComp } from "./roundCompetition.ts";
import { teamWinOf } from "./teamWin.ts";
import { sideGameOnRound } from "./tripSideGames.ts";
import { roundSaveDefaults, roundSavePatch, type RoundSaveInput } from "./tripRoundSave.ts";

/** One round's value in a per-round setting of a patch. */
const slot = (patch: Record<string, unknown>, field: string, key: string) => (patch[field] as Record<string, unknown>)[key];

// A 3-day trip: one round on day 0, none on days 1 and 2. Ryder Cup team competition.
const basis: SetupBasis = { startDate: "2027-02-04", endDate: "2027-02-06", rounds: [] };
const values: Record<string, unknown> = { roundsPerDay: { 0: 1, 1: 0, 2: 0 }, localCompetitionType: { team: "Ryder Cup", individual: null } };

/** A round to save, with the app's starting settings; `over` changes any of it. */
const input = (latest: Record<string, unknown>, over: Partial<RoundSaveInput> = {}): RoundSaveInput => ({
  key: null, day: 1, course: { ref: "123", name: "Indian Wells", place: "Indian Wells, CA", par: 72 }, tee: "Blue",
  teeTimes: ["13:00"], startHole: 1, competitive: true, players: 12, ...roundSaveDefaults(latest, over.key ?? null, 12), ...over,
});

test("a new round lands in the day's next slot with the app's starting settings", () => {
  const d = roundSaveDefaults(values, null, 12);
  // inIndi: "Counts for Individual" starts on (owner 2026-12-29).
  assert.deepEqual(d, { inIndi: true, comp: defaultRoundComp(12), inComp: true, skins: false, drive: sideGameOnRound(values, "drive", null), pin: sideGameOnRound(values, "pin", null) });
  const out = roundSavePatch(values, basis, { key: null, day: 1, course: { ref: "123", name: " Indian Wells ", place: "Indian Wells, CA", par: 72 }, tee: "Blue", teeFacts: { rating: 71, slope: 128 }, teeTimes: ["13:00"], startHole: 10, competitive: true, players: 12, ...d })!;
  assert.equal(out.key, "1-0");
  assert.deepEqual(out.patch.roundsPerDay, { 0: 1, 1: 1, 2: 0 });
  assert.deepEqual(slot(out.patch, "pickedCourses", "1-0"), { ref: "123", name: "Indian Wells", place: "Indian Wells, CA", par: 72, settings: { tees: "Blue" } });
  assert.deepEqual(slot(out.patch, "roundTees", "1-0"), { tee: "Blue", perHole: false, holeTees: {}, rating: 71, slope: 128 });
  // Yardage looked up with the tee is saved too (owner 2026-12-23).
  const withYards = roundSavePatch(values, basis, input(values, { teeFacts: { rating: 71, slope: 128, yards: 6750 } }));
  assert.equal((slot(withYards!.patch, "roundTees", "1-0") as { yards?: number }).yards, 6750);
  assert.deepEqual(slot(out.patch, "teeTimes", "1-0"), ["13:00"]);
  assert.equal(slot(out.patch, "roundStartHoles", "1-0"), 10);
  assert.deepEqual(slot(out.patch, "compFormats", "1-0"), defaultRoundComp(12));
  assert.equal(slot(out.patch, "compRounds", "1-0"), true);
  assert.equal(slot(out.patch, "skinsRounds", "1-0"), false);
});

test("a full day returns null", () => {
  const full = { ...values, roundsPerDay: { 0: 2, 1: 0, 2: 0 } };
  assert.equal(roundSavePatch(full, basis, input(full, { key: null, day: 0 })), null);
});

test("moving an existing round to a day that is already full returns null", () => {
  const full = { ...values, roundsPerDay: { 0: 1, 1: 2, 2: 0 } };
  assert.equal(roundSavePatch(full, basis, input(full, { key: "0-0", day: 1 })), null);
});

test("team competition: a round taken out of the competition loses its saved format", () => {
  const latest = { ...values, compFormats: { "0-0": defaultRoundComp(12) }, compRounds: { "0-0": true } };
  const out = roundSavePatch(latest, basis, input(latest, { key: "0-0", day: 0, inComp: false }))!;
  assert.equal(out.key, "0-0");
  assert.equal("0-0" in (out.patch.compFormats as Record<string, unknown>), false);
  assert.equal(slot(out.patch, "compRounds", "0-0"), false);
  // The values it was built from are left as they were.
  assert.deepEqual(latest.compFormats, { "0-0": defaultRoundComp(12) });
});

test("changing the day moves the round and carries its settings", () => {
  const latest = { ...values, teeTimes: { "0-0": ["08:00"] }, roundNotes: { "0-0": "Bring rain gear" } };
  const out = roundSavePatch(latest, basis, input(latest, { key: "0-0", day: 2, teeTimes: ["08:00"] }))!;
  assert.equal(out.key, "2-0");
  assert.deepEqual(out.patch.roundsPerDay, { 0: 0, 1: 0, 2: 1 });
  assert.deepEqual(out.patch.teeTimes, { "2-0": ["08:00"] });
  assert.deepEqual(out.patch.roundNotes, { "2-0": "Bring rain gear" });
});

test("a course with no tee saves tee null and no settings.tees, and keeps no rating", () => {
  const latest = { ...values, roundTees: { "0-0": { tee: "White", rating: 68.9, slope: 121 } } };
  const out = roundSavePatch(latest, basis, input(latest, { key: "0-0", day: 0, tee: null, teeFacts: { rating: 70, slope: 125 } }))!;
  assert.equal(out.key, "0-0");
  assert.deepEqual(slot(out.patch, "pickedCourses", "0-0"), { ref: "123", name: "Indian Wells", place: "Indian Wells, CA", par: 72 });
  assert.deepEqual(slot(out.patch, "roundTees", "0-0"), { tee: null, perHole: false, holeTees: {} });
});

test("same tee, nothing looked up: rating and slope are kept from before", () => {
  const latest = { ...values, roundTees: { "0-0": { tee: "White", rating: 68.9, slope: 121 } } };
  const out = roundSavePatch(latest, basis, input(latest, { key: "0-0", day: 0, tee: "White" }))!;
  assert.deepEqual(slot(out.patch, "roundTees", "0-0"), { tee: "White", perHole: false, holeTees: {}, rating: 68.9, slope: 121 });
  // A different tee with nothing looked up keeps no rating.
  const other = roundSavePatch(latest, basis, input(latest, { key: "0-0", day: 0, tee: "Blue" }))!;
  assert.deepEqual(slot(other.patch, "roundTees", "0-0"), { tee: "Blue", perHole: false, holeTees: {} });
});

test("a hand-typed course (ref null) saves only its name", () => {
  const out = roundSavePatch(values, basis, input(values, { course: { ref: null, name: "  Muni ", place: "", par: null }, tee: null }))!;
  assert.deepEqual(slot(out.patch, "pickedCourses", out.key), { name: "Muni" });
});

test("turning skins on for the first time switches every other round off", () => {
  const latest = { ...values, roundsPerDay: { 0: 1, 1: 1, 2: 0 } };
  const out = roundSavePatch(latest, basis, input(latest, { key: null, day: 2, skins: true }))!;
  assert.equal(out.key, "2-0");
  assert.equal(out.patch.skinsOn, true);
  assert.deepEqual(out.patch.skinsRounds, { "0-0": false, "1-0": false, "2-0": true });
  // Skins already on: only this round's switch is written, the others are left as they were.
  const on = { ...latest, skinsOn: true, skinsRounds: { "0-0": true } };
  const again = roundSavePatch(on, basis, input(on, { key: null, day: 2, skins: true }))!;
  assert.equal(again.patch.skinsOn, undefined);
  assert.deepEqual(again.patch.skinsRounds, { "0-0": true, "2-0": true });
});

test("won on strokes: a team-ball format becomes Singles stroke play", () => {
  const latest = { ...values, teamWinBy: "strokes" };
  assert.notEqual(teamWinOf(latest).by, "points");
  const comp = { ...defaultRoundComp(12), format: "Scramble" as const };
  const out = roundSavePatch(latest, basis, input(latest, { comp }))!;
  const saved = slot(out.patch, "compFormats", out.key) as { format: string; matchType: string };
  assert.equal(saved.format, "Singles");
  assert.equal(saved.matchType, "Stroke Play");
  // Won on points: the Scramble stays as picked.
  const points = roundSavePatch(values, basis, input(values, { comp }))!;
  assert.deepEqual(slot(points.patch, "compFormats", points.key), comp);
});

test("no team competition but competitive: only the format is written over the saved or default comp", () => {
  const individual = { ...values, localCompetitionType: { team: null, individual: "Stroke Play" }, compFormats: { "0-0": { ...defaultRoundComp(8), pointsPerMatch: 3 } } };
  const comp = { ...defaultRoundComp(12), pointsPerMatch: 5, format: "Fourball" as const };
  const saved = roundSavePatch(individual, basis, input(individual, { key: "0-0", day: 0, comp, inComp: false }))!;
  assert.deepEqual(slot(saved.patch, "compFormats", "0-0"), { ...defaultRoundComp(8), pointsPerMatch: 3, format: "Fourball" });
  assert.equal(saved.patch.compRounds, undefined);
  const fresh = roundSavePatch(individual, basis, input(individual, { key: null, day: 1, comp }))!;
  assert.deepEqual(slot(fresh.patch, "compFormats", "1-0"), { ...defaultRoundComp(12), format: "Fourball" });
  // Not competitive: no competition settings at all.
  const casual = roundSavePatch(individual, basis, input(individual, { key: null, day: 1, comp, competitive: false }))!;
  assert.equal(casual.patch.compFormats, undefined);
  assert.equal(casual.patch.compRounds, undefined);
});
