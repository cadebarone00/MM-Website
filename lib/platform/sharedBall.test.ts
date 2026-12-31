import { test } from "node:test";
import assert from "node:assert/strict";
import { pastTripState } from "../dev/pastLiveTrip.ts";
import { tripBallFormat, tripBallSides, withEditors, ballRow, sideName } from "./sharedBall.ts";
import { boardTripMatches } from "./boardTripMatches.ts";
import { pairsTripRounds, pairsTripStandings } from "./pairsStandingsTrip.ts";
import { tvFromWatch } from "./liveTvFromWatch.ts";
import { watchedResults } from "./watchRound.ts";
import { spectatorTrip } from "./watchView.ts";
import { ownBallRounds } from "./playerRounds.ts";
import { roundStats } from "../profile/roundStats.ts";

const basis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Pinehurst No. 2" }] } as never;
const comp = (format: string, matchType = "Match Play") => ({ players: 4, pointsPerMatch: 1, matchType, nassau: false, scoring: "Gross", format });
const ids = Array.from({ length: 8 }, (_, i) => `p${i}`);
const group = (id: string, players: string[]) => ({ id, players: players.map((profileId) => ({ profileId })) });

for (const [team, size] of [["Pairs", 2], ["3-Ball", 3], ["4-Ball", 4]] as const) test(`${team}: with no matchup the whole team is one side, and one player keeps it`, () => {
  const teams = [ids.slice(0, size), ids.slice(size, size * 2)];
  const values = { dayCount: 3, localCompetitionType: { team }, submittedTeams: teams.map((t) => t.map((p) => ids.indexOf(p))), compFormats: { "0-0": comp("Scramble", "Stroke Play") } };
  assert.equal(tripBallFormat(values, basis, 1), "Scramble");
  const together = tripBallSides(values, basis, 1, ids, [group("g", teams.flat())]);
  assert.deepEqual(together.map((s) => [s.id, s.players, s.keepsId]), [[teams[0][0], teams[0], teams[1][0]], [teams[1][0], teams[1], teams[0][0]]]);
  const alone = tripBallSides(values, basis, 1, ids, [group("g1", teams[0]), group("g2", teams[1])]);
  assert.deepEqual(alone.map((s) => [s.groupId, s.players.length, s.keepsId]), [["g1", size, null], ["g2", size, null]]);
  const picked = [{ groupId: "g", sideId: teams[0][0], editorId: teams[0][1] }, { groupId: "g", sideId: teams[1][0], editorId: "stranger" }];
  assert.deepEqual(withEditors(together, "individual", () => null, picked).map((s) => s.editorId), [teams[0][1], teams[1][0]]);
  assert.deepEqual(withEditors(together, "scorekeeper", () => teams[1][1], picked).map((s) => s.editorId), [teams[1][1], teams[1][1]]);
});

test("matchups make the sides; Fourball, Singles and Shamble are everyone's own ball", () => {
  const values = (format: string) => ({ dayCount: 3, localCompetitionType: { team: "2 Teams" }, submittedTeams: [[0, 1], [2, 3]], compFormats: { "0-0": comp(format) }, teeMatches: { "0-0": { 0: { a: [0, 2], b: [1, 3] } } } });
  assert.deepEqual(tripBallSides(values("Alternate Shot"), basis, 1, ids, [group("g", ids.slice(0, 4))]).map((s) => s.players), [["p0", "p2"], ["p1", "p3"]]);
  for (const own of ["Fourball", "Singles", "Shamble"]) assert.equal(tripBallFormat(values(own), basis, 1), null);
  assert.equal(sideName(["Cam Latto", "Drew Smith"]), "Cam / Drew");
});

test("a side's row: a score still on this phone shows, and Attesting colours compare both sides' numbers", () => {
  const side = { id: "a", groupId: "g", players: ["a", "b"], keepsId: "c", keptById: "c" };
  const e = (by: string, hole: number, strokes: number) => ({ scoredProfileId: "a", enteredByProfileId: by, hole, strokes, version: 1 });
  const row = ballRow([e("a", 1, 5), e("c", 1, 5), e("a", 2, 4), e("c", 2, 5)], side, [{ kind: "ball", scoredProfileId: "a", status: "pending", entry: { hole: 3, strokes: 6 } }] as never, true, { by: "a", against: "c" });
  assert.deepEqual(row.strokes.slice(0, 4), [5, 4, 6, null]);
  assert.equal(row.status.done, false);
});

