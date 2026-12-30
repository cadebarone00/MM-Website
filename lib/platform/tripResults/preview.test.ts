import assert from "node:assert/strict";
import { test } from "node:test";
import { GOLF_MATCH_PREVIEW } from "../golfTripPreviewFixture.ts";
import { rankLeaderboard } from "../golfLeaderboardOrder.ts";
import { tripResults, type ResultsInput } from "./index.ts";
import { engineTeamStrokes, liveProjected, teamStrokesLabel, tripResultsPreview } from "./preview.ts";
import { toParLabel } from "../teamWin.ts";
import { card, rules } from "./fixtures.test-helpers.ts";
import { DEFAULT_PAR } from "./types.ts";

const par = DEFAULT_PAR;
const holes = (delta: number, n = 18) => par.slice(0, n).map(p => p + delta);
const people = new Map([["a", { name: "Ann", avatarUrl: null, username: "ann" }], ["b", { name: "Bo", avatarUrl: null, username: null }], ["c", { name: "Cy", avatarUrl: null, username: null }]]);
const input = (over: Partial<ResultsInput> = {}): ResultsInput => ({ players: ["a", "b", "c"], teams: [["a"], ["b", "c"]], rounds: [rules()], matches: {}, scores: {}, strokes: {}, teamWin: { by: "points", count: 1 }, individual: null, liveRound: null, ...over });
type Side = { golfers: { name: string; thru: string }[]; thru?: string };

test("preview: matches become GolfMatchPairing with round, gross/net standings, result on final, golfers' thru", () => {
  const r = tripResults(input({ matches: { 1: [{ a: ["a"], b: ["b"] }] }, scores: { 1: card(1, { a: holes(-1), b: holes(0) }) } }));
  const p = tripResultsPreview(GOLF_MATCH_PREVIEW, r, people);
  assert.equal(p.matches.length, 1);
  const m = p.matches[0];
  assert.equal(m.round, 1);
  assert.deepEqual(m.gross, { leader: "left", up: 10 });
  assert.equal(m.net, null);
  assert.equal(m.result, "10&8");
  assert.equal((m.left as Side).golfers[0].name, "Ann");
  assert.equal((m.right as Side).golfers[0].thru, "Thru 10");
  assert.equal(p.teamResult?.won?.[0], 1);
  assert.equal(p.course, GOLF_MATCH_PREVIEW.course, "base fields are kept");

  const live = tripResultsPreview(GOLF_MATCH_PREVIEW, tripResults(input({ matches: { 1: [{ a: ["a"], b: ["b"] }] }, scores: { 1: card(1, { a: holes(0, 4), b: holes(0, 4) }) } })), people);
  assert.equal(live.matches[0].result, undefined);
  assert.deepEqual(live.matches[0].gross, { leader: null, up: 0 });
  assert.equal((live.matches[0].left as Side).thru, "Thru 4");
});

test("liveProjected: only while a match is live and projected differs from won", () => {
  const ab = { 1: [{ a: ["a"], b: ["b"] }] };
  const make = (cards: Record<string, (number | null)[]>) => tripResultsPreview(GOLF_MATCH_PREVIEW, tripResults(input({ matches: ab, scores: { 1: card(1, cards) } })), people);
  assert.deepEqual(liveProjected(make({ a: holes(-1, 4), b: holes(0, 4) })), [1, 0], "a is up and live");
  assert.equal(liveProjected(make({ a: holes(-1), b: holes(0) })), null, "final: nothing projected beyond won");
  assert.equal(liveProjected(make({ a: [], b: [] })), null, "not started");
});

test("preview: sit-outs come across and a not-started match has no standing", () => {
  const r = tripResults(input({ matches: { 1: [{ a: ["a"], b: ["b"] }] }, scores: { 1: card(1, { a: [], b: [] }) } }));
  const p = tripResultsPreview(GOLF_MATCH_PREVIEW, r, people);
  assert.equal(p.matches[0].gross, null);
  assert.deepEqual(p.sitOuts, [{ round: 1, team: 1, ids: ["c"] }]);
});

test("preview: leaderboard rows use toParLabel ('E', '−3', '+2'), Not in Contention rows last with inContention false", () => {
  const rs = [rules({ format: "Stroke Play", matchType: "Stroke Play" })];
  const scores = { 1: card(1, { a: holes(0).map((s, i) => s - (i < 3 ? 1 : 0)), b: holes(0).map((s, i) => s + (i < 2 ? 1 : 0)), c: holes(0) }) };
  const r = tripResults(input({ rounds: rs, scores, individual: "Stroke Play", liveRound: 1 }));
  const p = tripResultsPreview(GOLF_MATCH_PREVIEW, r, people);
  assert.deepEqual(p.leaderboard.map(e => [e.golfer.name, e.total, e.inContention]), [["Ann", "−3", true], ["Cy", "E", true], ["Bo", "+2", true]]);
  assert.deepEqual(rankLeaderboard(p.leaderboard).map(e => e.position), ["1", "2", "3"], "ranking understands the minus sign");

  // Cy misses the round (groups exist and Cy is in none): Not in Contention, last.
  const missing = { 1: { ...scores[1], groups: scores[1].groups.map(g => ({ ...g, players: g.players.filter(x => x.profileId !== "c") })) } };
  const q = tripResultsPreview(GOLF_MATCH_PREVIEW, tripResults(input({ rounds: rs, scores: missing, individual: "Stroke Play" })), people);
  const last = q.leaderboard[q.leaderboard.length - 1];
  assert.equal(last.golfer.name, "Cy");
  assert.equal(last.inContention, false);
  assert.ok(q.leaderboard.slice(0, -1).every(e => e.inContention));
});

test("Best Players: the team box shows the engine's totals (E, not 0) with BEST N from the engine's count", () => {
  const win = { by: "players" as const, count: 4 };
  const r = tripResults(input({ teamWin: win, scores: { 1: card(1, { a: holes(0), b: holes(1), c: holes(-1) }) } }));
  const shown = engineTeamStrokes(tripResultsPreview(GOLF_MATCH_PREVIEW, r, people), win)!;
  assert.deepEqual(shown.total, [0, -18]);
  assert.equal(toParLabel(shown.total[0]), "E");
  assert.equal(teamStrokesLabel(shown), "BEST 1", "the engine counts at most the smaller team's size");
  assert.equal(teamStrokesLabel({ win: { by: "counting", count: 3 }, total: [null, null] }), "BEST 3");
  assert.equal(teamStrokesLabel({ win: { by: "strokes", count: 3 }, total: [null, null] }), "STROKES");
  assert.equal(engineTeamStrokes(tripResultsPreview(GOLF_MATCH_PREVIEW, tripResults(input()), people), win), null, "points trip: no strokes");
});

test("preview: a leaderboard row keeps the starting hole from the base row (THRU mark)", () => {
  const base = { ...GOLF_MATCH_PREVIEW, leaderboard: [{ ...GOLF_MATCH_PREVIEW.leaderboard[0], golfer: { ...GOLF_MATCH_PREVIEW.leaderboard[0].golfer, name: "Ann" }, startHole: 10 }] };
  const r = tripResults(input({ individual: "Stroke Play", liveRound: 1, scores: { 1: card(1, { a: holes(0, 3), b: holes(0, 3), c: holes(0, 3) }) } }));
  const p = tripResultsPreview(base, r, people);
  assert.equal(p.leaderboard.find(row => row.golfer.name === "Ann")?.startHole, 10);
  assert.equal(p.leaderboard.find(row => row.golfer.name === "Bo")?.startHole, undefined);
});
