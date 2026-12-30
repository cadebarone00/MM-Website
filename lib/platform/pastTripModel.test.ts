import { test } from "node:test";
import assert from "node:assert/strict";
import { sheetRounds } from "./pastTripScoreRounds.ts";
import { applyResultChanges, checkDraft, draftFromJson, emptyDraft, pastTripResults, resultChangesFromJson, roundPointValues, sameKindFormats, type TripDraft } from "./pastTripModel.ts";

const TODAY = "2026-11-09";

/** A small team trip as someone would tap it into the walkthrough: Fourball then Singles. */
function teamDraft(): TripDraft {
  const d = emptyDraft();
  Object.assign(d, { kind: "team", name: "Lake Trip", place: "Lake Geneva, WI", startDate: "2025-06-06", endDate: "2025-06-07", teamNames: ["Reds", "Blues"] });
  d.players = [
    { id: "a", name: "Ann", handicap: 5, team: 0 }, { id: "b", name: "Ben", handicap: 9, team: 0 },
    { id: "c", name: "Cal", handicap: 7, team: 1 }, { id: "d", name: "Dee", handicap: null, team: 1 },
  ];
  d.rounds = [{ number: 1, date: "2025-06-06", course: "Brute", format: "Fourball", par: null }, { number: 2, date: "2025-06-07", course: "Highlands", format: "Singles", par: null }];
  d.matches = [
    { id: "m1", round: 1, sides: [["a", "b"], ["c", "d"]], winner: 0 },
    { id: "m2", round: 2, sides: [["a"], ["c"]], winner: "halved" },
    { id: "m3", round: 2, sides: [["b"], ["d"]], winner: 1 },
  ];
  return d;
}

test("walkthrough draft: a correctly tapped-in team trip passes and scores like the spreadsheet would", () => {
  const { trip, problems } = checkDraft(teamDraft(), TODAY);
  assert.deepEqual(problems, []);
  assert.deepEqual(pastTripResults(trip!).teamTotals, [1.5, 1.5]);
  assert.equal(pastTripResults(trip!).teamWinner, "tied");
});

test("walkthrough draft: each mistake is caught at the step to fix it", () => {
  const d = teamDraft();
  d.endDate = "2026-12-01";                                   // not finished
  d.players[3].team = null;                                   // no team
  d.rounds[1].date = "2025-06-01";                            // before the trip starts
  d.matches[1].sides = [["a", "b"], ["c"]];                   // two a side in Singles
  d.matches[2].sides = [["a"], ["d"]];                        // Ann twice in round 2
  d.matches[0].winner = null;                                 // no winner
  const steps = (step: string) => checkDraft(d, TODAY).problems.filter((p) => p.step === step).map((p) => p.message);
  assert.ok(steps("basics").includes("This trip hasn't finished yet. Only past trips can be imported."));
  assert.ok(steps("players").includes("Pick Dee's team."));
  assert.ok(steps("rounds").includes("Round 2's date isn't between the trip's start and end dates."));
  assert.ok(steps("matches").includes("Round 2, match 1: Singles is one player a side."));
  assert.ok(steps("matches").includes("Round 2, match 2: Ann is already in a match in round 2."));
  assert.ok(steps("matches").includes("Round 1, match 1: pick who won."));
  assert.equal(checkDraft(d, TODAY).trip, null);
});

test("walkthrough draft: Both trips need a par and keep scores out of shared-ball rounds", () => {
  const d = teamDraft();
  d.kind = "both";
  d.method = "Lowest net total";
  d.rounds.push({ number: 3, date: "2025-06-07", course: "Brute", format: "Alternate Shot", par: null });
  d.scores = [{ round: 1, player: "a", total: 80, holes: null }, { round: 3, player: "a", total: 85, holes: null }];
  const messages = checkDraft(d, TODAY).problems.map((p) => p.message);
  assert.ok(messages.includes("Round 1: add the course par."));
  assert.ok(messages.includes("Round 3, Ann: Alternate Shot has no individual scores."));
  d.rounds.forEach((r) => { r.par = 72; });
  d.scores = [{ round: 1, player: "a", total: null, holes: Array(18).fill(4) }];
  const { trip } = checkDraft(d, TODAY);
  assert.equal(trip!.scores[0].total, 72); // holes add up when no total is typed
});

test("draftFromJson refuses things that aren't a draft", () => {
  assert.ok(draftFromJson(JSON.parse(JSON.stringify(teamDraft()))));
  assert.equal(draftFromJson({ ...teamDraft(), kind: "golf" }), null);
  assert.equal(draftFromJson({ ...teamDraft(), players: "everyone" }), null);
  assert.equal(draftFromJson(null), null);
});

