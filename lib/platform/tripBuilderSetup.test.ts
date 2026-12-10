import { test } from "node:test";
import assert from "node:assert/strict";
import { validSetup } from "./savedTripSetup.ts";
import { tripBuilderSetupValues } from "./tripBuilderSetup.ts";
import { roundStatsOn } from "./roundStatsSetting.ts";
import { presetById } from "./tripFormatPresets.ts";

const draft = (extra: Record<string, string>) => ({
  tripName: "Bandon 2027", destination: "Bandon, OR", startDate: "2027-10-14", endDate: "2027-10-17", playerCount: "8",
  golfDays: "2", day1Date: "2027-10-14", day1Rounds: "2", day2Date: "2027-10-16", day2Rounds: "1", ...extra,
});

test("not competing → nothing to save", () => {
  assert.equal(tripBuilderSetupValues(draft({ competing: "no" })), null);
  assert.equal(tripBuilderSetupValues(draft({ competing: "" })), null);
});

test("Both (The Maroon Style) saves both competition types and a format per round, keyed like Settings", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", formatPreset: "maroon" }))!;
  assert.equal(validSetup(values), true);
  assert.deepEqual(values.localCompetitionType, presetById("maroon")!.types);
  const formats = values.compFormats as Record<string, { format: string; matchType: string; players: number }>;
  // Day keys count from the trip's first day: Oct 14 = day 0 (2 rounds), Oct 16 = day 2.
  assert.deepEqual(Object.keys(formats).sort(), ["0-0", "0-1", "2-0"]);
  assert.deepEqual([formats["0-0"].format, formats["0-1"].format, formats["2-0"].format], ["Fourball", "Alternate Shot", "Fourball"]);
  assert.equal(formats["0-0"].matchType, "Match Play");
  assert.equal(formats["0-0"].players, 8);
  assert.deepEqual(values.roundsPerDay, { 0: 2, 1: 0, 2: 1, 3: 0 });
  assert.equal(values.dayCount, 4);
  assert.equal(values.playerTotal, 8);
});

test("Individual saves the type only (no team formats)", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", formatPreset: "individual" }))!;
  assert.equal(validSetup(values), true);
  assert.deepEqual(values.localCompetitionType, { individual: "Stroke Play", team: null });
  assert.equal(values.compFormats, undefined);
});

test("team structure picks Pairs", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", formatPreset: "team", teamStructure: "pairs" }))!;
  assert.equal((values.localCompetitionType as { team: string }).team, "Pairs");
});

test("Create Your Own: picked rounds are saved, Decide later rounds are left out", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", formatPreset: "custom", round2Format: "Scramble", round1Format: "" }))!;
  assert.equal(validSetup(values), true);
  const formats = values.compFormats as Record<string, { format: string }>;
  assert.deepEqual(Object.keys(formats), ["0-1"]);
  assert.equal(formats["0-1"].format, "Scramble");
});

test("competing with no format picked still saves the competition type", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", teamStructure: "two-teams" }))!;
  assert.equal(validSetup(values), true);
  assert.equal((values.localCompetitionType as { team: string }).team, "2 Teams");
});

