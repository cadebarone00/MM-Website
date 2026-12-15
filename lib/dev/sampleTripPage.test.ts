import { test } from "node:test";
import assert from "node:assert/strict";
import { validSetup } from "../platform/savedTripSetup.ts";
import { COUNTING_POINTS } from "../platform/roundCompetition.ts";
import { tripHomeView } from "../platform/tripHome.ts";
import { sampleTripPage, type SampleTripOptions } from "./sampleTripPage.ts";
import { simMoments, type SimMoment } from "./simTimeline.ts";

const R = (round: number, phase: "before" | "live" | "after"): SimMoment => ({ kind: "round", round, phase });
const base: SampleTripOptions = { competition: "both", players: 8, moment: R(2, "live"), seed: 3, predict: true, stats: true, teamColors: ["maroon", "white"], viewAs: "organizer", today: "2027-04-23", now: "2027-04-23T15:00:00.000Z", nowLocal: "10:00" };
const page = (over: Partial<SampleTripOptions> = {}) => sampleTripPage({ ...base, ...over });
const teeMatchRounds = (p: ReturnType<typeof page>) => Object.keys((p.setupSnapshot.values.teeMatches ?? {}) as object).sort();

test("every stop × competition is a setup the real server accepts", () => {
  for (const moment of simMoments()) for (const competition of ["team", "indi", "both", "none"] as const) {
    assert.ok(validSetup(page({ moment, competition }).setupSnapshot.values), `${JSON.stringify(moment)} ${competition}`);
  }
});

test("week before: 4 days, 6 rounds on days 1,2,2,3,3,4, nothing played", () => {
  const p = page({ moment: { kind: "weekBefore" } });
  assert.equal(p.savedTrip.trip.start_date, "2027-04-30");
  assert.equal(p.savedTrip.trip.end_date, "2027-05-03");
  assert.deepEqual(p.savedTrip.rounds.map((r) => r.playDate), ["2027-04-30", "2027-05-01", "2027-05-01", "2027-05-02", "2027-05-02", "2027-05-03"]);
  assert.deepEqual(p.played, []);
  assert.equal(p.scoring, null);
  assert.deepEqual(teeMatchRounds(p), [], "no matches selected yet");
});

test("Day 1 · Round 1 · Before: groups set, none started, no scores; matches saved for round 1 only", () => {
  const p = page({ moment: R(1, "before") });
  assert.equal(p.savedTrip.trip.start_date, "2027-04-23");
  assert.equal(p.scoring!.scoring.roundNumber, 1);
  assert.ok(p.scoring!.scoring.groups.length > 0);
  assert.ok(p.scoring!.scoring.groups.every((g) => !g.startedAt));
  assert.equal(p.scoring!.scoring.entries.length, 0);
  assert.deepEqual(p.played, []);
  assert.deepEqual(teeMatchRounds(p), ["0-0"]);
});

test("Day 2 · Round 3 · Live: rounds 1 + 2 final and submitted, round 3 live at different holes, matches saved for rounds 1–3", () => {
  const p = page({ moment: R(3, "live") });
  assert.deepEqual(p.played!.map((s) => s.roundNumber), [1, 2]);
  for (const s of p.played!) {
    assert.ok(s.groups.every((g) => g.players.every((pl) => pl.submittedAt)), `round ${s.roundNumber} submitted`);
    assert.ok(s.groups.every((g) => g.players.every((pl) => new Set(s.entries.filter((e) => e.scoredProfileId === pl.profileId && e.enteredByProfileId === pl.profileId).map((e) => e.hole)).size === 18)));
  }
  const live = p.scoring!.scoring;
  assert.equal(live.roundNumber, 3, "the afternoon round is the live one on a two-round day");
  assert.ok(live.groups.every((g) => g.startedAt));
  const thru = live.groups.map((g) => Math.max(0, ...live.entries.filter((e) => e.scoredProfileId === g.players[0].profileId).map((e) => e.hole)));
  assert.ok(thru.every((t) => t >= 3 && t < 18) && new Set(thru).size === thru.length, `groups at different holes: ${thru}`);
  assert.deepEqual(teeMatchRounds(p), ["0-0", "1-0", "1-1"]);
});

