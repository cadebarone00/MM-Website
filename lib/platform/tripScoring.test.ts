import { test } from "node:test";
import assert from "node:assert/strict";
import { changedEntries, groupFollowsRoundStart, holeEntriesFromBody, liveTripRound, myRoundState, myRoundToday, myScoringSeat, myScoringToday, nextRoundToTurnOn, playerStarted, todaysTripRounds, tripGroupsPayload, tripScoringFromJson, type HoleEntryInput, type TripRoundScoring } from "./tripScoring.ts";

const member = (n: number, extra: Partial<{ profileId: string | null; invitationStatus: string; role: "organizer" | "member" }> = {}) => ({
  id: `m${n}`, profileId: `p${n}`, displayName: `Player ${n}`, email: null, role: "member" as const, invitationStatus: "accepted", ...extra,
});

test("trip groups: accepted members with an account, in member order, fours with attesters", () => {
  const groups = tripGroupsPayload([member(1, { role: "organizer" }), member(2), member(3, { profileId: null, invitationStatus: "pending" }), member(4), member(5), member(6, { invitationStatus: "declined" }), member(7)]);
  assert.deepEqual(groups.map((g) => g.players.map((p) => p.profileId)), [["p1", "p2", "p4", "p5", "p7"]]);
  assert.deepEqual(groups[0].players.map((p) => p.attesterProfileId), ["p7", "p1", "p2", "p4", "p5"]);
});

test("trip groups: 6 players → a four (pairs) and a two", () => {
  const groups = tripGroupsPayload([1, 2, 3, 4, 5, 6].map((n) => member(n)));
  assert.deepEqual(groups.map((g) => g.players.map((p) => `${p.profileId}<${p.attesterProfileId}`)), [["p1<p2", "p2<p1", "p3<p4", "p4<p3"], ["p5<p6", "p6<p5"]]);
});

test("pre-round scoring groups follow tee times and ignore unaccepted players", () => {
  const members = [member(1), member(2), member(3), member(4), member(5, { invitationStatus: "pending" })];
  const groups = tripGroupsPayload(members, [["p1", "p3", "p5"], ["p2", "p4"]]);
  assert.deepEqual(groups.map(group => group.players.map(player => player.profileId)), [["p1", "p3"], ["p2", "p4"]]);
  assert.deepEqual(groups.map(group => group.players.map(player => player.attesterProfileId)), [["p3", "p1"], ["p4", "p2"]]);
});

test("trip groups: fewer than 2 players can't be scored (a trip round needs an attester)", () => {
  assert.throws(() => tripGroupsPayload([member(1)]), /at least 2 players/);
  assert.throws(() => tripGroupsPayload([]), /at least 2 players/);
});

test("the live round is the first round played today", () => {
  const rounds = [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-10", courseName: "A" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-04-11", courseName: "B" }, { roundNumber: 3, dayNumber: 2, playDate: "2027-04-11", courseName: "C" }];
  assert.equal(liveTripRound(rounds, "2027-04-11")?.roundNumber, 2);
  assert.equal(liveTripRound(rounds, "2027-04-12"), null);
  assert.equal(liveTripRound([{ roundNumber: 1, dayNumber: 1, playDate: null, courseName: null }], "2027-04-12"), null);
});

const json = {
  roundId: "r1", roundNumber: 1,
  groups: [{ id: "g1", groupNumber: 1, lockedAt: "2027-04-11T15:00:00Z", players: [
    { profileId: "p1", displayName: "Cade", playOrder: 1, side: null, attesterProfileId: "p2", submittedAt: null },
    { profileId: "p2", displayName: "Jake", playOrder: 2, side: null, attesterProfileId: "p1", submittedAt: null },
  ] }],
  entries: [
    { scoredProfileId: "p1", enteredByProfileId: "p1", hole: 1, strokes: 5, putts: 2, fairway: "center", green: "left", penaltyFairway: false, penaltyGreen: true, clientUpdatedAt: "t", version: 1 },
    { scoredProfileId: "p1", enteredByProfileId: "p2", hole: 1, strokes: 5, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "t", version: 1 },
    { scoredProfileId: "p2", enteredByProfileId: "p1", hole: 2, strokes: 4, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "t", version: 3 },
  ],
};

test("trip scoring reads an explicit attestation setting and rejects malformed values", () => {
  assert.equal(tripScoringFromJson({ ...json, attestationRequired: false })?.attestationRequired, false);
  assert.equal(tripScoringFromJson({ ...json, attestationRequired: true })?.attestationRequired, true);
  assert.equal(tripScoringFromJson({ ...json, attestationRequired: "false" }), null);
});