test("app builder (owner 2026-12-08): Individual · Team · Both, each round's own format, and the trip features", () => {
  const both = tripBuilderSetupValues(draft({ competing: "yes", competeType: "both", teamStructure: "two-teams", round1Format: "Singles", round2Format: "Fourball", round3Format: "",
    featurePredict: "off", featureStats: "on", featureHandicaps: "on", featureSkins: "on" }))!;
  assert.equal(validSetup(both), true);
  assert.deepEqual(both.localCompetitionType, { individual: "Stroke Play", team: "2 Teams" });
  const formats = both.compFormats as Record<string, { format: string; scoring: string }>;
  assert.deepEqual(Object.keys(formats).sort(), ["0-0", "0-1"], "Decide later = no format yet");
  assert.deepEqual([formats["0-0"].format, formats["0-1"].format, formats["0-0"].scoring], ["Singles", "Fourball", "Net"]);
  assert.deepEqual(both.predictSettings, { on: false, off: [] });
  assert.equal(both.playerStats, true);
  assert.equal(both.skinsOn, true);
  assert.equal(both.skinsScoring, "Net");

  const team = tripBuilderSetupValues(draft({ competing: "yes", competeType: "team", teamStructure: "pairs", round1Format: "Scramble", featureHandicaps: "off" }))!;
  assert.deepEqual(team.localCompetitionType, { individual: null, team: "Pairs" });
  assert.equal((team.compFormats as Record<string, { scoring: string; matchType: string }>)["0-0"].scoring, "Gross");

  const solo = tripBuilderSetupValues(draft({ competing: "yes", competeType: "individual", round1Format: "Fourball", featurePredict: "on" }))!;
  assert.deepEqual(solo.localCompetitionType, { individual: "Stroke Play", team: null });
  assert.equal(solo.compFormats, undefined, "individual only: no team formats");
  assert.deepEqual(solo.predictSettings, { on: true, off: [] });
});

test("a 100-player trip saves (owner 2026-12-08: the slider goes to 100)", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", competeType: "team", playerCount: "100", round1Format: "Singles" }))!;
  assert.equal(values.playerTotal, 100);
  assert.equal(validSetup(values), true);
});

test("a Counting Scores round from the builder: no matches, the best 4 count, 1 point", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", competeType: "team", round1Format: "Counting Scores", round2Format: "Singles" }))!;
  assert.equal(validSetup(values), true);
  const formats = values.compFormats as Record<string, { format: string; matchType: string; count?: number; pointsPerMatch: number }>;
  assert.deepEqual([formats["0-0"].format, formats["0-0"].matchType, formats["0-0"].count, formats["0-0"].pointsPerMatch], ["Counting Scores", "Stroke Play", 4, 1]);
  assert.equal(formats["0-1"].count, undefined);
});

test("Pairs (owner 2026-12-08): the pairs mode is saved; by score the rounds have no matches", () => {
  const match = tripBuilderSetupValues(draft({ competing: "yes", competeType: "team", teamStructure: "pairs", pairsMode: "match", round1Format: "Fourball" }))!;
  assert.equal(validSetup(match), true);
  assert.deepEqual([match.pairsMode, (match.localCompetitionType as { team: string }).team, (match.compFormats as Record<string, { matchType: string }>)["0-0"].matchType], ["match", "Pairs", "Match Play"]);
  const score = tripBuilderSetupValues(draft({ competing: "yes", competeType: "team", teamStructure: "pairs", pairsMode: "score", round1Format: "Scramble" }))!;
  assert.deepEqual([score.pairsMode, (score.compFormats as Record<string, { matchType: string }>)["0-0"].matchType], ["score", "Stroke Play"]);
  assert.equal(tripBuilderSetupValues(draft({ competing: "yes", competeType: "team", teamStructure: "two-teams", round1Format: "Singles" }))!.pairsMode, undefined);
});

test("Golf step Stats switches (owner 2026-12-09): some rounds off = listed per round; every round off = Player Stats off", () => {
  const some = tripBuilderSetupValues(draft({ competing: "yes", competeType: "individual", round2Stats: "off" }))!;
  assert.equal(validSetup(some), true);
  assert.deepEqual(some.roundStats, { 2: false });
  assert.equal(roundStatsOn(some as Record<string, unknown>, 1), true);
  assert.equal(roundStatsOn(some as Record<string, unknown>, 2), false);
  const count = Object.values((some.roundsPerDay ?? {}) as Record<string, number>).reduce((a, b) => a + b, 0);
  const all = tripBuilderSetupValues(draft({ competing: "yes", competeType: "individual", ...Object.fromEntries(Array.from({ length: count }, (_, i) => [`round${i + 1}Stats`, "off"])) }))!;
  assert.equal(all.playerStats, false);
  assert.equal(all.roundStats, undefined);
  assert.equal(roundStatsOn(all as Record<string, unknown>, 1), false);
});
