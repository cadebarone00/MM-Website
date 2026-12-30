import { test } from "node:test";
import assert from "node:assert/strict";
import { applyChange, attestAgrees, attestCard, attestPairs, tournamentMoved, tourneyCardRows, scorekeepersAfterPick, tourneyKeeperRows, tourneyRoundMode, tourneyScorekeeperSeat, cleanCode, currentRound, cutFrom, cutStatus, DEFAULT_TIMING, formatCode, foursomes, randomTeeSheet, roundTeeSheet, scoreTeeSheet, teeTimeLabel, tournamentPreview, type CodeTournament } from "./codeTournaments.ts";
import { rankLeaderboard } from "./golfLeaderboardOrder.ts";

const PAR = Array(18).fill(4);
const SI = Array.from({ length: 18 }, (_, i) => i + 1);
const setup = { course: { ref: "c", name: "Pine Valley", place: "Dallas, TX", par: PAR, strokeIndex: SI }, tee: null };
function tournament(scoring: "Gross" | "Net", holes: CodeTournament["holes"], cards: CodeTournament["cards"] = []): CodeTournament {
  return { id: "t", code: "K7Q4MZ", name: "Member-Guest", organizer: "a", organizerPlays: true, scoring, status: "live", createdAt: "",
    rounds: [{ number: 1, setup, date: "2026-11-01" }, { number: 2, setup, date: "2026-11-02" }],
    players: [{ profileId: "a", name: "Cam Latto", username: null, handicap: 0 }, { profileId: "b", name: "Cade Barone", username: null, handicap: 18 }, { profileId: "c", name: "Jake Hill", username: null, handicap: 5 }],
    holes, cards };
}
const card = (profileId: string, round: number, strokes: number[]) => strokes.map((s, i) => ({ profileId, round, hole: i + 1, strokes: s }));

test("codes read in two halves and clean up however they're typed", () => {
  assert.equal(formatCode("K7Q4MZ"), "K7Q-4MZ");
  assert.equal(cleanCode(" k7q-4mz "), "K7Q4MZ");
});

test("gross: totals run across rounds; Today and Thru follow the round shown; unscored players have no place yet", () => {
  const t = tournament("Gross", [...card("a", 1, Array(18).fill(4)), ...card("a", 2, [3, 3]), ...card("b", 1, Array(18).fill(5))], [{ profileId: "a", round: 1, submittedAt: "" }]);
  const ranked = rankLeaderboard(tournamentPreview(t, 2).leaderboard);
  assert.deepEqual(ranked.map((r) => [r.position, r.golfer.name, r.total, r.today, r.thru]), [
    ["1", "Cam Latto", "-2", "-2", "2"],
    ["2", "Cade Barone", "+18", "—", "—"],
    ["—", "Jake Hill", "—", "—", "—"],
  ]);
  const round1 = tournamentPreview(t, 1);
  assert.equal(round1.leaderboard[0].thru, "F", "a submitted card reads F");
  assert.equal(round1.roundStandings![0].leaderboard[0].total, "E", "round 1's own standings stop at round 1");
});

test("net: each player's handicap strokes come off the hardest holes first", () => {
  // Cade (18) shoots 5s: a stroke on every hole makes him even. Jake (5) shoots par: strokes on holes 1-5 make him -5.
  const t = tournament("Net", [...card("b", 1, Array(18).fill(5)), ...card("c", 1, [4, 4, 4, 4, 4, 4])]);
  const ranked = rankLeaderboard(tournamentPreview(t, 1).leaderboard, { net: true });
  assert.deepEqual(ranked.map((r) => [r.golfer.name, r.netTotal, r.golfer.hcp]), [["Jake Hill", "-5", 5], ["Cade Barone", "E", 18], ["Cam Latto", "—", 0]]);
  assert.equal(ranked[1].total, "+18", "gross is still there");
});

test("the round to score: today's, else the first card I haven't submitted, else the last", () => {
  const t = tournament("Gross", [], [{ profileId: "a", round: 1, submittedAt: "" }]);
  assert.equal(currentRound(t, "a", "2026-11-01"), 1);
  assert.equal(currentRound(t, "a", "2026-10-20"), 2);
  assert.equal(currentRound(t, "b", "2026-10-20"), 1);
  assert.equal(currentRound({ ...t, cards: [...t.cards, { profileId: "a", round: 2, submittedAt: "" }] }, "a", "2026-12-01"), 2);
});

