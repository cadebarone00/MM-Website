import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleLiveLeague, sampleLiveTournament, sampleLiveTrip } from "../dev/sampleLive.ts";
import { buildLiveRound, type LiveRoundInput } from "./liveRounds.ts";
import { compareStats, eventPreview, leaguePreview, liveStatsRound, profileCard, savedRoundAsLive, soloPreview } from "./liveRoundProfile.ts";
import { sampleProfileRounds } from "../dev/sampleProfileRounds.ts";

const PAR = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
function round(name: string, username: string | null = null, scores = [5, 4, 3, 4]) {
  const input: LiveRoundInput = {
    kind: "play", sourceId: "r1", player: { profileId: "p", name, username, photoUrl: null }, course: "Pebble Beach", tee: null,
    order: Array.from({ length: 18 }, (_, i) => i + 1), par: PAR, yards: null,
    scores: scores.map((strokes, i) => ({ hole: i + 1, strokes })), tracked: { putts: false, fairways: false, greens: false },
    startedAt: "2026-12-07T15:00:00Z", finishedAt: null, event: null,
  };
  return buildLiveRound(input);
}

test("solo: one round, the live round's own scores, no position", () => {
  const card = profileCard(round("Cade Barone"), null);
  assert.equal(card.solo, true);
  assert.equal(card.match.roundCount, 1);
  assert.deepEqual(card.holes.slice(0, 5), [5, 4, 3, 4, null]);
  assert.deepEqual(card.snapshot, { position: "—", total: "E", roundScore: "E", thru: "4" }); // 5,4,3,4 on 4,4,3,5
  assert.equal(soloPreview(round("A", null, [])).leaderboard[0].total, "—");
});

test("event: the player's row from the event (every round), with their place", () => {
  for (const view of [sampleLiveTrip(), sampleLiveTournament()]) {
    const match = eventPreview(view, "2026-12-07");
    assert.ok(match, view.kind);
    const first = match.leaderboard.find((r) => r.holes.some((h) => h !== null))!;
    const card = profileCard(round(first.golfer.name), match);
    assert.equal(card.solo, false, view.kind);
    assert.equal(card.name, first.golfer.name);
    assert.deepEqual(card.holes, first.holes);
    assert.notEqual(card.snapshot.position, "—", view.kind);
  }
});

test("league: its own preview (one round), and the event card finds the player", () => {
  const view = sampleLiveLeague();
  assert.equal(view.kind, "league");
  if (view.kind !== "league") return;
  const match = leaguePreview(view.league);
  assert.equal(match.roundCount, 1);
  assert.equal(match.leaderboard.length, view.league.players.length);
  const someone = match.leaderboard.find((r) => r.holes.some((h) => h !== null))!;
  assert.equal(profileCard(round(someone.golfer.name), match).solo, false);
});

test("trip rows with no running total get one from their holes (so positions work)", () => {
  const match = eventPreview(sampleLiveTrip(), "2026-12-07")!;
  const cade = match.leaderboard.find((r) => r.golfer.name === "Cade Barone")!;
  const card = profileCard(round("Cade Barone"), match);
  const toPar = cade.holes.reduce<number>((t, s, i) => t + (s === null ? 0 : s - match.par[i]), 0);
  assert.equal(card.snapshot.total, toPar === 0 ? "E" : toPar > 0 ? `+${toPar}` : String(toPar));
  assert.match(card.snapshot.position, /^T?\d+$/);
});

test("a player not in the event (or no event) falls back to the solo card", () => {
  const match = eventPreview(sampleLiveTrip(), "2026-12-07");
  assert.equal(profileCard(round("Nobody Here"), match).solo, true);
});

test("compareStats: par 4s as strokes, today vs overall, lower is better (green), higher worse (red)", () => {
  // Saved: 18 par 4s, three 4s and fifteen 5s = 4.83 average.
  const hole = (n: number, par: number, strokes: number) => ({ number: n, par, strokes, putts: 2, fairway: null, green: null });
  const savedHoles = Array.from({ length: 18 }, (_, i) => hole(i + 1, 4, i % 8 === 0 ? 4 : 5)); // mostly 5s on par 4s
  const saved = [{ profileId: "x", course: { ref: null, name: "C", place: "" }, holes: savedHoles, total: 0, holesPlayed: 18 as const }];
  const today = liveStatsRound(round("Cade", null, [4, 4]));  // two par 4s, both 4s
  const par4 = compareStats(saved, today).find((r) => r.id === "par4")!;
  assert.equal(par4.par, 4);
  assert.equal(par4.overall, 4.83);
  assert.equal(par4.today, 4);
  assert.equal(par4.diff, -0.83);
  assert.equal(par4.better, true);
  const worse = compareStats(saved, liveStatsRound(round("Cade", null, [6, 6]))).find((r) => r.id === "par4")!;
  assert.equal(worse.better, false);
  // No saved rounds: overall empty, today still shows; no effect.
  const fresh = compareStats([], today).find((r) => r.id === "par4")!;
  assert.deepEqual([fresh.overall, fresh.today, fresh.diff, fresh.better], [null, 4, null, null]);
});

test("savedRoundAsLive: a finished round with its own holes, FINAL, one round", () => {
  const saved = sampleProfileRounds(1, 8)[0];
  const live = savedRoundAsLive(saved, { profileId: "p", name: "Cade Barone", username: "cade", photoUrl: null });
  assert.equal(live.status, "final");
  assert.equal(live.thru, saved.holes.length);
  assert.equal(live.holes.reduce((t, h) => t + (h.strokes ?? 0), 0), saved.holes.reduce((t, h) => t + h.strokes, 0));
  assert.equal(profileCard(live, null).solo, true);
});