test("fixing results: a player changes only their own score; the organizer can change scores and winners", () => {
  const d = teamDraft();
  d.kind = "both"; d.method = "Lowest gross total"; d.rounds.forEach((r) => { r.par = 72; });
  d.scores = [{ round: 1, player: "a", total: 80, holes: null }, { round: 1, player: "c", total: 82, holes: null }];
  const trip = checkDraft(d, TODAY).trip!;
  const mine = applyResultChanges(trip, { scores: [{ round: 1, player: "a", total: 78, holes: null }], matches: [] }, { memberId: "a", organizer: false }, TODAY);
  assert.ok(mine.ok && mine.trip.scores.find((s) => s.player === "a")!.total === 78);
  assert.deepEqual(applyResultChanges(trip, { scores: [{ round: 1, player: "c", total: 70, holes: null }], matches: [] }, { memberId: "a", organizer: false }, TODAY),
    { ok: false, error: "You can only change your own scores." });
  assert.equal(applyResultChanges(trip, { scores: [], matches: [{ index: 0, winner: 1 }] }, { memberId: "a", organizer: false }, TODAY).ok, false);
  const org = applyResultChanges(trip, { scores: [], matches: [{ index: 0, winner: 1 }] }, { memberId: "a", organizer: true }, TODAY);
  assert.ok(org.ok && pastTripResults(org.trip).teamTotals![1] === 2.5); // Blues: the Fourball (1) + half (0.5) + Dee's win (1)
  // A fix still has to pass the checks: a score in round 2 is fine (Singles is own ball); one that's too low isn't.
  assert.equal(applyResultChanges(trip, { scores: [{ round: 1, player: "a", total: 5, holes: null }], matches: [] }, { memberId: "a", organizer: true }, TODAY).ok, false);
  // Both totals cleared removes the score.
  const removed = applyResultChanges(trip, { scores: [{ round: 1, player: "a", total: null, holes: null }], matches: [] }, { memberId: "a", organizer: false }, TODAY);
  assert.ok(removed.ok && !removed.trip.scores.some((s) => s.player === "a"));
});

/** An individual trip with one full hole-by-hole card: par-72 layout, Ann shoots 76 with stats. */
function statsDraft(): TripDraft {
  const d = emptyDraft();
  Object.assign(d, { kind: "individual", name: "Stats Trip", place: "Kohler, WI", startDate: "2025-06-06", endDate: "2025-06-06", method: "Lowest gross total" });
  d.players = [{ id: "a", name: "Ann", handicap: 5, team: null }, { id: "b", name: "Ben", handicap: 9, team: null }];
  const pars = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 3, 4, 5, 4, 4, 3, 4, 5];
  d.rounds = [{ number: 1, date: "2025-06-06", course: "Straits", format: "Stroke Play", par: null, holePars: pars }];
  const holes = pars.map((p, h) => p + (h < 4 ? 1 : 0)); // bogeys on 1-4: 76
  d.scores = [{ round: 1, player: "a", total: null, holes, putts: holes.map(() => 2),
    fairway: pars.map((p, h) => p === 3 ? null : h % 2 ? "center" : "left"), green: pars.map((_, h) => h >= 4 && h < 9 ? "center" : "right") }]; // greens hit on five of the pars, never on a bogey
  return d;
}

test("stats: hole pars set the round par; a full card with putts, fairways and greens passes", () => {
  const { trip, problems } = checkDraft(statsDraft(), TODAY);
  assert.deepEqual(problems, []);
  assert.equal(trip!.rounds[0].par, 72);
  assert.equal(trip!.scores[0].total, 76);
  assert.equal(trip!.scores[0].putts!.length, 18);
});

test("stats: impossible entries are refused", () => {
  const d = statsDraft();
  d.scores[0].putts![0] = 6;                 // 6 putts on a 5
  d.scores[0].putts![1] = d.scores[0].holes![1]; // putts equal to the score (owner 2026-12-30: not possible either)
  d.scores[0].fairway![2] = "center";        // hole 3 is a par 3
  d.rounds[0].holePars![5] = 9;              // a par 9
  d.scores[0].holes![17] = null;             // stats on a hole with no score
  const messages = checkDraft(d, TODAY).problems.map((p) => p.message);
  assert.ok(messages.includes("Round 1, Ann: hole 1: Score & Putts are not possible."));
  assert.ok(messages.includes("Round 1, Ann: hole 2: Score & Putts are not possible."));
  assert.ok(messages.includes("Round 1, Ann: hole 3 is a par 3, so it has no fairway."));
  assert.ok(messages.includes("Round 1: each hole's par should be 3, 4, 5 or 6."));
  assert.ok(messages.includes("Round 1, Ann: hole 18 has stats but no score."));
});