test("tee sheet: even foursomes, two groups a time off 1 and 10 on 18 holes, one off 1 on nine", () => {
  const ids = Array.from({ length: 10 }, (_, i) => `p${i}`);
  assert.deepEqual(foursomes(ids, DEFAULT_TIMING, 18).groups.map((g) => [teeTimeLabel(g.time), g.hole, g.players.length]),
    [["8:00 AM", 1, 4], ["8:00 AM", 10, 3], ["8:10 AM", 1, 3]]);
  assert.deepEqual(foursomes(ids, { first: "12:55", every: 8, start: "1&10" }, 9).groups.map((g) => [teeTimeLabel(g.time), g.hole]),
    [["12:55 PM", 1], ["1:03 PM", 1], ["1:11 PM", 1]]);
  assert.deepEqual(randomTeeSheet(ids, DEFAULT_TIMING, 18).groups.flatMap((g) => g.players).sort(), ids);
});

test("tee sheet: the organizer's groups, with players who left dropped and new players in a TBD group at the end", () => {
  const t = applyChange(tournament("Gross", []), "a", { action: "teeSheet", round: 1, teeSheet: { groups: [{ time: "09:30", hole: 10, players: ["c", "gone", "a"] }] } });
  assert.deepEqual(roundTeeSheet(t, 1).groups, [{ time: "09:30", hole: 10, players: ["c", "a"] }, { time: "", hole: 1, players: ["b"] }]);
  assert.deepEqual(roundTeeSheet(t, 2).groups, [{ time: "08:00", hole: 1, players: ["a", "b", "c"] }]);
});

test("cut: top N and ties, or a cut number, on the standings through the cut round; projected until every card is in", () => {
  // Round 1: a +2, b +1, c -1 (gross).
  const holes = [{ profileId: "a", round: 1, hole: 1, strokes: 6 }, { profileId: "b", round: 1, hole: 1, strokes: 5 }, { profileId: "c", round: 1, hole: 1, strokes: 3 }];
  const t = { ...tournament("Gross", holes), cut: { after: 1, kind: "top" as const, value: 1 } };
  assert.deepEqual([...cutStatus(t)!.missed].sort(), ["a", "b"]);
  assert.equal(cutStatus(t)!.final, false);
  assert.equal(cutFrom(t, "a", 2), false);
  const tied = { ...t, holes: [...holes.filter((h) => h.profileId !== "b"), { profileId: "b", round: 1, hole: 1, strokes: 3 }] };
  assert.deepEqual([...cutStatus(tied)!.missed], ["a"]);
  const byScore = { ...t, cut: { after: 1, kind: "score" as const, value: 1 }, cards: ["a", "b", "c"].map((profileId) => ({ profileId, round: 1, submittedAt: "" })) };
  assert.deepEqual([...cutStatus(byScore)!.missed], ["a"]);
  assert.equal(cutStatus(byScore)!.final, true);
  assert.equal(cutFrom(byScore, "a", 2), true);
  assert.equal(cutFrom(byScore, "a", 1), false);
  assert.deepEqual(roundTeeSheet(byScore, 2).groups.flatMap((g) => g.players), ["b", "c"]);
  assert.equal(cutStatus({ ...t, cut: null }), null);
  const started = { ...t, rounds: t.rounds.map((r) => r.number === 2 ? { ...r, scoringStartedAt: "2026-11-30T00:00:00Z" } : r) };
  assert.equal(cutStatus(started)!.final, true);
  assert.deepEqual(roundTeeSheet(started, 2).groups.flatMap((g) => g.players), ["c"]);
});

test("tee sheet by score: worst first, leaders last, on every earlier round; nothing to go on before a round is scored", () => {
  // Round 1: a +2, b -1, c not played.
  const t = tournament("Gross", [{ profileId: "a", round: 1, hole: 1, strokes: 6 }, { profileId: "b", round: 1, hole: 1, strokes: 3 }]);
  assert.deepEqual(scoreTeeSheet(t, 2, ["a", "b", "c"], { first: "08:00", every: 10, start: "1" }, 18)?.groups, [{ time: "08:00", hole: 1, players: ["c", "a", "b"] }]);
  assert.equal(scoreTeeSheet(t, 1, ["a", "b", "c"], DEFAULT_TIMING, 18), null);
});

test("tee sheet shotgun: every group at the first tee time, one per hole", () => {
  const ids = Array.from({ length: 10 }, (_, i) => `p${i}`);
  assert.deepEqual(foursomes(ids, { first: "09:00", every: 10, start: "shotgun" }, 18).groups.map((g) => [g.time, g.hole]), [["09:00", 1], ["09:00", 2], ["09:00", 3]]);
});

