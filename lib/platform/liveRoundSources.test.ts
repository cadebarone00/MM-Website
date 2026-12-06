import { test } from "node:test";
import assert from "node:assert/strict";
import type { SharedRound } from "./sharedRoundTypes.ts";
import type { PersonalRoundSetup } from "./personalRound.ts";
import type { CodeTournament } from "./codeTournaments.ts";
import type { League } from "./leagues.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import { fromCodeTournament, fromLeague, fromSharedRound, fromTripScoring } from "./liveRoundSources.ts";

const PAR = Array.from({ length: 18 }, () => 4);
const player = { profileId: "p1", name: "Cade", username: "cade", photoUrl: null };

function setup(over: Partial<PersonalRoundSetup> = {}): PersonalRoundSetup {
  return {
    course: { ref: "c1", name: "Pebble Beach", place: "CA", par: PAR, tees: [{ name: "Blue", rating: 72, slope: 130, holeYards: PAR.map(() => 400) }] },
    tee: { name: "Blue", rating: 72, slope: 130 }, holes: "18", stats: true, countForHandicap: true, datePlayed: "2026-12-06", ...over,
  };
}
function shared(over: Partial<SharedRound> = {}, status: SharedRound["players"][number]["status"] = "joined"): SharedRound {
  return {
    id: "r1", host: "p1", status: "live", setup: setup(), startedAt: "2026-12-06T15:00:00Z",
    players: [{ profileId: "p1", name: "Cade", position: 0, status }],
    holes: [{ profileId: "p1", hole: 1, strokes: 4 }, { profileId: "p1", hole: 2, strokes: 5 }, { profileId: "p2", hole: 1, strokes: 3 }],
    picks: [], ...over,
  };
}

test("fromSharedRound: a joined player's own holes", () => {
  const r = fromSharedRound(shared(), player);
  assert.ok(r);
  assert.equal(r.kind, "play");
  assert.equal(r.scores.length, 2);
  assert.equal(r.course, "Pebble Beach");
  assert.equal(r.tee, "Blue");
  assert.equal(r.yards?.[0], 400);
  assert.equal(r.finishedAt, null);
  assert.equal(r.event, null);
});

test("fromSharedRound: invited or removed players are never live", () => {
  assert.equal(fromSharedRound(shared({}, "invited"), player), null);
  assert.equal(fromSharedRound(shared({}, "removed"), player), null);
  assert.equal(fromSharedRound(shared({ players: [] }), player), null);
});

test("fromSharedRound: ended without the player submitting = not live", () => {
  assert.equal(fromSharedRound(shared({ status: "ended" }), player), null);
});

test("fromSharedRound: submitted = finished at submit time", () => {
  const r = fromSharedRound(shared({ players: [{ profileId: "p1", name: "Cade", position: 0, status: "joined", submittedAt: "2026-12-06T19:00:00Z" }] }), player);
  assert.equal(r?.finishedAt, "2026-12-06T19:00:00Z");
});

test("fromSharedRound: front nine and start on 10", () => {
  assert.deepEqual(fromSharedRound(shared({ setup: setup({ holes: "front" }) }), player)?.order, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(fromSharedRound(shared({ setup: setup({ startHole: 10 }) }), player)?.order.slice(0, 2), [10, 11]);
});

function trip(started: string | null): TripRoundScoring {
  return {
    roundId: "tr1", roundNumber: 1,
    groups: [{ id: "g1", groupNumber: 1, lockedAt: null, startedAt: started, players: [{ profileId: "p1", displayName: "Cade", playOrder: 0, side: null, attesterProfileId: null, submittedAt: null }] }],
    entries: [{ scoredProfileId: "p1", enteredByProfileId: "p1", hole: 1, strokes: 3, putts: 1, fairway: "center", green: "center", penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "", version: 1 }],
  };
}
const tripInput = (scoring: TripRoundScoring) => ({ tripId: "t1", tripName: "Myrtle", scoring, player, course: "Dunes", tee: null, par: PAR, yards: null, match: "Cade vs Cam", team: "Red" });

test("fromTripScoring: not started = not live", () => {
  assert.equal(fromTripScoring(tripInput(trip(null))), null);
});

test("fromTripScoring: started carries match and team", () => {
  const r = fromTripScoring(tripInput(trip("2026-12-06T15:00:00Z")));
  assert.ok(r);
  assert.equal(r.kind, "trip");
  assert.deepEqual(r.event, { name: "Myrtle", extra: { kind: "trip", match: "Cade vs Cam", team: "Red" } });
  assert.equal(r.scores[0].strokes, 3);
});

function tourney(holes: CodeTournament["holes"]): CodeTournament {
  return {
    id: "ct1", code: "ABCDEF", name: "Club Champ", organizer: "o", organizerPlays: false, scoring: "Gross", status: "live", createdAt: "",
    rounds: [{ number: 1, setup: { course: { ref: "c", name: "Muni", place: "TX", par: PAR }, tee: { name: "White", rating: null, slope: null } }, date: "2026-12-06" }],
    players: [{ profileId: "p1", name: "Cade", username: "cade", handicap: null }], holes, cards: [],
  };
}

test("fromCodeTournament: no scores in that round = not live", () => {
  assert.equal(fromCodeTournament(tourney([]), 1, player, "T3", null), null);
});

test("fromCodeTournament: scores carry the place", () => {
  const r = fromCodeTournament(tourney([{ profileId: "p1", round: 1, hole: 1, strokes: 4 }]), 1, player, "T3", null);
  assert.equal(r?.course, "Muni");
  assert.deepEqual(r?.event, { name: "Club Champ", extra: { kind: "tourney", place: "T3" } });
});

function league(holes: League["holes"]): League {
  return {
    id: "l1", code: "ABCDEF", name: "Tuesday League", organizer: "o", date: "2026-12-06", status: "live",
    course: { name: "Muni", place: null, par: PAR, strokeIndex: null, tee: null }, scoring: "Gross" as League["scoring"],
    players: [{ profileId: "p1", name: "Cade", handicap: null }], groups: [{ number: 1, time: "", hole: 10, scorer: "p1", players: ["p1"] }],
    skins: { on: false, net: false, carryover: false }, pairs: { on: false, format: "bestball", net: false, segments: 18, rule: "random", locked: false, teams: [] }, holes,
  };
}

test("fromLeague: scores carry the place; shotgun start hole sets the order", () => {
  assert.equal(fromLeague(league([]), player, "2", null), null);
  const r = fromLeague(league([{ profileId: "p1", hole: 10, strokes: 4 }]), player, "2", null);
  assert.equal(r?.event?.extra?.kind, "league");
  assert.equal(r?.order[0], 10);
});

test("fromTripScoring: unconfirmed pars are flagged so no eagle is guessed", () => {
  const r = fromTripScoring({ ...tripInput(trip("2026-12-06T15:00:00Z")), par: null });
  assert.equal(r?.parsKnown, false);
  assert.equal(r?.par.length, 18);
  assert.equal(fromTripScoring(tripInput(trip("2026-12-06T15:00:00Z")))?.parsKnown, true);
});