test("stats: no half-kept stats on a card (owner 2026-12-30); a stat left off the whole card is fine", () => {
  const d = statsDraft();
  d.scores[0].putts![4] = null;        // putts on 17 holes
  d.scores[0].fairway![10 - 1] = null; // hole 10 is a par 4 with no fairway mark
  d.scores[0].fairway![16] = null;     // so is hole 17
  d.scores[0].green = null;            // greens not tracked at all: allowed
  const messages = checkDraft(d, TODAY).problems.map((p) => p.message);
  assert.deepEqual(messages, ["Round 1, Ann: putts missing on hole 5.", "Round 1, Ann: fairway missing on holes 10, 17."]);
  // An edit to a saved trip only checks the cards being changed.
  assert.deepEqual(checkDraft(d, TODAY, () => false).problems, []);
});

test("stats: a player adds their own putts later; only the organizer changes hole pars", () => {
  const d = statsDraft();
  d.scores[0].putts = null;
  const trip = checkDraft(d, TODAY).trip!;
  const putts = Array(18).fill(1).map((one, h) => (h >= 4 && h < 9 ? 2 : one)); // two putts on the greens hit
  const mine = applyResultChanges(trip, { scores: [{ ...trip.scores[0], putts }], matches: [] }, { memberId: "a", organizer: false }, TODAY);
  assert.ok(mine.ok && mine.trip.scores[0].putts!.join("") === putts.join(""));
  // A green ticked hit with one putt on a par is not possible (owner 2026-12-30): the change is refused with the words.
  const bad = applyResultChanges(trip, { scores: [{ ...trip.scores[0], putts: Array(18).fill(1) }], matches: [] }, { memberId: "a", organizer: false }, TODAY);
  assert.deepEqual(bad, { ok: false, error: "Round 1, Ann: hole 5: Green & Putts are not possible." });
  const pars = [{ round: 1, holePars: Array(18).fill(4) }];
  assert.equal(applyResultChanges(trip, { scores: [], matches: [], pars }, { memberId: "a", organizer: false }, TODAY).ok, false);
  const org = applyResultChanges(trip, { scores: [], matches: [], pars }, { memberId: "a", organizer: true }, TODAY);
  assert.ok(org.ok && org.trip.rounds[0].par === 72 && org.trip.rounds[0].holePars![2] === 4);
});

test("import: a Counting Scores round (owner 2026-12-08) — the best Count totals per team, the lower wins the point, a tie splits it", () => {
  const d = teamDraft();
  d.rounds.push({ number: 3, date: "2025-06-07", course: "Highlands", format: "Counting Scores", par: null, count: 1 });
  d.scores = [{ round: 3, player: "a", total: 80, holes: null }, { round: 3, player: "b", total: 74, holes: null }, { round: 3, player: "c", total: 76, holes: null }, { round: 3, player: "d", total: 90, holes: null }];
  const { trip, problems } = checkDraft(d, TODAY);
  assert.deepEqual(problems, []);
  assert.equal(trip!.rounds[2].count, 1);
  assert.equal(trip!.scores.length, 4, "a team-only trip keeps the Counting Scores round's scores");
  const results = pastTripResults(trip!);
  assert.deepEqual(results.teamRounds.map((r) => [r.round, r.points]), [[1, [1, 0]], [2, [0.5, 1.5]], [3, [1, 0]]], "Ben's 74 beats Cal's 76");
  assert.deepEqual(results.teamTotals, [2.5, 1.5]);

  const tie = teamDraft();
  tie.rounds.push({ number: 3, date: null, course: "Highlands", format: "Counting Scores", par: null, count: 2 });
  tie.scores = [{ round: 3, player: "a", total: 80, holes: null }, { round: 3, player: "b", total: 74, holes: null }, { round: 3, player: "c", total: 76, holes: null }, { round: 3, player: "d", total: 78, holes: null }];
  assert.deepEqual(pastTripResults(checkDraft(tie, TODAY).trip!).teamRounds[2].points, [0.5, 0.5], "154 v 154");
});

