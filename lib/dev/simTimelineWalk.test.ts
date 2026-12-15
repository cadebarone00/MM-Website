import { test } from "node:test";
import assert from "node:assert/strict";
import { tripHomeView } from "../platform/tripHome.ts";
import { sampleTripPage, type SampleCompetition, type SampleTripOptions } from "./sampleTripPage.ts";
import { momentLabel, simMoments, type SimMoment } from "./simTimeline.ts";

/** The whole made-up trip, walked stop by stop through the REAL trip page code (spec Project 2: "Done ="). */
const options = (competition: SampleCompetition, moment: SimMoment): SampleTripOptions => ({ competition, players: 8, moment, seed: 4, predict: false, stats: false,
  teamColors: [null, null], viewAs: "organizer", today: "2027-04-23", now: "2027-04-23T15:00:00.000Z", nowLocal: "10:00" });
const viewAt = (competition: SampleCompetition, moment: SimMoment) => tripHomeView(sampleTripPage(options(competition, moment)), "2027-04-23T10:00", []);
/** Round 4 is Counting Scores (team totals, no head-to-head matches). */
const COUNTING_ROUND = 4;
const walk = (competition: SampleCompetition) => simMoments().map((moment) => ({ moment, label: momentLabel(moment), view: viewAt(competition, moment) }));

test("never throws, every stop, every competition", () => {
  for (const competition of ["team", "indi", "both", "none"] as const) assert.equal(walk(competition).length, 22);
});

test("finished matches and team points won never go down from stop to stop", () => {
  for (const competition of ["team", "both"] as const) {
    let finals = 0, won = 0;
    for (const { label, view } of walk(competition)) {
      const nowFinals = view.match.matches.filter((m) => m.result).length;
      const nowWon = (view.match.teamResult?.won ?? [0, 0]).reduce((a, b) => a + b, 0);
      assert.ok(nowFinals >= finals, `${competition} ${label}: finished matches ${finals} → ${nowFinals}`);
      assert.ok(nowWon >= won, `${competition} ${label}: points won ${won} → ${nowWon}`);
      finals = nowFinals; won = nowWon;
    }
  }
});

test("after Round N · After, every match of rounds 1..N is final; later rounds have none", () => {
  for (let n = 1; n <= 6; n++) {
    const view = viewAt("team", { kind: "round", round: n, phase: "after" });
    const byRound = (r: number) => view.match.matches.filter((m) => m.round === r);
    for (let r = 1; r <= n; r++) {
      if (r === COUNTING_ROUND) { assert.equal(byRound(r).length, 0, "Counting Scores has no matches"); continue; }
      assert.ok(byRound(r).length > 0 && byRound(r).every((m) => !!m.result), `round ${r} final after round ${n}`);
    }
    for (let r = n + 1; r <= 6; r++) assert.equal(byRound(r).length, 0, `round ${r} not selected yet after round ${n}`);
  }
});

test("a live stop has matches in progress and a projected score (team / both)", () => {
  for (const competition of ["team", "both"] as const) for (const round of [1, 2, 3, 4, 5, 6]) {
    const view = viewAt(competition, { kind: "round", round, phase: "live" });
    const live = view.match.matches.filter((m) => m.round === round && !m.result);
    if (round !== COUNTING_ROUND) assert.ok(live.length > 0, `${competition} round ${round}: a match in progress`);
    assert.ok(view.match.teamResult?.projected, `${competition} round ${round}: projected`);
    assert.equal(view.roundLive, true);
  }
});

test("indi / none at a live stop: no matches, no team score; the leaderboard is moving", () => {
  for (const competition of ["indi", "none"] as const) {
    const view = viewAt(competition, { kind: "round", round: 4, phase: "live" });
    assert.equal(view.match.matches.length, 0, competition);
    assert.equal(view.match.teamResult, undefined, competition);
    assert.ok(view.match.leaderboard.some((row) => /^Thru \d+$/.test(row.thru)), `${competition}: someone is part way round`);
  }
});

test("TO WIN is the whole trip from the first stop to the last", () => {
  const available = walk("team").map(({ view }) => view.match.teamResult?.available).filter((a) => a !== undefined);
  assert.ok(available.length > 0);
  assert.equal(new Set(available).size, 1, `available changed along the trip: ${available}`);
  const view = viewAt("team", { kind: "dayAfter" });
  assert.equal(view.match.teamResult!.available, view.match.roundScoring!.reduce((sum, r) => sum + r.pointsAvailable, 0));
});