test("the database's answer is read and checked; anything malformed is rejected", () => {
  const scoring = tripScoringFromJson(json)!;
  assert.equal(scoring.groups[0].players[1].displayName, "Jake");
  assert.equal(scoring.entries.length, 3);
  assert.equal(tripScoringFromJson({ ...json, entries: [{ ...json.entries[0], hole: 19 }] }), null);
  assert.equal(tripScoringFromJson({ ...json, groups: "nope" }), null);
  assert.equal(tripScoringFromJson(null), null);
});

test("my seat: my own card, what my attester entered for me, and what I entered for my attestee", () => {
  const seat = myScoringSeat(tripScoringFromJson(json)!, "p1")!;
  assert.equal(seat.groupId, "g1");
  assert.equal(seat.attesteeId, "p2");
  assert.equal(seat.attesteeName, "Jake");
  assert.equal(seat.card.holes[0], 5);
  assert.equal(seat.card.putts[0], 2);
  assert.deepEqual(seat.card.penalties[0], { fairway: false, green: true });
  assert.equal(seat.card.holes[1], null);
  assert.equal(seat.attestedForMe[0], 5);
  assert.equal(seat.myAttestEntries[1], 4);
  assert.equal(myScoringSeat(tripScoringFromJson(json)!, "stranger"), null);
});

test("only holes that changed since the last save are sent; a cleared stat is sent as null", () => {
  const blank = Array<null>(18).fill(null);
  const before: HoleEntryInput[] = [];
  const own = changedEntries({ holes: [5, ...blank.slice(1)], putts: [2, ...blank.slice(1)], fairways: blank, greens: blank, penalties: blank.map(() => ({ fairway: false, green: false })) }, true, before);
  assert.deepEqual(own.map((e) => e.hole), [1]);
  assert.equal(own[0].strokes, 5);
  const again = changedEntries({ holes: [5, ...blank.slice(1)], putts: [null, ...blank.slice(1)], fairways: blank, greens: blank, penalties: blank.map(() => ({ fairway: false, green: false })) }, true, own);
  assert.deepEqual(again.map((e) => [e.hole, e.putts]), [[1, null]]);
  const attest = changedEntries({ holes: [null, 4, ...blank.slice(2)] }, false, []);
  assert.deepEqual(attest, [{ hole: 2, strokes: 4 }]);
});

test("the API body is checked: group, golfer, 1–18 holes, sane values; attester entries carry strokes only", () => {
  const ok = holeEntriesFromBody({ groupId: "6c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10", scoredProfileId: "7c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10", clientUpdatedAt: "2027-04-11T15:00:00.000Z", entries: [{ hole: 3, strokes: 4, putts: 2, fairway: "center", green: null, penaltyFairway: false, penaltyGreen: false }] });
  assert.equal(ok.ok, true);
  assert.equal(holeEntriesFromBody({ ...(ok.ok ? {} : {}), groupId: "x", scoredProfileId: "y", clientUpdatedAt: "z", entries: [] }).ok, false);
  const bad = (entry: Record<string, unknown>) => holeEntriesFromBody({ groupId: "6c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10", scoredProfileId: "7c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10", clientUpdatedAt: "2027-04-11T15:00:00.000Z", entries: [entry] }).ok;
  assert.equal(bad({ hole: 0, strokes: 4 }), false);
  assert.equal(bad({ hole: 3, strokes: 25 }), false);
  assert.equal(bad({ hole: 3, strokes: 4, fairway: "sideways" }), false);
  assert.equal(bad({ hole: 3, strokes: 4, putts: 11 }), false);
});

test("after a save, the saved holes replace what was sent before (by hole); my name comes with my seat", async () => {
  const { mergeSent } = await import("./tripScoring.ts");
  const merged = mergeSent([{ hole: 1, strokes: 5 }, { hole: 2, strokes: 4 }], [{ hole: 2, strokes: 3 }, { hole: 5, strokes: 6 }]);
  assert.deepEqual(merged.sort((a, b) => a.hole - b.hole), [{ hole: 1, strokes: 5 }, { hole: 2, strokes: 3 }, { hole: 5, strokes: 6 }]);
  assert.equal(myScoringSeat(tripScoringFromJson(json)!, "p2")!.myName, "Jake");
});

test("my seat also carries my attestee's own strokes, for the column I keep", () => {
  const withOwn = tripScoringFromJson({ ...json, entries: [...json.entries, { ...json.entries[2], enteredByProfileId: "p2", version: 1 }] })!;
  assert.equal(myScoringSeat(withOwn, "p1")!.attesteeOwn[1], 4);
  assert.equal(myScoringSeat(tripScoringFromJson(json)!, "p1")!.attesteeOwn[1], null);
});

