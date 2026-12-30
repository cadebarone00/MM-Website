import { test } from "node:test";
import assert from "node:assert/strict";
import { pastTripState } from "../dev/pastLiveTrip.ts";
import { sampleTripPage } from "../dev/sampleTripPage.ts";
import { tvFromWatch } from "./liveTvFromWatch.ts";
import { teamPoints } from "./teamPoints.ts";
import type { GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { tripGolfView } from "./tripHome.ts";
import { spectatorTrip } from "./watchView.ts";
import { watchedResults } from "./watchRound.ts";

for (const competition of ["both", "team", "indi"] as const) test(`watchers see the trip's own numbers, with nothing private (${competition})`, () => {
  const page = sampleTripPage({ competition, players: 8, moment: { kind: "round", round: 2, phase: "live" }, seed: 7, predict: false, stats: true,
    teamColors: [null, null], viewAs: "player", today: "2027-01-07", now: "2027-01-07T18:00:00.000Z" });
  const live = page.scoring!.scoring, played = page.played ?? [];
  const inside = tripGolfView(page.savedTrip, page.setupSnapshot.values as Record<string, unknown>, live, "", { played, netInputs: page.netInputs, snapshot: page.setupSnapshot }).match;
  const trip = spectatorTrip(page.savedTrip, live, page.setupSnapshot, "watch-W4K9PZ", watchedResults(page.savedTrip, page.setupSnapshot, [...played, live], live.roundNumber, page.netInputs ?? {}));
  const rows = (m: GolfMatchPreview) => m.leaderboard.map((e) => [e.position, e.golfer.name, e.total, e.today, e.netTotal, e.thru]);
  assert.deepEqual(rows(trip.match!), rows(inside));
  assert.deepEqual(trip.match!.matches.map((m) => [m.round, m.gross, m.net, m.result]), inside.matches.map((m) => [m.round, m.gross, m.net, m.result]));
  assert.deepEqual(teamPoints(trip.match!)?.points, teamPoints(inside)?.points);
  const text = JSON.stringify(trip);
  for (const member of page.savedTrip.members) if (member.profileId) assert.ok(!text.includes(member.profileId), "leaked an account id");
  assert.ok(!text.includes("handicaps"), "leaked handicaps");
  const tv = tvFromWatch({ kind: "trip", trip }, "2027-01-07");
  assert.equal(tv.phase, "live");
  if (competition !== "team") assert.ok(tv.individual!.some((row) => row.total !== null), "the TV board has totals");
  if (competition !== "indi") assert.ok(tv.match!.matches.some((m) => m.score), "the TV board has match scores");
});

// The day's second round is alternate shot: one score a side, sometimes on only one partner's card.
for (const both of [false, true]) test(`an alternate shot second round shows live, then finishes (${both ? "both partners' cards" : "one partner's card"})`, () => {
  const { trip, savedTrip, setup, scored } = pastTripState({ year: 2026, day: 1, minute: 1140 }, "2027-01-06");
  const id = (p: number) => savedTrip.members[p].profileId!, second = scored.find((s) => s.roundNumber === 2)!;
  // `won`: the left side wins every hole, so matches end early (10&8) and nobody plays 18.
  const board = (holes: number, won = false) => {
    const entries = trip.rounds[1].matches.flatMap((m) => [m.a, m.b].flatMap((side, s) => side.slice(0, both ? 2 : 1).flatMap((p) => Array.from({ length: holes }, (_, h) => ({ scoredProfileId: id(p), enteredByProfileId: id(p), hole: h + 1,
      strokes: won ? 4 + s : 4 + ((h + s) % 2), putts: 2, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "", version: 1 })))));
    const live = { ...second, entries }, rounds = [scored.find((s) => s.roundNumber === 1)!, live];
    return tvFromWatch({ kind: "trip", trip: spectatorTrip(savedTrip, live, setup, "watch-W4K9PZ", watchedResults(savedTrip, setup, rounds, 2, {})) }, "2027-01-06");
  };
  assert.deepEqual([board(0).phase, board(0).roundLabel], ["live", "Round 2"], "started, no score yet");
  const during = board(7);
  assert.deepEqual([during.phase, during.roundLabel, during.match!.matches.map((m) => m.middle)], ["live", "Round 2", ["Thru 7", "Thru 7", "Thru 7"]]);
  for (const after of [board(18), board(10, true)]) assert.deepEqual([after.phase, after.statusItems!.map((x) => [x.word, x.round])], ["between", [["Final", 2], ["Upcoming", 3]]]);
});