test("import: a Counting Scores round needs scores on both teams and a sensible count; it has no matches", () => {
  const d = teamDraft();
  d.rounds.push({ number: 3, date: null, course: "Highlands", format: "Counting Scores", par: null, count: 0 });
  d.scores = [{ round: 3, player: "a", total: 80, holes: null }];
  d.matches.push({ id: "m4", round: 3, sides: [["a"], ["c"]], winner: 0 });
  const messages = checkDraft(d, TODAY).problems.map((p) => p.message);
  assert.ok(messages.includes("Round 3: add the scores for Blues."));
  assert.ok(messages.includes("Round 3: scores that count should be 1 or more."));
  assert.ok(messages.some((m) => m.includes("Counting Scores has no matches")));
});

test("a 9-hole course round (owner 2026-12-09: The Cradle): 9 hole pars give the par, holes 10–18 stay empty, half the handicap", () => {
  const d = teamDraft();
  d.kind = "both";
  d.method = "Lowest net total";
  d.rounds.forEach((r) => { r.par = 72; });
  d.rounds.push({ number: 3, date: "2025-06-07", course: "Pinehurst The Cradle", format: "Stroke Play", par: null, holes: 9, holePars: [...Array(9).fill(3), ...Array(9).fill(null)] });
  d.scores = [{ round: 1, player: "a", total: 80, holes: null }, { round: 3, player: "a", total: null, holes: [...Array(9).fill(4), ...Array(9).fill(null)] }];
  const { trip, problems } = checkDraft(d, TODAY);
  assert.deepEqual(problems, []);
  assert.equal(trip!.rounds[2].par, 27);
  assert.equal(trip!.rounds[2].holes, 9);
  assert.equal(trip!.scores.find((s) => s.round === 3)!.total, 36);
  // Ann (5): 80 + 36 gross, 5 off the 18 and 2.5 off the nine.
  assert.equal(pastTripResults(trip!).players.find((p) => p.player === "a")!.net, 116 - 7.5);
  d.scores[1].holes = Array(18).fill(4);
  assert.ok(checkDraft(d, TODAY).problems.some((p) => p.message === "Round 3, Ann: a 9-hole course has no holes 10–18."));
});

test("an imported round with stats off (owner 2026-12-09) keeps no putts / fairways / greens", () => {
  const d = teamDraft();
  d.kind = "both";
  d.method = "Lowest net total";
  d.rounds.forEach((r) => { r.par = 72; });
  d.rounds[0].stats = false;
  d.scores = [{ round: 1, player: "a", total: null, holes: Array(18).fill(4), putts: Array(18).fill(2) }];
  const { trip, problems } = checkDraft(d, TODAY);
  assert.deepEqual(problems, []);
  assert.equal(trip!.rounds[0].stats, false);
  assert.equal(trip!.scores[0].putts, null);
});

test("players picked from search (owner 2026-12-09): the account is kept, can't be added twice, and gets an invite link to its spot", async () => {
  const { importInput } = await import("./pastTripImport.ts");
  const A = "11111111-1111-4111-8111-111111111111";
  const d = teamDraft();
  d.players[0].profileId = A;
  d.players[0].username = "ann";
  const { trip, problems } = checkDraft(d, TODAY);
  assert.deepEqual(problems, []);
  assert.equal(trip!.players[0].profileId, A);
  assert.equal("username" in trip!.players[0], false, "only the account id is saved");
  let n = 0;
  const input = importInput(trip!, "b", "Ben", "22222222-2222-4222-8222-222222222222", () => `m${++n}`);
  assert.deepEqual(input.links, [{ member: input.results.players[0].id, profile: A }]);
  const mine = importInput(trip!, "a", "Ann", "22222222-2222-4222-8222-222222222222", () => `m${++n}`);
  assert.deepEqual(mine.links, [], "my own player row is never invited");
  d.players[1].profileId = A;
  assert.ok(checkDraft(d, TODAY).problems.some((p) => p.message === "Ben is added twice."));
  d.teamNames = ["", "Blues"];
  assert.ok(checkDraft(d, TODAY).problems.some((p) => p.message === "Name both teams." && p.teams));
});

test("Handicaps? No (owner 2026-12-09): no handicaps saved, unless the individual winner is by net", () => {
  const d = teamDraft();
  d.handicaps = false;
  assert.equal(checkDraft(d, TODAY).trip!.players[0].handicap, null);
  d.kind = "both"; d.method = "Lowest net total"; d.rounds.forEach((r) => { r.par = 72; });
  assert.equal(checkDraft(d, TODAY).trip!.players[0].handicap, 5);
});

