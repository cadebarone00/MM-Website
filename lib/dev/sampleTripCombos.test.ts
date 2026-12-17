import { test } from "node:test";
import assert from "node:assert/strict";
import { validSetup } from "../platform/savedTripSetup.ts";
import { tripHomeView } from "../platform/tripHome.ts";
import { pairsTripRounds, pairsTripStandings } from "../platform/pairsStandingsTrip.ts";
import { sampleTripPage, type SampleIndiType, type SampleTeamType, type SampleTripOptions } from "./sampleTripPage.ts";
import { simMoments } from "./simTimeline.ts";

/** Trip simulator: every Individual × Team comp combination (owner 2026-12-16), at every stop of the timeline. */
const base: SampleTripOptions = { competition: "both", players: 12, moment: { kind: "round", round: 3, phase: "live" }, seed: 5, predict: true, stats: true,
  teamColors: ["maroon", "white"], viewAs: "organizer", today: "2027-04-23", now: "2027-04-23T15:00:00.000Z", nowLocal: "10:00" };
const INDI: (SampleIndiType | null)[] = [null, "Stroke Play", "Stableford"];
const TEAM: (SampleTeamType | null)[] = [null, "2 Teams", "Pairs", "3-Ball", "4-Ball"];
const options = (indi: SampleIndiType | null, teamType: SampleTeamType | null, over: Partial<SampleTripOptions> = {}): SampleTripOptions => ({ ...base,
  competition: indi && teamType ? "both" : indi ? "indi" : teamType ? "team" : "none", indiType: indi ?? undefined, teamType: teamType ?? undefined, ...over });
const values = (o: SampleTripOptions) => sampleTripPage(o).setupSnapshot.values as Record<string, unknown>;

test("every combination makes valid saved settings with exactly those comps, at every stop", () => {
  for (const indi of INDI) for (const teamType of TEAM) for (const moment of simMoments()) {
    const o = options(indi, teamType, { moment });
    const p = sampleTripPage(o);
    assert.ok(validSetup(p.setupSnapshot.values), `${indi} × ${teamType}`);
    assert.deepEqual(p.setupSnapshot.values.localCompetitionType, { individual: indi, team: teamType });
    assert.doesNotThrow(() => tripHomeView(p, "2027-04-23T10:00", []), `${indi} × ${teamType} @ ${JSON.stringify(moment)}`);
  }
});

test("team types: pairs of 2, teams of 3 / 4, spare players sit out; Pairs match play has pair-vs-pair matchups, score has none", () => {
  assert.ok((values(options(null, "Pairs")).submittedTeams as number[][]).every((t) => t.length === 2));
  assert.deepEqual((values(options(null, "3-Ball")).submittedTeams as number[][]).map((t) => t.length), [3, 3, 3, 3]);
  assert.deepEqual((values(options(null, "4-Ball", { players: 8 })).submittedTeams as number[][]).map((t) => t.length), [4, 4]);
  const match = values(options(null, "Pairs"));
  const someRound = Object.values(match.teeMatches as Record<string, Record<string, { a: number[]; b: number[] }>>)[0];
  assert.ok(Object.values(someRound).every((m) => m.a.length === 2 && m.b.length === 2));
  assert.deepEqual(values(options(null, "Pairs", { pairsMode: "score" })).teeMatches, {});
  assert.equal(values(options(null, "Pairs", { pairsMode: "score" })).pairsMode, "score");
});

test("the Pairs leaderboard works on the made-up trip in both modes", () => {
  for (const pairsMode of ["match", "score"] as const) {
    const p = sampleTripPage(options(null, "Pairs", { pairsMode, moment: { kind: "dayAfter" } }));
    const rounds = [...(p.played ?? []), ...(p.scoring ? [p.scoring.scoring] : [])];
    const prepared = pairsTripRounds({ trip: p.savedTrip, values: p.setupSnapshot.values as Record<string, unknown>, basis: p.setupSnapshot.basis, scoring: (r) => rounds.find((x) => x.roundNumber === r) ?? null })!;
    const standings = pairsTripStandings(prepared);
    assert.equal(standings.mode, pairsMode);
    assert.equal(standings.rows.length, 6);
    if (pairsMode === "match") assert.ok(standings.rows.some((r) => r.points > 0));
    else assert.ok(standings.rows.every((r) => r.toPar !== null));
  }
});

test("2 Teams won-by and each round's own format are saved as picked", () => {
  const v = values(options(null, "2 Teams", { teamWinBy: "counting", teamWinCount: 2 }));
  assert.deepEqual([v.teamWinBy, v.teamWinCount], ["counting", 2]);
  const picked = { format: "Counting Scores", matchType: "Stroke Play" as const, pointsPerMatch: 1, nassau: false, scoring: "Net" as const, count: 2, countBy: "stableford" as const };
  const formats = values(options(null, "2 Teams", { roundFormats: [picked] })).compFormats as Record<string, { format: string; count?: number; countBy?: string; scoring: string }>;
  assert.deepEqual([formats["0-0"].format, formats["0-0"].count, formats["0-0"].countBy, formats["0-0"].scoring], ["Counting Scores", 2, "stableford", "Net"]);
});
