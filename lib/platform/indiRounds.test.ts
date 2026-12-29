import { test } from "node:test";
import assert from "node:assert/strict";
import { indiRoundCounts, indiRoundState, indiRoundStateOf } from "./indiRounds.ts";
import { roundCompParts, roundFormatLine } from "./tripTeeSheet.ts";
import { individualBoard } from "./tripResults/individual.ts";
import { DEFAULT_PAR, type RoundRules } from "./tripResults/types.ts";

// Individual comp per round (owner 2026-12-29).
const both = { team: "2 Teams", individual: "Stroke Play" };
const fmt = (format: string) => ({ format, matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross", players: 4 });
const values = (over: Record<string, unknown> = {}) => ({ localCompetitionType: both, compFormats: { "0-0": fmt("Fourball") }, ...over });

test("counts by default; the switch turns one round off", () => {
  assert.equal(indiRoundState(values(), "0-0"), "on");
  assert.equal(indiRoundState(values({ indiRounds: { "0-0": false } }), "0-0"), "off");
  assert.equal(indiRoundCounts(values({ indiRounds: { "0-0": false } }), "1-0"), true, "other rounds untouched");
});

test("a format where you don't play your own ball can't count, whatever the switch says", () => {
  for (const format of ["Alternate Shot", "Chapman", "Scramble", "Shamble"]) {
    assert.equal(indiRoundState(values({ compFormats: { "0-0": fmt(format) }, indiRounds: { "0-0": true } }), "0-0"), "format", format);
  }
  for (const format of ["Singles", "Fourball", "Stroke Play", "Stableford", "Counting Scores"]) {
    assert.equal(indiRoundState(values({ compFormats: { "0-0": fmt(format) } }), "0-0"), "on", format);
  }
});

test("no team comp: a left-over team format doesn't block it; no individual comp: none; round out: out", () => {
  assert.equal(indiRoundState(values({ localCompetitionType: { team: null, individual: "Stableford" }, compFormats: { "0-0": fmt("Scramble") } }), "0-0"), "on");
  assert.equal(indiRoundState(values({ localCompetitionType: { team: "2 Teams", individual: null } }), "0-0"), "none");
  assert.equal(indiRoundState(values({ compRounds: { "0-0": false } }), "0-0"), "out");
  assert.equal(indiRoundStateOf({ hasIndi: true, hasTeam: true, inComp: true, format: "Chapman", switchOn: true }), "format");
});

test("the round's comp parts drop the individual when it doesn't count", () => {
  assert.deepEqual(roundCompParts(values({ indiRounds: { "0-0": false } }), "0-0"), { team: "Fourball", indi: null, out: false });
  assert.deepEqual(roundCompParts(values({ compFormats: { "0-0": fmt("Alternate Shot") } }), "0-0"), { team: "Alternate Shot", indi: null, out: false });
  assert.equal(roundFormatLine({ localCompetitionType: { team: null, individual: "Stroke Play" }, indiRounds: { "0-0": false } }, "0-0"), "Not in the competition");
});

test("the leaderboard ignores a round switched off for the individual", () => {
  const rule = (round: number, over: Partial<RoundRules> = {}): RoundRules => ({ round, inCompetition: true, format: "Fourball", matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross", par: DEFAULT_PAR, ...over });
  const card = (round: number, over: number) => ({ roundNumber: round, groups: [{ players: [{ profileId: "a" }] }],
    entries: DEFAULT_PAR.map((par, i) => ({ scoredProfileId: "a", enteredByProfileId: "a", hole: i + 1, strokes: par + (i < over ? 1 : 0) })) }) as never;
  const board = (rounds: RoundRules[]) => individualBoard({ players: ["a"], rounds, scores: { 1: card(1, 2), 2: card(2, 5) }, strokes: {}, kind: "Stroke Play", liveRound: null })[0];
  assert.deepEqual([board([rule(1), rule(2)]).gross, board([rule(1), rule(2)]).rounds], [7, 2]);
  assert.deepEqual([board([rule(1), rule(2, { inIndividual: false })]).gross, board([rule(1), rule(2, { inIndividual: false })]).rounds], [2, 1]);
});