test("what was remembered (owner 2026-12-09): hole by hole works out winners (Nassau too); only the winner skips matches", () => {
  const d = teamDraft();
  d.remember = "holes";
  d.handicaps = false;
  d.rounds[1].points = "nassau";
  d.matches = [{ id: "m2", round: 2, sides: [["a"], ["c"]], winner: null }];
  d.rounds = [d.rounds[1]];
  const card = (low: number[]) => Array.from({ length: 18 }, (_, h) => low.includes(h) ? 3 : 4);
  d.scores = [{ round: 2, player: "a", total: null, holes: card([0, 1]) }, { round: 2, player: "c", total: null, holes: card([12]) }];
  const { trip, problems } = checkDraft(d, TODAY);
  assert.deepEqual(problems, []);
  assert.deepEqual(trip!.matches[0].nassau, [0, 1, 0]);
  assert.equal(trip!.matches[0].result, "1 up");
  assert.deepEqual(pastTripResults(trip!).teamTotals, [1.5, 0.5]);
  d.scores = d.scores.slice(0, 1);
  assert.ok(checkDraft(d, TODAY).problems.some((p) => p.step === "scores" && /add every hole to work out who won/.test(p.message)));

  const w = teamDraft();
  w.remember = "winner";
  assert.ok(checkDraft(w, TODAY).problems.some((p) => p.step === "winner"));
  w.winner = { team: 1 };
  const won = checkDraft(w, TODAY);
  assert.deepEqual(won.problems, []);
  assert.deepEqual(won.trip!.matches, []);
  assert.equal(pastTripResults(won.trip!).teamWinner, 1);
});

test("How Was It Won? (owner 2026-12-12): a team trip won on strokes totals counted scores to par; lower wins", async () => {
  const { pastTripResults, importSummary, hasRoundScores } = await import("./pastTripModel.ts");
  const players = [
    { id: "a1", name: "A1", handicap: null, team: 0 as const }, { id: "a2", name: "A2", handicap: null, team: 0 as const }, { id: "a3", name: "A3", handicap: null, team: 0 as const },
    { id: "b1", name: "B1", handicap: null, team: 1 as const }, { id: "b2", name: "B2", handicap: null, team: 1 as const },
  ];
  const score = (round: number, player: string, total: number) => ({ round, player, total, holes: null });
  const trip = {
    kind: "team" as const, name: "T", place: "P", startDate: "2026-10-01", endDate: "2026-10-02", teamNames: ["Maroon", "Gold"] as [string, string], method: null,
    players, matches: [], teamWinBy: "strokes" as const,
    rounds: [{ number: 1, date: null, course: "C", format: "Fourball" as const, par: 72 }, { number: 2, date: null, course: "C", format: "Scramble" as const, par: 72 }],
    // Round 1: Maroon 74, 76, 90 (3 players) v Gold 75, 77 — 2 count each: Maroon +2 +4 = +6, Gold +3 +5 = +8. Round 2 (Scramble) has no own scores.
    scores: [score(1, "a1", 74), score(1, "a2", 76), score(1, "a3", 90), score(1, "b1", 75), score(1, "b2", 77)],
  };
  const r = pastTripResults(trip as never);
  assert.deepEqual(r.teamTotals, [6, 8]);
  assert.equal(r.teamWinner, 0);
  assert.equal(r.byStrokes, true);
  assert.equal(importSummary(trip as never).teams?.byStrokes, true);
  // Counting Strokes, 1 per team: Maroon +2, Gold +3.
  assert.deepEqual(pastTripResults({ ...trip, teamWinBy: "counting", teamWinCount: 1 } as never).teamTotals, [2, 3]);
  // Strokes needs everyone's scores in own-ball rounds, even on a team-only trip.
  assert.equal(hasRoundScores("team", "Fourball", true), true);
  assert.equal(hasRoundScores("team", "Fourball", false), false);
  assert.equal(hasRoundScores("team", "Scramble", true), false);
});

test("team Handicaps switch (owner 2026-12-12): off = the team strokes are gross even when players have handicaps", async () => {
  const { pastTripResults } = await import("./pastTripModel.ts");
  const trip = {
    kind: "both" as const, name: "T", place: "P", startDate: "2026-10-01", endDate: "2026-10-01", teamNames: ["A", "B"] as [string, string], method: "Lowest gross total" as const,
    players: [{ id: "a", name: "A", handicap: 10, team: 0 as const }, { id: "b", name: "B", handicap: 0, team: 1 as const }],
    rounds: [{ number: 1, date: null, course: "C", format: "Singles" as const, par: 72 }], matches: [], teamWinBy: "strokes" as const,
    scores: [{ round: 1, player: "a", total: 80, holes: null }, { round: 1, player: "b", total: 75, holes: null }],
  };
  assert.deepEqual(pastTripResults(trip as never).teamTotals, [-2, 3], "net: A 80 − 10 = 70 (−2), B 75 (+3)");
  assert.deepEqual(pastTripResults({ ...trip, teamHandicaps: false } as never).teamTotals, [8, 3], "gross: A +8, B +3");
});