test("day after: all 6 rounds final in played, nothing live", () => {
  const p = page({ moment: { kind: "dayAfter" } });
  assert.deepEqual(p.played!.map((s) => s.roundNumber), [1, 2, 3, 4, 5, 6]);
  assert.equal(p.scoring, null);
  assert.ok(Object.keys(p.netInputs!).length === 6);
});

test("Alternate Shot (round 3): partners enter the same score on every hole", () => {
  const p = page({ moment: R(3, "after"), competition: "team" });
  const r3 = p.scoring!.scoring;
  const matches = (p.setupSnapshot.values.teeMatches as Record<string, Record<string, { a: number[]; b: number[] }>>)["1-1"];
  const ids = p.savedTrip.members.map((m) => m.profileId!);
  for (const side of Object.values(matches).flatMap((m) => [m.a, m.b])) {
    const [x, y] = side.map((i) => ids[i]);
    const own = (id: string, hole: number) => r3.entries.find((e) => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === hole)?.strokes;
    for (let hole = 1; hole <= 18; hole++) assert.equal(own(x, hole), own(y, hole), `hole ${hole}`);
  }
});

test("round 4 is Counting Scores (a setup organizers can make): no matches, the round pays its points to the lower team total", () => {
  const p = page({ competition: "team", moment: R(4, "after") });
  const formats = p.setupSnapshot.values.compFormats as Record<string, { format: string; pointsPerMatch: number }>;
  assert.equal(formats["2-0"].format, "Counting Scores");
  assert.equal((p.setupSnapshot.values.teeMatches as Record<string, unknown>)["2-0"], undefined);
  const view = tripHomeView(p, "2027-04-23T10:00", []);
  assert.equal(view.match.matches.filter((m) => m.round === 4).length, 0);
  const before = tripHomeView(page({ competition: "team", moment: R(4, "before") }), "2027-04-23T10:00", []).match.teamResult!.won!;
  const after = view.match.teamResult!.won!;
  assert.equal(after[0] + after[1] - before[0] - before[1], COUNTING_POINTS, "round 4 paid its 1 point (Counting Scores is always 1 point)");
});

test("2 players: Fourball rounds fall back to Singles so there is still a match", () => {
  const p = page({ players: 2, competition: "team", moment: R(1, "live") });
  const formats = p.setupSnapshot.values.compFormats as Record<string, { format: string }>;
  assert.equal(formats["0-0"].format, "Singles");
  const view = tripHomeView(p, "2027-04-23T10:00", []);
  assert.equal(view.match.matches.filter((m) => m.round === 1).length, 1);
});

test("indi trip: no teams, no matches; none: no competition", () => {
  const indi = page({ competition: "indi", moment: R(4, "live") });
  assert.deepEqual(teeMatchRounds(indi), []);
  assert.equal(indi.setupSnapshot.values.submittedTeams, undefined);
  assert.equal(page({ competition: "none" }).savedTrip.trip.includes_tournament, "no");
});

test("Comp Info: each round's format is the one saved in Golf Schedule / Settings", () => {
  const rounds = tripHomeView(page({ competition: "team", moment: { kind: "weekBefore" } }), "2027-04-20T10:00", []).competition!.rounds;
  assert.equal(rounds.length, 6);
  assert.ok(rounds.every((round) => round.format !== "Format not set"));
});

test("same picks + seed = same trip; player view isn't the organizer", () => {
  assert.deepEqual(page(), page());
  assert.equal(page({ viewAs: "player" }).viewer.isOrganizer, false);
});

test("made-up golfers play to their handicap: the higher handicaps shoot more strokes", () => {
  const p = page({ competition: "indi", players: 16, moment: { kind: "dayAfter" } });
  const handicap = p.netInputs![1].handicapById;
  const strokes = (id: string) => p.played!.flatMap((s) => s.entries).filter((e) => e.scoredProfileId === id && e.enteredByProfileId === id).reduce((sum, e) => sum + (e.strokes ?? 0), 0);
  const ids = p.savedTrip.members.map((m) => m.profileId!).sort((a, b) => handicap[a] - handicap[b]);
  const avg = (list: string[]) => list.reduce((sum, id) => sum + strokes(id), 0) / list.length;
  assert.ok(avg(ids.slice(8)) > avg(ids.slice(0, 8)), "the 8 highest handicaps total more strokes than the 8 lowest");
});
