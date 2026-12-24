/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { competitionMatchOffset } from "@/lib/platform/competitionMatchNumber";
import { golfDayAssignment, golfDayMatchNames, golfDayRounds, golfDaySummary } from "@/lib/platform/golfDay";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { pairingStatus, playerPoints, sideScore } from "@/lib/platform/golfTab";
import { plannedRounds } from "@/lib/platform/golfTripDraft";
import { matchScoring, matchWinPct, normalizeCompetitor } from "@/lib/platform/golfTripPreviewFixture";
import { matchCard, winCurve, withHoleStandings } from "@/lib/platform/matchCenter";
import { matchDraftStatus } from "@/lib/platform/matchDraftStatus";
import { nonIndividualRound } from "@/lib/platform/nonIndividualRound";
import { teamPoints } from "@/lib/platform/teamPoints";
import { courseInsights, playerStats } from "@/lib/platform/tripInsights";
import { skinsCount } from "@/lib/platform/tripSkins";
import { teamPaint } from "../components/trips/teamPaint.ts";
import { golfTabSample, type GolfSampleCompetition, type GolfSampleState } from "./golfTabSamples.ts";

/**
 * Every Golf tab simulator combination run through the same shared maths the Golf tab's screens call (board, match boxes,
 * match sheet, leaderboard, player card, day board, stats), so a state that would crash a screen fails here first.
 */
const COMPETITIONS: GolfSampleCompetition[] = ["team", "indi", "both", "none"];
const STATES: GolfSampleState[] = ["scheduled", "live", "roundEnd", "between", "complete"];

test("every competition × players × trip state × seed builds every Golf screen's numbers without throwing", () => {
  let combos = 0;
  for (const competition of COMPETITIONS) for (const players of [4, 8, 12, 16, 24, 32]) for (const state of STATES) for (const seed of [1, 2, 3]) {
    const s = golfTabSample({ competition, players, state, seed, predict: true, stats: true, teamColors: ["maroon", "white"] });
    const where = `${competition}/${players}/${state}/#${seed}`;
    const match = s.match;
    // Day board
    golfDayRounds(match, s.schedule).forEach((round) => { golfDayAssignment(round, s.viewerName); golfDayMatchNames(round, s.viewerName); });
    golfDaySummary(match, s.viewerName, s.structure);
    // Leaderboard (gross + net, by today for no competition)
    for (const net of [false, true]) rankLeaderboard(match.leaderboard, { net, today: competition === "none" });
    skinsCount(match);
    // Team box + match boxes + match sheet
    teamPoints(match); playerPoints(withHoleStandings(match));
    const scored = withHoleStandings(match);
    const offset = competitionMatchOffset(match, match.round);
    assert.ok(Number.isFinite(offset), where);
    for (const pairing of scored.matches.filter((p) => (p.round ?? match.round) === match.round)) {
      const left = normalizeCompetitor(pairing.left), right = pairing.right ? normalizeCompetitor(pairing.right) : undefined;
      for (const net of [false, true]) {
        const standing = (net ? pairing.net : pairing.gross) ?? null;
        const status = pairingStatus(left, right, standing, pairing.result, s.roundLive);
        sideScore(status, standing, "left"); sideScore(status, standing, "right");
        const pct = matchWinPct(standing, status.kind === "thru" ? status.holes : status.kind === "final" ? 18 : 0, status.kind === "final");
        assert.ok(pct >= 0 && pct <= 100, `${where} win % ${pct}`);
        const card = matchCard(match, pairing, net);
        // The win curve runs Predict's model (~0.3 s a match), so it's checked on a spread of trips, not all 360.
        if (seed === 1 && !net && (players === 8 || players === 32) && pairing === scored.matches[0]) winCurve(match, card);
      }
    }
    matchScoring(match);
    if (!scored.matches.length) matchDraftStatus(s.setup, match.round);
    // Player card: every round tab for every player
    for (const row of match.leaderboard.slice(0, 6)) for (let round = 1; round <= match.roundCount; round++) nonIndividualRound(match, round, row.golfer.name);
    // Stats
    if (s.tripStats?.rounds?.length) { courseInsights(s.tripStats.rounds, (id) => id); playerStats(s.tripStats.rounds, (id) => id); }
    plannedRounds(s.schedule);
    combos++;
  }
  assert.equal(combos, 4 * 6 * 5 * 3);
});

test("team colors: picked colors come through, unpicked fall back to the defaults", () => {
  const [left, right] = teamPaint({ teamColors: ["maroon", "white"] });
  assert.equal(left.glow, "#b13b50");
  assert.equal(right.base, "#f7f3ea");
  const [a, b] = teamPaint({});
  // Owner 2026-12-24: unpicked = Maroon and White, the same two Settings and the import show (they were gold / rose, so they looked flipped).
  assert.deepEqual([a, b], teamPaint({ teamColors: ["maroon", "white"] }));
  assert.equal(teamPaint({ teamColors: ["not-a-color", null] })[0].glow, "#b13b50");
});