test("a player who missed a round (owner 2026-12-14) ranks below everyone who played them all, however low their total", () => {
  const trip = {
    kind: "individual", remember: "holes", method: "Lowest gross total", matches: [], teamNames: ["", ""],
    rounds: [{ number: 1, format: "Stroke Play", par: 72, holes: 18 }, { number: 2, format: "Stroke Play", par: 72, holes: 18 }],
    players: [{ id: "a", name: "Ann", handicap: null, team: null }, { id: "b", name: "Ben", handicap: null, team: null }, { id: "c", name: "Cal", handicap: null, team: null }],
    scores: [{ player: "a", round: 1, total: 80 }, { player: "a", round: 2, total: 82 }, { player: "b", round: 1, total: 85 }, { player: "b", round: 2, total: 84 }, { player: "c", round: 1, total: 75 }],
  } as unknown as Parameters<typeof pastTripResults>[0];
  const lines = pastTripResults(trip).players;
  assert.deepEqual(lines.map((l) => [l.player, l.place]), [["a", 1], ["b", 2], ["c", 3]]);
  assert.equal(pastTripResults(trip).champion, "a");
});

test("forfeit match (owner 2026-12-14): the named side wins, the empty side forfeited; both sides empty is flagged", () => {
  const d = teamDraft();
  d.matches[2] = { id: "m3", round: 2, sides: [["b"], ["d"]], winner: null, forfeit: 0 };
  const { trip, problems } = checkDraft(d, TODAY);
  assert.deepEqual(problems, []);
  const m3 = trip!.matches.find((m) => m.round === 2 && m.sides[1][0] === "d")!;
  assert.equal(m3.winner, 1);
  assert.equal(m3.result, "Forfeit");
  assert.deepEqual(m3.sides, [["b"], ["d"]], "both names kept");
  d.matches[2].forfeit = true;
  assert.ok(checkDraft(d, TODAY).problems.some((p) => /pick who forfeited/.test(p.message)));
});

test("forfeit (owner 2026-12-14): both players in a forfeited match keep a scorecard row, so a real score is never dropped", () => {
  const d = teamDraft();
  d.remember = "holes";
  d.matches[2] = { id: "m3", round: 2, sides: [["b"], ["d"]], winner: null, forfeit: 0 };
  const r2 = sheetRounds(d).find((r) => r.number === 2)!;
  assert.deepEqual(r2.rows.map((x) => x.key).sort(), ["a", "b", "c", "d"]);
});

test("round points (owner 2026-12-24): points per match and the Nassau split count, are checked and are kept", () => {
  const d = teamDraft();
  d.rounds[0].pointsPerMatch = 2; // the Fourball is worth 2
  const { trip, problems } = checkDraft(d, TODAY);
  assert.deepEqual(problems, []);
  assert.equal(trip!.rounds[0].pointsPerMatch, 2);
  assert.equal(trip!.rounds[1].pointsPerMatch, undefined, "1 a match is the default, not saved");
  assert.deepEqual(pastTripResults(trip!).teamTotals, [2.5, 1.5]);
  assert.deepEqual(roundPointValues(trip!.rounds[0]), { perMatch: 2, nassau: null });
  assert.deepEqual(roundPointValues({ points: "nassau" }), { perMatch: 1, nassau: [0.5, 0.5, 1] });
  assert.deepEqual(roundPointValues({ points: "nassau", pointsPerMatch: 2 }), { perMatch: 2, nassau: [1, 1, 2] });
  assert.deepEqual(roundPointValues({ points: "nassau", holes: 9 }), { perMatch: 1, nassau: null });
  for (const bad of [0.3, 0, 11]) {
    const x = teamDraft(); x.rounds[0].pointsPerMatch = bad;
    assert.ok(checkDraft(x, TODAY).problems.some((p) => p.message === "Round 1: points per match should be 0.5 to 10, in halves."), String(bad));
  }
  const n = teamDraft();
  n.rounds[1].points = "nassau"; n.rounds[1].nassauPoints = [1, 1, 3];
  n.matches[1].nassau = ["halved", "halved", "halved"]; n.matches[2].nassau = [1, 1, 1];
  const nt = checkDraft(n, TODAY);
  assert.deepEqual(nt.problems, []);
  assert.deepEqual(nt.trip!.rounds[1].nassauPoints, [1, 1, 3]);
  assert.deepEqual(pastTripResults(nt.trip!).teamTotals, [1 + 2.5, 2.5 + 5]);
  const zero = teamDraft(); zero.rounds[1].points = "nassau"; zero.rounds[1].nassauPoints = [0, 0, 0];
  zero.matches[1].nassau = [0, 0, 0]; zero.matches[2].nassau = [0, 0, 0];
  assert.ok(checkDraft(zero, TODAY).problems.some((p) => p.message === "Round 2: the Nassau points should be 0 to 10 each, in halves, and not all 0."));
  assert.ok(draftFromJson(JSON.parse(JSON.stringify(n))));
  assert.equal(draftFromJson({ ...n, rounds: [{ ...n.rounds[0], nassauPoints: [1, 2] }] }), null);
});