test("latest wins: an answer to an older request never replaces a newer one", async () => {
  const { latestGate } = await import("./tripScoring.ts");
  const gate = latestGate();
  const first = gate.begin(), second = gate.begin();
  assert.equal(gate.accept(second), true);
  assert.equal(gate.accept(first), false);
  assert.equal(gate.accept(gate.begin()), true);
});

test("scores are verified only when nothing is unsaved and the connection is live", async () => {
  const { scoresVerified } = await import("./tripScoring.ts");
  assert.equal(scoresVerified({ connected: true, unsaved: false, saving: 0 }), true);
  assert.equal(scoresVerified({ connected: false, unsaved: false, saving: 0 }), false);
  assert.equal(scoresVerified({ connected: true, unsaved: true, saving: 0 }), false);
  assert.equal(scoresVerified({ connected: true, unsaved: false, saving: 1 }), false);
});

const G = "6c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10", P = "7c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10", O1 = "8c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10", O2 = "9c0f2f2e-8a4c-4c3e-9a1e-2b9d6f1f3a10";
const opsBody = (ops: unknown[], extra: Record<string, unknown> = {}) => ({ groupId: G, scoredProfileId: P, expectedProfileId: P, ops, ...extra });

test("queued ops in the API body are checked: uuid op ids, versions, earlier ops, one per hole", async () => {
  const { holeOpsFromBody } = await import("./tripScoring.ts");
  const ok = holeOpsFromBody(opsBody([{ opId: O1, baseVersion: 2, supersedes: [O2], clientUpdatedAt: "2027-04-11T15:00:00.000Z", entry: { hole: 3, strokes: 4 } }]));
  assert.equal(ok.ok, true);
  if (ok.ok) { assert.equal(ok.expectedProfileId, P); assert.equal(ok.ops[0].baseVersion, 2); assert.deepEqual(ok.ops[0].supersedes, [O2]); }
  const bad = (op: Record<string, unknown>) => holeOpsFromBody(opsBody([{ opId: O1, baseVersion: 0, supersedes: [], clientUpdatedAt: "2027-04-11T15:00:00.000Z", entry: { hole: 3, strokes: 4 }, ...op }])).ok;
  assert.equal(bad({ opId: "x" }), false);
  assert.equal(bad({ baseVersion: -1 }), false);
  assert.equal(bad({ supersedes: ["nope"] }), false);
  assert.equal(bad({ entry: { hole: 19, strokes: 4 } }), false);
  assert.equal(holeOpsFromBody(opsBody([{ opId: O1, baseVersion: 0, supersedes: [], clientUpdatedAt: "2027-04-11T15:00:00.000Z", entry: { hole: 3, strokes: 4 } }], { expectedProfileId: "x" })).ok, false);
  // Step 6: an attester's entry made for an open correction carries its request id (a uuid), passed on to the database.
  const withId = holeOpsFromBody(opsBody([{ opId: O1, baseVersion: 0, supersedes: [], clientUpdatedAt: "2027-04-11T15:00:00.000Z", entry: { hole: 3, strokes: 4 }, correctionRequestId: O2 }]));
  assert.equal(withId.ok && withId.ops[0].correctionRequestId, O2);
  assert.equal(ok.ok && "correctionRequestId" in ok.ops[0], false, "absent unless sent");
  assert.equal(bad({ correctionRequestId: "nope" }), false);
});

test("the server's op results are checked; anything malformed is rejected", async () => {
  const { opResultsFromJson } = await import("./tripScoring.ts");
  const answer = { results: [{ opId: O1, status: "applied", version: 3 }, { opId: O2, status: "conflict", version: 4, server: { hole: 2, strokes: 6, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false } }], scoring: json };
  const parsed = opResultsFromJson(answer)!;
  assert.equal(parsed.results[1].server?.strokes, 6);
  assert.equal(parsed.scoring?.roundId, "r1");
  assert.equal(opResultsFromJson({ ...answer, results: [{ opId: O1, status: "maybe", version: 3 }] }), null);
  assert.equal(opResultsFromJson({ ...answer, results: [{ opId: O1, status: "locked", version: 3 }] })?.results[0].status, "locked", "Step 6: a hole outside an approved correction");
});

