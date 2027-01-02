import { test } from "node:test";
import assert from "node:assert/strict";
import { builtTripFinal, finalScoreText, importedTripFinal, seriesTeamRecord, tieQuestions, type TripFinal } from "./tripFinal";
import type { ImportedTrip } from "./pastTripModel";
import type { TripResults } from "./tripResults/index";

const imported = (over: Partial<ImportedTrip>): ImportedTrip => ({
  kind: "team", name: "Trip", place: "", startDate: "2025-01-01", endDate: "2025-01-02", teamNames: ["Maroon", "White"], method: null,
  players: [{ id: "a", name: "Ann", handicap: 0, team: 0 }, { id: "b", name: "Ben", handicap: 0, team: 1 }],
  rounds: [{ number: 1, date: null, course: "C", format: "Singles", par: 72 }],
  matches: [{ round: 1, sides: [["a"], ["b"]], winner: 1 }], scores: [], ...over });
const scores = (a: number, b: number) => [{ round: 1, player: "a", total: a, holes: null }, { round: 1, player: "b", total: b, holes: null }];

test("imported team trip: names, points, winner; a Both trip shows the team too", () => {
  assert.deepEqual(importedTripFinal(imported({})), { kind: "team", names: ["Maroon", "White"], score: [0, 1], winner: 1, colors: null });
  assert.equal(importedTripFinal(imported({ kind: "both", method: "Lowest gross total", scores: scores(70, 75) }))?.kind, "team");
  assert.equal((importedTripFinal(imported({ matches: [{ round: 1, sides: [["a"], ["b"]], winner: "halved" }] })) as { winner: unknown }).winner, "tied");
});

test("imported: strokes to par (lower wins), only-the-winner, nothing saved", () => {
  assert.deepEqual(importedTripFinal(imported({ teamWinBy: "strokes", scores: scores(70, 75) })), { kind: "team", names: ["Maroon", "White"], score: [-2, 3], winner: 0, byStrokes: true, colors: null });
  const winner = importedTripFinal(imported({ remember: "winner", winner: { team: 0 }, matches: [] }));
  assert.deepEqual(winner, { kind: "team", names: ["Maroon", "White"], score: null, winner: 0, colors: null });
  assert.equal(importedTripFinal(imported({ matches: [] })), null);
});

test("imported individual: the champion, or everyone tied for first", () => {
  const solo = { kind: "individual", teamNames: null, method: "Lowest gross total", matches: [] } as const;
  const trip = (a: number, b: number) => imported({ ...solo, matches: [], rounds: [{ number: 1, date: null, course: "C", format: "Stroke Play", par: 72 }], scores: scores(a, b) });
  assert.deepEqual(importedTripFinal(trip(70, 75)), { kind: "individual", champion: "Ann" });
  assert.deepEqual(importedTripFinal(trip(75, 75)), { kind: "individual", champion: "Ann & Ben" });
  assert.equal(importedTripFinal(imported({ ...solo, matches: [], scores: [] })), null);
});

test("built trip: team score first, else the champion", () => {
  const results = (team: Partial<NonNullable<TripResults["team"]>> | null): TripResults => ({ matches: [], sitOuts: [],
    team: team && { by: "points", won: null, projected: null, available: null, strokes: null, counted: null, byRound: [], toWin: null, retain: null, ...team },
    individual: [{ id: "a", position: "1" }, { id: "b", position: "2" }] as TripResults["individual"], players: {}, roster: {}, complete: true, incomplete: [] });
  const name = (id: string) => ({ a: "Ann", b: "Ben" })[id];
  const both = { localCompetitionType: { individual: "Stroke Play", team: "2 Teams" }, teamNames: ["Maroon", "White"], teamColors: ["maroon", "white"] };
  assert.deepEqual(builtTripFinal(both, results({ won: [12.5, 9.5] }), name), { kind: "team", names: ["Maroon", "White"], score: [12.5, 9.5], winner: 0, colors: ["maroon", "white"] });
  assert.equal((builtTripFinal(both, results({ by: "strokes", strokes: [4, -1] }), name) as { winner: unknown }).winner, 1);
  assert.deepEqual(builtTripFinal({ localCompetitionType: { individual: "Stroke Play", team: null } }, results(null), name), { kind: "individual", champion: "Ann" });
  assert.equal(builtTripFinal({}, { ...results({ won: [0, 0] }), individual: [] }, name), null);
});

test("score text", () => {
  assert.deepEqual([12.5, 0.5, 7, 0].map((n) => finalScoreText(n)), ["12½", "½", "7", "0"]);
  assert.deepEqual([5, 0, -3].map((n) => finalScoreText(n, true)), ["+5", "E", "-3"]);
});