const owner = { memberId: "a", organizer: true };
const noScores = { scores: [], matches: [] };

test("editing rounds (owner 2026-12-24): the organizer changes points, Nassau and format; a player can't", () => {
  const trip = checkDraft(teamDraft(), TODAY).trip!;
  const doubled = applyResultChanges(trip, { ...noScores, rounds: [{ round: 1, pointsPerMatch: 2 }] }, owner, TODAY);
  assert.ok(doubled.ok);
  assert.deepEqual(pastTripResults(doubled.trip).teamTotals, [2.5, 1.5]);
  const scramble = applyResultChanges(trip, { ...noScores, rounds: [{ round: 1, format: "Scramble" }] }, owner, TODAY);
  assert.ok(scramble.ok && scramble.trip.rounds[0].format === "Scramble");
  assert.deepEqual(applyResultChanges(trip, { ...noScores, rounds: [{ round: 1, pointsPerMatch: 2 }] }, { memberId: "a", organizer: false }, TODAY),
    { ok: false, error: "You can only change your own scores." });
  assert.deepEqual(applyResultChanges(trip, { ...noScores, rounds: [{ round: 2, format: "Fourball" }] }, owner, TODAY),
    { ok: false, error: "Round 2 can't switch to Fourball. Only formats with the same players a side can." });
  assert.deepEqual(applyResultChanges(trip, { ...noScores, rounds: [{ round: 9, pointsPerMatch: 2 }] }, owner, TODAY), { ok: false, error: "That round isn't on the trip." });
  // Nassau on: each match needs its Front / Back / Overall.
  assert.equal(applyResultChanges(trip, { ...noScores, rounds: [{ round: 2, nassau: true }] }, owner, TODAY).ok, false);
  const nassau = applyResultChanges(trip, { scores: [], rounds: [{ round: 2, nassau: true, nassauPoints: [1, 1, 2] }],
    matches: [{ index: 1, winner: 0, nassau: [0, 1, 0] }, { index: 2, winner: 1, nassau: [1, 1, 1] }] }, owner, TODAY);
  assert.ok(nassau.ok, JSON.stringify(nassau));
  assert.deepEqual(nassau.trip.rounds[1].nassauPoints, [1, 1, 2]);
  assert.deepEqual(pastTripResults(nassau.trip).teamTotals, [1 + 3, 1 + 4]);
  // And off again: back to one winner a match.
  const off = applyResultChanges(nassau.trip, { ...noScores, rounds: [{ round: 2, nassau: false }] }, owner, TODAY);
  assert.ok(off.ok && off.trip.rounds[1].points === undefined && off.trip.rounds[1].nassauPoints === undefined && off.trip.matches[1].nassau === undefined);
  const nine = teamDraft(); nine.rounds[1].holes = 9;
  assert.deepEqual(applyResultChanges(checkDraft(nine, TODAY).trip!, { ...noScores, rounds: [{ round: 2, nassau: true }] }, owner, TODAY), { ok: false, error: "A 9-hole round can't be Nassau." });
});