test("the card is rebuilt from saved entries with queued (offline) ones on top", async () => {
  const { cardFromEntries } = await import("./tripScoring.ts");
  const card = cardFromEntries([{ hole: 1, strokes: 5, putts: 2, fairway: "center", green: null, penaltyFairway: false, penaltyGreen: true }], [{ hole: 2, strokes: 4 }]);
  assert.equal(card.holes[0], 5);
  assert.equal(card.putts[0], 2);
  assert.deepEqual(card.penalties[0], { fairway: false, green: true });
  assert.equal(card.holes[1], null);
  assert.equal(card.opponentHoles[1], 4);
  assert.equal(card.opponentHoles[0], null);
});

// Round Moments Step 2: my Start counts for me; the group's start counts for everyone; old databases go by the group.
test("playerStarted: my own Start, the group's start, or the old one-tap group start", () => {
  const p = (profileId: string, startedAt?: string | null) => ({ profileId, displayName: profileId, playOrder: 1, side: null, attesterProfileId: null, submittedAt: null, ...(startedAt !== undefined ? { startedAt } : {}) });
  assert.equal(playerStarted({ startedAt: null, players: [p("a", "2027-04-23T15:00:00Z"), p("b", null)] }, "a"), true);
  assert.equal(playerStarted({ startedAt: null, players: [p("a", "2027-04-23T15:00:00Z"), p("b", null)] }, "b"), false);
  assert.equal(playerStarted({ startedAt: "2027-04-23T15:05:00Z", players: [p("a", "x"), p("b", null)] }, "b"), true, "group counts as started");
  assert.equal(playerStarted({ startedAt: "2027-04-23T15:05:00Z", players: [p("a"), p("b")] }, "b"), true, "old database");
  assert.equal(playerStarted({ startedAt: null, players: [p("a"), p("b")] }, "b"), false);
  const parsed = tripScoringFromJson({ roundId: "r", roundNumber: 1, turnedOnAt: "2027-04-23T14:00:00Z", entries: [], groups: [
    { id: "g", groupNumber: 1, lockedAt: null, players: [{ ...p("a", "2027-04-23T15:00:00Z"), playOrder: 1 }] }] });
  assert.equal(parsed?.turnedOnAt, "2027-04-23T14:00:00Z");
  assert.equal(parsed?.groups[0].players[0].startedAt, "2027-04-23T15:00:00Z");
  assert.equal(tripScoringFromJson({ roundId: "r", roundNumber: 1, turnedOnAt: 5, entries: [], groups: [] }), null);
});

// Two rounds in one day (owner 2026-12-24): which of today's rounds is mine right now.
const seat = (profileId: string, startedAt: string | null, submittedAt: string | null) => ({ profileId, displayName: profileId, playOrder: 1, side: null, attesterProfileId: null, submittedAt, startedAt });
const roundOf = (roundNumber: number, players: ReturnType<typeof seat>[], groupStartedAt: string | null = null): TripRoundScoring =>
  ({ roundId: `r${roundNumber}`, roundNumber, entries: [], groups: players.length ? [{ id: `g${roundNumber}`, groupNumber: 1, lockedAt: null, startedAt: groupStartedAt, players }] : [] });
const T = "2027-04-11T09:00:00Z";