test("real 2026 alternate shot round: the board, watchers and TV all give the match to the side with the lower shared score", () => {
  const { trip, savedTrip, setup, scored } = pastTripState({ year: 2026, day: 1, minute: 1140 }, "2027-01-06");
  const id = (p: number) => savedTrip.members[p].profileId!, second = scored.find((s) => s.roundNumber === 2)!;
  const places = savedTrip.members.map((m) => m.profileId ?? null);
  const sides = tripBallSides(setup.values as Record<string, unknown>, setup.basis, 2, places, second.groups);
  assert.equal(sides.length, trip.rounds[1].matches.length * 2);
  const left = new Set(trip.rounds[1].matches.map((m) => id(m.a[0])));
  const entries = sides.flatMap((side) => side.players.flatMap((p) => Array.from({ length: 18 }, (_, h) => ({ scoredProfileId: p, enteredByProfileId: p, hole: h + 1,
    strokes: side.players.some((x) => left.has(x)) && h < 2 ? 4 : 5, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "", version: 1 }))));
  const live = { ...second, entries };
  const lines = boardTripMatches(savedTrip, setup, live);
  assert.equal(lines.length, trip.rounds[1].matches.length);
  for (const line of lines) assert.match(line, /2/);
  const tv = tvFromWatch({ kind: "trip", trip: spectatorTrip(savedTrip, live, setup, "watch-W4K9PZ", watchedResults(savedTrip, setup, [scored.find((s) => s.roundNumber === 1)!, live], 2, {})) }, "2027-01-06");
  assert.equal(tv.statusItems![0].word, "Final");
});

test("Pairs standings use the shared score, by match and by total", () => {
  const members = ids.slice(0, 4).map((profileId, i) => ({ profileId, displayName: `Player ${i}`, role: i ? "member" : "organizer", invitationStatus: "accepted" }));
  const values = (pairsMode: string) => ({ dayCount: 3, pairsMode, localCompetitionType: { team: "Pairs" }, submittedTeams: [[0, 1], [2, 3]], compFormats: { "0-0": comp("Alternate Shot") }, teeMatches: { "0-0": { 0: { a: [0, 1], b: [2, 3] } } } });
  const scoring = { pars: { pars: Array(18).fill(4) }, entries: ids.slice(0, 4).flatMap((p, i) => Array.from({ length: 18 }, (_, h) => ({ scoredProfileId: p, enteredByProfileId: p, hole: h + 1, strokes: i < 2 ? 4 : 5 }))) };
  const rows = (mode: string) => pairsTripStandings(pairsTripRounds({ trip: { members } as never, values: values(mode), basis, scoring: (n) => (n === 1 ? scoring as never : null) })!).rows;
  assert.deepEqual(rows("match").map((r) => [r.pair, r.points]), [[0, 1], [1, 0]]);
  assert.equal(rows("score")[1].toPar! - rows("score")[0].toPar!, 18);
});

test("a shared score never moves a player's own averages, but the round still counts as played", () => {
  const card = (id: string, format: string, strokes: number) => ({ id, source: "trip", datePlayed: `2026-12-0${id}`, course: { ref: null, name: "C", place: "" }, tee: null, holesPlayed: 18, format, total: strokes * 18,
    holes: Array.from({ length: 18 }, (_, i) => ({ number: i + 1, par: 4, strokes, putts: null, fairway: null, green: null })), countsForHandicap: false, notCountedReason: null, differential: null, enteredBy: "player", status: "submitted" });
  const stats = roundStats([card("1", "Stroke Play", 5), card("2", "Alternate Shot", 3), card("3", "Scramble", 3)] as never)!;
  assert.deepEqual([stats.rounds, stats.average18, stats.best18!.total], [3, 90, 90]);
  assert.deepEqual(ownBallRounds(["Fourball", "Shamble", "Singles", "Chapman", "Foursomes", null].map((format) => ({ format }))).map((r) => r.format), ["Fourball", "Shamble", "Singles", null]);
});