test("attesting: around each tee sheet group; my card can go in once my attester's entries match mine", () => {
  const t = tournament("Gross", [{ profileId: "a", round: 1, hole: 1, strokes: 4 }]);
  // One group of three: a keeps b, b keeps c, c keeps a.
  const pairs = attestPairs(t, 1);
  assert.deepEqual(["a", "b", "c"].map(pairs.attesteeOf), ["b", "c", "a"]);
  assert.deepEqual(["a", "b", "c"].map(pairs.attesterOf), ["c", "a", "b"]);
  assert.equal(attestAgrees(t, "a", 1), false);
  const full = PAR.map((p, i) => ({ hole: i + 1, strokes: p }));
  const mine = { ...t, holes: full.map((h) => ({ profileId: "a", round: 1, ...h })) };
  const attested = { ...mine, attests: full.map((h) => ({ attester: "c", player: "a", round: 1, ...h })) };
  assert.equal(attestAgrees(mine, "a", 1), false);
  assert.equal(attestAgrees(attested, "a", 1), true);
  const off = applyChange(attested, "c", { action: "attest", round: 1, player: "a", hole: 5, strokes: 6 });
  assert.equal(attestAgrees(off, "a", 1), false);
  assert.deepEqual(attestCard(off, "c", "a", 1)[4], 6);
  // A single in their group has no attester.
  const alone = applyChange(t, "a", { action: "teeSheet", round: 1, teeSheet: { groups: [{ time: "08:00", hole: 1, players: ["a"] }, { time: "08:10", hole: 1, players: ["b", "c"] }] } });
  assert.equal(attestPairs(alone, 1).attesterOf("a"), null);
  assert.equal(attestAgrees(alone, "a", 1), false);
  const disabled = { ...alone, rounds: alone.rounds.map(r => r.number === 1 ? { ...r, attestationRequired: false } : r) };
  assert.equal(attestAgrees(disabled, "a", 1), true);
  assert.equal(attestPairs(disabled, 1).attesteeOf("b"), null);
  assert.equal(attestPairs(alone, 1).attesteeOf("b"), "c");
  assert.equal(attestPairs(alone, 1).attesteeOf("c"), "b");
});

test("tourneyCardRows: my row against my attester, the row I keep against that player's own card (both green, owner 2026-12-30)", () => {
  const fours = Array(18).fill(4);
  const attest = (attester: string, player: string, strokes: number[]) => strokes.map((s, i) => ({ attester, player, round: 1, hole: i + 1, strokes: s }));
  // One group of three in a loop: a keeps b, b keeps c, c keeps a.
  const base = tournament("Gross", [...card("a", 1, fours), ...card("b", 1, fours)]);
  const pairs = attestPairs(base, 1);
  assert.deepEqual([pairs.attesteeOf("a"), pairs.attesterOf("a")], ["b", "c"]);

  // Everything agrees: both rows green.
  const good = tourneyCardRows({ ...base, attests: [...attest("c", "a", fours), ...attest("a", "b", fours)] }, "a", 1);
  assert.deepEqual([good.attesteeId, good.attesterId, good.own.done, good.attest?.done, good.ready], ["b", "c", true, true, true]);

  // I have b at 5 on hole 6: my own row is green, the row I keep is red there, no submit.
  const wrong = tourneyCardRows({ ...base, attests: [...attest("c", "a", fours), ...attest("a", "b", fours.map((s, i) => (i === 5 ? 5 : s)))] }, "a", 1);
  assert.deepEqual([wrong.own.done, wrong.attest?.mismatch, wrong.ready], [true, [6], false]);

  // My attester hasn't written mine down yet: my row is grey.
  const waiting = tourneyCardRows({ ...base, attests: attest("a", "b", fours) }, "a", 1);
  assert.deepEqual([waiting.own.done, waiting.own.open.length, waiting.attest?.done, waiting.ready], [false, 18, true, false]);

  // A hole of mine still on the phone is grey even when the numbers match; what I typed wins over what is saved.
  const unsent = tourneyCardRows({ ...base, attests: [...attest("c", "a", fours), ...attest("a", "b", fours)] }, "a", 1, { own: { 2: 4 }, kept: { 7: 4 } });
  assert.deepEqual([unsent.own.holes[2], unsent.attest?.holes[7], unsent.ready, unsent.mine[2], unsent.kept[7]], ["open", "open", false, 4, 4]);
  const typed = tourneyCardRows(base, "a", 1, { own: { 0: 7 }, kept: {} });
  assert.equal(typed.mine[0], 7);

  // Attesting off for the round: one row, green once saved, never red.
  const off = { ...base, rounds: base.rounds.map((r) => (r.number === 1 ? { ...r, attestationRequired: false } : r)) };
  const solo = tourneyCardRows(off, "a", 1);
  assert.deepEqual([solo.attesteeId, solo.attest, solo.own.done, solo.ready], [null, null, true, true]);

  // Attesting on but nobody is assigned to me (a group of one): never green.
  const alone = tourneyCardRows({ ...base, players: base.players.slice(0, 1) }, "a", 1);
  assert.deepEqual([alone.attesterId, alone.own.done, alone.ready], [null, false, false]);
});