test("editing rounds keeps forfeits, gross team play and switches that would drop scores are refused", () => {
  const d = teamDraft(); d.teamHandicaps = false;
  d.matches[2] = { id: "m3", round: 2, sides: [["b"], ["d"]], winner: null, forfeit: 1 };
  const trip = checkDraft(d, TODAY).trip!;
  assert.equal(trip.matches[2].result, "Forfeit");
  const saved = applyResultChanges(trip, { ...noScores, rounds: [{ round: 2, pointsPerMatch: 3 }] }, owner, TODAY);
  assert.ok(saved.ok, JSON.stringify(saved));
  assert.equal(saved.trip.matches[2].result, "Forfeit");
  assert.equal(saved.trip.matches[2].winner, 0);
  assert.equal(saved.trip.teamHandicaps, false);
  assert.deepEqual(pastTripResults(saved.trip).teamTotals, [1 + 1.5 + 3, 1.5]);
  // A Fourball with players' own scores (an individual winner) can't become a Scramble: Scramble keeps no own scores.
  const both = teamDraft(); both.kind = "both"; both.method = "Lowest gross total"; both.rounds.forEach((r) => { r.par = 72; });
  both.scores = [{ round: 1, player: "a", total: 80, holes: null }];
  assert.deepEqual(applyResultChanges(checkDraft(both, TODAY).trip!, { ...noScores, rounds: [{ round: 1, format: "Scramble" }] }, owner, TODAY),
    { ok: false, error: "Round 1, Ann: Scramble has no individual scores." });
});

test("editing rounds keeps a hole-by-hole trip's results", () => {
  const d = teamDraft(); d.remember = "holes"; d.handicaps = false; d.teamHandicaps = false;
  const card = (n: number) => Array(18).fill(n);
  d.rounds.forEach((r) => { r.par = 72; });
  d.scores = [["a", 4], ["b", 5], ["c", 5], ["d", 5]].flatMap(([p, n]) => [1, 2].map((round) => ({ round, player: p as string, total: null, holes: card(n as number) })));
  const trip = checkDraft(d, TODAY).trip!;
  assert.ok(trip.matches[1].result);
  const saved = applyResultChanges(trip, { ...noScores, rounds: [{ round: 2, pointsPerMatch: 2 }] }, owner, TODAY);
  assert.ok(saved.ok, JSON.stringify(saved));
  assert.equal(saved.trip.remember, "holes");
  assert.deepEqual(saved.trip.matches.map((m) => m.result), trip.matches.map((m) => m.result));
});

test("round changes as the server receives them", () => {
  assert.ok(resultChangesFromJson({ scores: [], matches: [{ index: 0, winner: 1, nassau: [0, 1, 1] }], rounds: [{ round: 1, format: "Scramble", pointsPerMatch: 2, nassau: true, nassauPoints: [1, 1, 2] }] }));
  assert.ok(resultChangesFromJson({ scores: [], matches: [], rounds: [{ round: 1, nassauPoints: null }] }));
  assert.equal(resultChangesFromJson({ scores: [], matches: [], rounds: [{ round: 1, format: "Golf" }] }), null);
  assert.equal(resultChangesFromJson({ scores: [], matches: [], rounds: [{ round: 1, nassau: "yes" }] }), null);
  assert.equal(resultChangesFromJson({ scores: [], matches: [{ index: 0, winner: 1, nassau: [0, 1] }] }), null);
  assert.deepEqual(sameKindFormats("Fourball"), ["Fourball", "Alternate Shot", "Chapman", "Scramble", "Shamble"]);
  assert.deepEqual(sameKindFormats("Singles"), ["Singles"]);
  assert.deepEqual(sameKindFormats("Stableford"), ["Stableford"]);
});

test("review fixes: the default split stays in halves; Most match points uses a round's own points; Scramble holes go when it becomes Fourball", () => {
  assert.deepEqual(roundPointValues({ points: "nassau", pointsPerMatch: 1.5 }), { perMatch: 1.5, nassau: [1, 1, 1.5] });
  assert.deepEqual(roundPointValues({ points: "nassau" }), { perMatch: 1, nassau: [0.5, 0.5, 1] }, "older trips unchanged");
  const d = teamDraft(); d.kind = "both"; d.method = "Most match points"; d.rounds.forEach((r) => { r.par = 72; });
  const before = pastTripResults(checkDraft(d, TODAY).trip!).players.find((p) => p.player === "d")!.matchPoints;
  assert.equal(before, 1, "an older round: 1 a match");
  d.rounds[1].pointsPerMatch = 3;
  const lines = pastTripResults(checkDraft(d, TODAY).trip!).players;
  assert.equal(lines.find((p) => p.player === "d")!.matchPoints, 3);
  assert.equal(lines.find((p) => p.player === "a")!.matchPoints, 1 + 1.5, "Fourball win (1) + halved Singles worth 3");
  const s = teamDraft(); s.rounds[0].format = "Scramble";
  s.matches[0].sideHoles = [Array(18).fill(4), Array(18).fill(5)];
  const saved = applyResultChanges(checkDraft(s, TODAY).trip!, { ...noScores, rounds: [{ round: 1, format: "Fourball" }] }, owner, TODAY);
  assert.ok(saved.ok && saved.trip.matches[0].sideHoles === undefined);
});
