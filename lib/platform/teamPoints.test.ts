import assert from "node:assert/strict";
import test from "node:test";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import { defaultRoundComp } from "./roundCompetition";
import { dayTeamPoints, roundScoringFrom, teamPoints } from "./teamPoints";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const golfer = (name: string, thru = "") => ({ name, hcp: 0, thru, score: "", teeTime: "", course: "" });
const row = (name: string, holes: (number | null)[]) => ({ position: "1", golfer: golfer(name), total: "", thru: "", today: "", netTotal: "", netToday: "", holes });
function trip(a: (number | null)[], b: (number | null)[], roundScoring?: GolfMatchPreview["roundScoring"], extra: Partial<GolfMatchPreview> = {}): GolfMatchPreview {
  return { round: 1, roundCount: 2, course: "Test", roundDate: "2027-01-01", format: "Singles", handicap: false, par: PAR, roundScoring,
    sides: [{ name: "Maroon", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }, { name: "White", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }],
    matches: [{ round: 1, left: golfer("Ace"), right: golfer("Bo"), gross: null, net: null }],
    leaderboard: [row("Ace", a), row("Bo", b)], ...extra };
}

test("round settings come from the organizer's Format choices (key = day-slot); skipped rounds and defaults handled", () => {
  const rounds = [{ number: 1, dayNumber: 1 }, { number: 2, dayNumber: 1 }, { number: 3, dayNumber: 2 }];
  const settings = roundScoringFrom(rounds, { "0-1": { ...defaultRoundComp(8), format: "Fourball", nassau: true } }, { "1-0": false }, 8);
  assert.deepEqual(settings.map((s) => [s.round, s.nassau, s.pointsAvailable]), [[1, false, 4], [2, true, 4]], "round 1 default 4 singles, round 2 two 2v2 Nassau = 4 (½ + ½ + 1 per match), round 3 not a comp round");
});

test("non-Nassau: a finished match pays its points per match; available = the organizer's totals", () => {
  const won = trip(PAR.map((p) => p - 1), PAR, [{ round: 1, matchPlay: true, pointsPerMatch: 2, nassau: false, pointsAvailable: 2 }, { round: 2, matchPlay: true, pointsPerMatch: 1, nassau: false, pointsAvailable: 4 }]);
  assert.deepEqual(teamPoints(won), { points: [2, 0], available: 6 });
});

test("Nassau: front, back and overall each pay; the back nine counts even after the match is decided", () => {
  // Ace wins 1–9; Bo wins 10–14; 15–18 halved. Overall: Ace wins 4&3 on 15, but the back nine still finishes: Bo wins it.
  const a = PAR.map((p, h) => h < 9 ? p - 1 : h < 14 ? p + 1 : p), b = PAR;
  // Front ½, back ½, overall 1 (owner 2026-12-14).
  const nassau = [{ round: 1, matchPlay: true, pointsPerMatch: 1, nassau: true, pointsAvailable: 2 }];
  assert.deepEqual(teamPoints(trip(a, b, nassau)), { points: [1.5, 0.5], available: 2 }, "Ace: front + overall; Bo: back");
  // Ace wins the front, Bo the whole back: the overall is all square.
  assert.deepEqual(teamPoints(trip(PAR.map((p, h) => h < 9 ? p - 1 : p + 1), b, nassau))?.points, [1, 1]);
  // Halved overall: front Ace, back Bo, overall square.
  const level = PAR.map((p, h) => h < 3 ? p - 1 : h >= 9 && h < 12 ? p + 1 : p);
  assert.deepEqual(teamPoints(trip(level, PAR, nassau))?.points, [1, 1]);
});

test("stroke play rounds pay no match points; no settings and no matches = nothing to show", () => {
  const stroke = trip(PAR.map((p) => p - 1), PAR, [{ round: 1, matchPlay: false, pointsPerMatch: 1, nassau: false, pointsAvailable: 0 }]);
  assert.deepEqual(teamPoints(stroke), { points: [0, 0], available: 0 });
  assert.equal(teamPoints(trip([], [], undefined, { matches: [] })), null);
});

test("teamPoints returns the engine's won / available / projected when teamResult is set", () => {
  const teamResult = { by: "points" as const, won: [2, 1] as [number, number], projected: [3, 1.5] as [number, number], available: 8, strokes: null, counted: null, byRound: [], toWin: 4.5, retain: 4 };
  assert.deepEqual(teamPoints(trip(PAR, PAR, undefined, { teamResult })), { points: [2, 1], available: 8, projected: [3, 1.5] });
  const strokes = { by: "strokes" as const, won: null, projected: null, available: null, strokes: [1, 2] as [number, number], counted: 4, byRound: [], toWin: null, retain: null };
  assert.deepEqual(teamPoints(trip(PAR, PAR, undefined, { teamResult: strokes })), teamPoints(trip(PAR, PAR)), "a strokes trip keeps the old behaviour");
});

test("dayTeamPoints: only that day's rounds (Rounds 1 + 2 = Day 1), finished matches only", () => {
  const settings = [1, 2, 3].map((round) => ({ round, matchPlay: true, pointsPerMatch: 1, nassau: false, pointsAvailable: 2 }));
  const won = (round: number, leader: "left" | "right" | null, result?: string) => ({ round, left: golfer(`L${round}`), right: golfer(`R${round}`),
    gross: { leader, up: leader ? 2 : 0 }, net: null, ...(result ? { result } : {}) }) as GolfMatchPreview["matches"][number];
  const t = trip(PAR, PAR, settings, { round: 3, roundCount: 3, matches: [won(1, "left", "2&1"), won(2, null, "AS"), won(2, "right"), won(3, "right", "3&2")] });
  assert.deepEqual(dayTeamPoints(t, [1, 2]), [1.5, 0.5], "Day 1: a win and a halve; round 2's unfinished match doesn't count");
  assert.deepEqual(dayTeamPoints(t, [3]), [0, 1]);
  assert.equal(dayTeamPoints(t, []), null);
});

test("toWinOf: half the points plus a half, or null while a round has no groups yet (owner 2027-01-01)", async () => {
  const { toWinOf } = await import("./teamPoints.ts");
  assert.equal(toWinOf({ points: [0, 0], available: 12 }), 6.5);
  assert.equal(toWinOf({ points: [0, 0], available: 12, pending: true }), null);
  assert.equal(toWinOf(null), null);
});