test("today's rounds, in round order", () => {
  const rounds = [{ roundNumber: 3, dayNumber: 2, playDate: "2027-04-11", courseName: "C" }, { roundNumber: 1, dayNumber: 1, playDate: "2027-04-10", courseName: "A" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-04-11", courseName: "B" }];
  assert.deepEqual(todaysTripRounds(rounds, "2027-04-11").map((r) => r.roundNumber), [2, 3]);
  assert.deepEqual(todaysTripRounds(rounds, "2027-04-12"), []);
});

test("my round today: the first one until I submit it, then the next", () => {
  const pick = (...rounds: (TripRoundScoring | number)[]) => myRoundToday(rounds.map((r) => typeof r === "number" ? myRoundState(null, r, "me") : myRoundState(r, r.roundNumber, "me")));
  assert.equal(pick(), null);
  assert.equal(pick(roundOf(1, [seat("me", null, null)])), 1, "one round today");
  assert.equal(pick(roundOf(1, [seat("me", T, T)])), 1, "one round today, submitted: it stays");
  assert.equal(pick(1, 2), 1, "no groups yet: the morning round");
  assert.equal(pick(roundOf(1, [seat("me", null, null), seat("x", T, null)]), 2), 1, "not started yet");
  assert.equal(pick(roundOf(1, [seat("me", T, null), seat("x", T, T)]), 2), 1, "playing the morning round");
  assert.equal(pick(roundOf(1, [seat("me", T, T), seat("x", T, null)]), 2), 2, "I submitted: the afternoon round, even with others still out");
  assert.equal(pick(roundOf(1, [seat("me", T, T)]), roundOf(2, [seat("me", null, null)])), 2);
  assert.equal(pick(roundOf(1, [seat("me", T, T)]), roundOf(2, [seat("me", T, T)])), 2, "both submitted: stays on the last");
});

test("my round today: a reopened morning card doesn't pull me out of the afternoon round", () => {
  const pick = (...rounds: TripRoundScoring[]) => myRoundToday(rounds.map((r) => myRoundState(r, r.roundNumber, "me")));
  assert.equal(pick(roundOf(1, [seat("me", T, null)]), roundOf(2, [seat("me", T, null)])), 2);
  // Reopened before I started the afternoon round: resubmit the morning card first.
  assert.equal(pick(roundOf(1, [seat("me", T, null)]), roundOf(2, [seat("me", null, null)])), 1);
});

test("my round today: someone not playing the morning round moves on when it's over", () => {
  const pick = (who: string, ...rounds: (TripRoundScoring | number)[]) => myRoundToday(rounds.map((r) => typeof r === "number" ? myRoundState(null, r, who) : myRoundState(r, r.roundNumber, who)));
  // Seated but never pressed Start: waits while others play, moves on once everyone who started has submitted.
  assert.equal(pick("me", roundOf(1, [seat("me", null, null), seat("x", T, null)]), 2), 1);
  assert.equal(pick("me", roundOf(1, [seat("me", null, null), seat("x", T, T)]), 2), 2);
  // Not in any group (the trip's own view, used for Predict): same rule.
  assert.equal(pick("", roundOf(1, [seat("x", T, null), seat("y", T, T)]), 2), 1);
  assert.equal(pick("", roundOf(1, [seat("x", T, T), seat("y", T, T)]), 2), 2);
  // Nobody has started: not over.
  assert.equal(pick("", roundOf(1, [seat("x", null, null)]), 2), 1);
});

test("the next round to turn on: the same day's next round, until it's on", () => {
  const rounds = [{ roundNumber: 1, playDate: "2027-04-10", turnedOnAt: T }, { roundNumber: 2, playDate: "2027-04-10", turnedOnAt: null as string | null }, { roundNumber: 3, playDate: "2027-04-11" }];
  assert.equal(nextRoundToTurnOn(rounds, 1), 2);
  assert.equal(nextRoundToTurnOn(rounds, 2), null, "the day's last round");
  assert.equal(nextRoundToTurnOn(rounds, 3), null);
  rounds[1].turnedOnAt = T;
  assert.equal(nextRoundToTurnOn(rounds, 1), null, "already on");
});

test("my scoring today picks among the rounds that have groups", () => {
  const r1 = roundOf(1, [seat("me", T, T)]), r2 = roundOf(2, [seat("me", null, null)]);
  assert.equal(myScoringToday([], "me"), null);
  assert.equal(myScoringToday([r1], "me")?.roundNumber, 1, "the afternoon round has no groups yet: the morning one still shows");
  assert.equal(myScoringToday([r2, r1], "me")?.roundNumber, 2);
});

test("a database without per-player Start: the group's start counts", () => {
  const old = { ...seat("me", null, null) } as { startedAt?: string | null }; delete old.startedAt;
  const r1: TripRoundScoring = { roundId: "r1", roundNumber: 1, entries: [], groups: [{ id: "g", groupNumber: 1, lockedAt: null, startedAt: T, players: [{ ...(old as ReturnType<typeof seat>), submittedAt: T }] }] };
  assert.equal(myRoundToday([myRoundState(r1, 1, "me"), myRoundState(null, 2, "me")]), 2);
});

test("groupFollowsRoundStart: the round's start hole reaches every group that hasn't started (owner 2026-12-30)", () => {
  const f = groupFollowsRoundStart;
  assert.equal(f({ groupHole: 1, roundHole: 7, started: false, scored: false }), true);
  assert.equal(f({ groupHole: 7, roundHole: 1, started: false, scored: false }), true); // back to hole 1
  assert.equal(f({ groupHole: 7, roundHole: 7, started: false, scored: false }), false); // already there
  assert.equal(f({ groupHole: 1, roundHole: 7, started: true, scored: false }), false);
  assert.equal(f({ groupHole: 1, roundHole: 7, started: false, scored: true }), false);
  assert.equal(f({ groupHole: 10, roundHole: undefined, started: false, scored: false }), false);
  assert.equal(f({ groupHole: 1, roundHole: 19, started: false, scored: false }), false);
});