test("a save refused only because someone else saved at the same moment is tried again, not thrown away", () => {
  assert.equal(tournamentMoved("refused", "The tournament changed. Refresh your card and try again."), true);
  assert.equal(tournamentMoved("refused", "The tournament changed. Refresh your card and submit again."), true);
  assert.equal(tournamentMoved("refused", "You don't keep score for that player this round."), false);
  assert.equal(tournamentMoved("refused", "That card has already been submitted."), false);
  assert.equal(tournamentMoved("failed", "The tournament changed. Refresh your card and try again."), false);
  assert.equal(tournamentMoved(null, ""), false);
});

test("Tourney Scorekeeper: the mode, who keeps a group's card, and the scorekeeper's rows (owner 2026-12-30)", () => {
  const fours = Array(18).fill(4);
  const base = tournament("Gross", [...card("a", 1, fours), ...card("b", 1, fours)]);
  const withRound = (part: object) => ({ ...base, rounds: base.rounds.map((r) => (r.number === 1 ? { ...r, ...part } : r)) }) as CodeTournament;
  // The old switch is the truth for attesting; with it off, Scorekeeper only when that was picked.
  assert.equal(tourneyRoundMode(base, 1), "attesting");
  assert.equal(tourneyRoundMode(withRound({ attestationRequired: false }), 1), "individual");
  assert.equal(tourneyRoundMode(withRound({ attestationRequired: false, scoringMode: "scorekeeper" }), 1), "scorekeeper");
  assert.equal(tourneyRoundMode(withRound({ attestationRequired: true, scoringMode: "scorekeeper" }), 1), "attesting");

  const keeper = withRound({ attestationRequired: false, scoringMode: "scorekeeper" });
  // One automatic group of three (a, b, c): the first player keeps the card.
  const mine = tourneyScorekeeperSeat(keeper, "a", 1)!;
  assert.deepEqual([mine.keeperId, mine.iKeep, mine.players, mine.others.map((p) => p.profileId)], ["a", true, ["a", "b", "c"], ["b", "c"]]);
  const theirs = tourneyScorekeeperSeat(keeper, "b", 1)!;
  assert.deepEqual([theirs.keeperId, theirs.iKeep, theirs.keeperName], ["a", false, "Cam Latto"]);
  assert.equal(tourneyScorekeeperSeat(base, "a", 1), null, "not a Scorekeeper round");
  // The organizer handed the card to b (a phone died): b keeps it now, and the picker's next list is worked out for them.
  const handed = withRound({ attestationRequired: false, scoringMode: "scorekeeper", scorekeepers: ["b", "zz"] });
  assert.deepEqual([tourneyScorekeeperSeat(handed, "a", 1)!.keeperId, tourneyScorekeeperSeat(handed, "b", 1)!.iKeep], ["b", true]);
  assert.deepEqual(scorekeepersAfterPick(["b", "zz"], ["a", "b", "c"], "c"), ["zz", "c"]);
  assert.deepEqual(scorekeepersAfterPick(["b", "zz"], ["a", "b", "c"], "a"), ["zz"], "the group's first player needs no entry");
  assert.equal(tourneyScorekeeperSeat(keeper, "stranger", 1), null);

  // Rows: b is all in (green), c has nothing (grey); a number still on the phone shows but is grey; never red.
  const rows = tourneyKeeperRows(keeper, 1, ["a", "b", "c"], { b: { 2: 6 } });
  assert.deepEqual([rows.rows.a.done, rows.rows.b.done, rows.rows.b.holes[2], rows.strokes.b[2], rows.rows.c.open.length, rows.ready], [true, false, "open", 6, 18, false]);
  const all = tourneyKeeperRows({ ...keeper, holes: [...keeper.holes, ...card("c", 1, fours)] }, 1, ["a", "b", "c"], {});
  assert.deepEqual([all.ready, all.rows.c.mismatch], [true, []]);
  // A player whose card is already in stays green and is never asked again.
  const done = tourneyKeeperRows({ ...keeper, cards: [{ profileId: "c", round: 1, submittedAt: "" }] }, 1, ["a", "b", "c"], {});
  assert.equal(done.ready, true);
});