test("series record: by name not side, the team ahead first, ties third, other teams and individual trips left out", () => {
  const t = (names: [string, string], winner: 0 | 1 | "tied"): TripFinal => ({ kind: "team", names, score: null, winner, colors: null });
  assert.deepEqual(seriesTeamRecord([t(["Maroon", "White"], 1), t(["White", "maroon"], 0), t(["Team Maroon", "White"], 0)]), { names: ["White", "Maroon"], record: "2-1" });
  assert.equal(seriesTeamRecord([t(["A", "B"], 0), t(["A", "B"], "tied"), t(["A", "C"], 1), undefined, { kind: "individual", champion: "Ann" }])?.record, "1-0-1");
  assert.equal(seriesTeamRecord([undefined, { kind: "individual", champion: "Ann" }]), null);
});

// Owner 2027-01-02: the tie breaker is Retain (the team picked to retain keeps the cup) or Manual (the organizer picks at
// End Trip Comp, or says it's a tie). A retained cup still counts as a tie on the scores.
test("tie breaker: retain, the organizer's pick, or a tie; End Trip Comp asks only when nobody has decided", () => {
  const results = (won: [number, number], individual = [{ id: "a", position: "1" }, { id: "b", position: "2" }]): TripResults => ({ matches: [], sitOuts: [],
    team: { by: "points", won, projected: null, available: null, strokes: null, counted: null, byRound: [], toWin: null, retain: null },
    individual: individual as TripResults["individual"], players: {}, roster: {}, complete: true, incomplete: [] });
  const name = (id: string) => ({ a: "Ann", b: "Ben", c: "Cal" })[id];
  const teams = { localCompetitionType: { individual: null, team: "2 Teams" }, teamNames: ["Green", "White"] };
  const level = results([16.5, 16.5]);
  const winner = (values: Record<string, unknown>) => (builtTripFinal(values, level, name) as Extract<TripFinal, { kind: "team" }>);

  // Retain, picked by place: Maroon renamed Green still retains.
  assert.deepEqual([winner({ ...teams, teamTieBreaker: "retain", teamRetains: 0 }).winner, winner({ ...teams, teamTieBreaker: "retain", teamRetains: 0 }).tieBroken], [0, "retained"]);
  assert.deepEqual(tieQuestions({ ...teams, teamTieBreaker: "retain", teamRetains: 0 }, level, name), { team: null, players: [] });
  // Manual: asked, then the pick wins; or it's a tie.
  assert.deepEqual(tieQuestions({ ...teams, teamTieBreaker: "manual" }, level, name).team, ["Green", "White"]);
  assert.equal(winner({ ...teams, teamTieBreaker: "manual" }).winner, "tied");
  assert.deepEqual([winner({ ...teams, teamTieBreaker: "manual", teamTieWinner: 1 }).winner, winner({ ...teams, teamTieWinner: 1 }).tieBroken], [1, "picked"]);
  assert.equal(winner({ ...teams, teamTieWinner: "tie" }).winner, "tied");
  assert.equal(tieQuestions({ ...teams, teamTieWinner: "tie" }, level, name).team, null, "answered: nothing to ask");
  // Older choices read as Manual. A trip that isn't level is never asked.
  assert.deepEqual(tieQuestions({ ...teams, teamTieBreaker: "playoff" }, level, name).team, ["Green", "White"]);
  assert.equal(tieQuestions({ ...teams, teamTieBreaker: "manual" }, results([17, 16]), name).team, null);

  // Individual: players tied for first are asked about; the pick is the champion; "tie" = co-champions.
  const solo = { localCompetitionType: { individual: "Stroke Play", team: null } };
  const tiedFirst = results([0, 0], [{ id: "a", position: "T1" }, { id: "b", position: "T1" }, { id: "c", position: "3" }]);
  assert.deepEqual(tieQuestions(solo, tiedFirst, name).players, [{ id: "a", name: "Ann" }, { id: "b", name: "Ben" }]);
  assert.deepEqual(builtTripFinal({ ...solo, indiTieWinner: "b" }, tiedFirst, name), { kind: "individual", champion: "Ben", tieBroken: "picked" });
  assert.deepEqual(builtTripFinal({ ...solo, indiTieWinner: "tie" }, tiedFirst, name), { kind: "individual", champion: "Ann & Ben" });
  assert.deepEqual(tieQuestions({ ...solo, indiTieWinner: "tie" }, tiedFirst, name).players, []);

  // The series: a retained cup counts as a tie, a settled tie as a win.
  const t = (w: 0 | 1, tieBroken?: "retained" | "picked"): TripFinal => ({ kind: "team", names: ["Green", "White"], score: null, winner: w, colors: null, ...(tieBroken ? { tieBroken } : {}) });
  assert.equal(seriesTeamRecord([t(0, "retained"), t(1, "picked"), t(0)])?.record, "1-1-1");
});
