import { test } from "node:test";
import assert from "node:assert/strict";
import type { ScoringCourse } from "./personalRound.ts";
import { buildRoundSetup, dollars, emptyRoundSetupForm, handicapValue, money, playersLabel, reviewLines, stakeText, startErrorMessage, type RoundSetupForm } from "./roundSetupForm.ts";

// 18 holes: par 3s on 3, 8, 12, 17; par 5s on 5, 14.
const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4];
const course: ScoringCourse = { ref: "c1", name: "Eagle Pointe", place: "Mont Belvieu, TX", par: PAR, tees: [{ name: "Blue", rating: 71.2, slope: 125 }, { name: "Red", rating: null, slope: null }] } as ScoringCourse;
const form = (part: Partial<RoundSetupForm> = {}): RoundSetupForm => ({ ...emptyRoundSetupForm("2026-11-24"), course, ...part });

test("no course yet: no setup, and Next stays off on the Round page", () => {
  const built = buildRoundSetup(emptyRoundSetupForm("2026-11-24"));
  assert.equal(built.setup, null);
  assert.equal(built.canNext("round"), false);
  assert.equal(built.canNext("players"), true);
});

test("just keeping score: the course, tee, holes and stats go through as typed", () => {
  const built = buildRoundSetup(form({ myHandicap: "8.4" }));
  assert.equal(built.setup?.course.name, "Eagle Pointe");
  assert.equal(built.setup?.tee?.name, "Blue");
  assert.equal(built.setup?.holes, "18");
  assert.equal(built.setup?.myHandicap, 8.4);
  assert.equal(built.setup?.playerStats, true);
  assert.equal(built.game, null);
  assert.equal(built.handicapNote, "Counts once you submit");
});

test("handicap notes follow the same order as the website", () => {
  // No practice rounds any more (owner 2026-12-10): an old "don't count" choice is ignored; team formats still never count.
  assert.equal(buildRoundSetup(form({ countForHandicap: false })).setup?.countForHandicap, true);
  assert.equal(buildRoundSetup(form({ gameId: "scramble", players: [{ name: "Cam", profileId: "p2", handicap: null }] })).setup?.countForHandicap, false);
  assert.equal(buildRoundSetup(form({ tee: 1 })).handicapNote, "This tee has no rating, so it won't count");
  assert.equal(buildRoundSetup(form({ holes: "front" })).handicapNote, "9-hole rounds are saved but don't count yet");
  assert.equal(buildRoundSetup(form({ gameId: "scramble", players: [{ name: "Cam", profileId: "p2", handicap: null }] })).handicapNote, "Team formats can't count toward a handicap");
});

test("Skins with $5 a person, no carryovers; birdies double / doubles never apply to Skins", () => {
  const built = buildRoundSetup(form({ gameId: "skins", stake: "5", birdiesDouble: true, carryovers: false, players: [{ name: "Cam", profileId: "p2", handicap: null }] }));
  assert.deepEqual(built.game, { id: "skins", net: false, birdiesDouble: false, carryovers: false, stake: 5 });
  assert.equal(built.fits, true);
});

test("a game that needs more players blocks Next on the Game page", () => {
  const built = buildRoundSetup(form({ gameId: "wolf" }));
  assert.equal(built.fits, false);
  assert.equal(built.canNext("game"), false);
});

test("Nassau (a team game) uses its own front / back / overall money and the team names; net with a 90% allowance", () => {
  const built = buildRoundSetup(form({ gameId: "nassau", nassau: ["5", "5", "10"], teamNames: [" Maroon ", ""],
    net: true, allowance: 90, players: [{ name: "Cam", profileId: "p2", handicap: 12 }] }));
  assert.deepEqual(built.game?.nassauStakes, [5, 5, 10]);
  assert.equal(built.game?.teamBet, undefined, "no team money (owner 2026-11-30): each game's own money");
  assert.deepEqual(built.game?.teamNames, ["Maroon", ""]);
  assert.equal(built.game?.net, true);
  assert.equal(built.game?.allowance, 90);
  assert.deepEqual(built.game?.teams, [0, 1]);
});

test("Vegas (a team game) keeps its $ per point", () => {
  const built = buildRoundSetup(form({ gameId: "vegas", stake: "1", players: [{ name: "Cam", profileId: "p2", handicap: 12 }, { name: "Cade", profileId: "p3", handicap: 8 }, { name: "Mike", profileId: "p4", handicap: 5 }] }));
  assert.equal(built.game?.stake, 1);
  assert.equal(built.game?.teamBet, undefined);
});

test("side games: suggested holes are the par 5s (longest drive) and par 3s (closest to the pin) in the holes played", () => {
  const built = buildRoundSetup(form({ holes: "front", greenies: { on: true, value: "2" }, longest: { on: true, value: "", holes: null }, closest: { on: true, value: "3", holes: null } }));
  assert.deepEqual(built.setup?.sideGames, { greenies: { value: 2 }, longestDrive: { value: 0, holes: [5] }, closestPin: { value: 3, holes: [3, 8] } });
});

test("guests are added to the setup; up to 5 counted with the host", () => {
  const built = buildRoundSetup(form({ guests: [{ id: "g1", name: "Uncle Rob", handicap: null }] }));
  assert.equal(built.size, 2);
  assert.deepEqual(built.names, ["You", "Uncle Rob"]);
  assert.equal(built.setup?.guests?.length, 1);
});

test("a built scorecard counts only with a real rating and slope", () => {
  const custom = { ...course, custom: true, tees: [] } as ScoringCourse;
  assert.equal(buildRoundSetup(form({ course: custom })).chosenTee, null);
  assert.deepEqual(buildRoundSetup(form({ course: custom, rating: "71.2", slope: "125" })).chosenTee, { name: "From the scorecard", rating: 71.2, slope: 125 });
  assert.equal(buildRoundSetup(form({ course: custom, rating: "300", slope: "125" })).chosenTee, null);
});

test("review lines", () => {
  const f = form({ gameId: "skins", stake: "5", players: [{ name: "Cam", profileId: "p2", handicap: null }] });
  const lines = reviewLines(f, buildRoundSetup(f));
  assert.deepEqual(lines.map((l) => l.label), ["Course", "Round", "Players", "Game"]);
  assert.equal(lines[0].value, "Eagle Pointe · Blue");
  assert.equal(lines[2].value, "You, Cam");
  assert.equal(lines[3].value, "Skins · $5 per person");
});

test("small helpers", () => {
  assert.equal(dollars("5"), 5);
  assert.equal(dollars("0"), 0);
  assert.equal(dollars("20000"), 0);
  assert.equal(dollars("2.555"), 2.56);
  assert.equal(stakeText("$5.5a"), "5.5");
  assert.equal(money(15), "+$15");
  assert.equal(money(-2.5), "−$2.50");
  assert.equal(handicapValue("60"), null);
  assert.equal(handicapValue("-2"), -2);
  assert.equal(playersLabel([2, 3, 4, 5]), "2–5 Players");
  assert.equal(playersLabel([2, 4]), "2 Or 4 Players");
  assert.equal(startErrorMessage("signed_out", undefined), "signed_out");
  assert.equal(startErrorMessage("offline", undefined), "No connection. Check your internet and try again.");
  assert.equal(startErrorMessage(undefined, "Guests need the update."), "Guests need the update.");
});

test("Change game keeps net / birdies double only where the new game allows them", async () => {
  const { changedGame } = await import("./roundSetupForm.ts");
  const setup = buildRoundSetup(form({ gameId: "wolf", net: true, birdiesDouble: true, players: [{ name: "Cam", profileId: "p2", handicap: null }] })).setup!;
  assert.deepEqual(changedGame(setup, "vegas").game, { id: "vegas", net: true, birdiesDouble: true });
  assert.deepEqual(changedGame(setup, "stableford").game, { id: "stableford", net: true, birdiesDouble: false }, "no birdie bonus in Stableford");
  assert.deepEqual(changedGame(setup, "skins").game, { id: "skins", net: true, birdiesDouble: false }, "no birdie bonus in Skins");
  assert.deepEqual(changedGame(setup, "scramble").game, { id: "scramble", net: false, birdiesDouble: false });
  assert.equal(changedGame(setup, "").game, null);
});


test("change game mid-round keeps stakes: $ per unit, Nassau's three, blank = no money", async () => {
  const { changedGameWithStakes, currentStakes } = await import("./roundSetupForm.ts");
  const setup = { game: { id: "skins", net: true, birdiesDouble: false, stake: 5 } } as unknown as Parameters<typeof changedGameWithStakes>[0];
  assert.deepEqual(currentStakes(setup), { stake: "5", nassau: ["", "", ""] });
  assert.equal(changedGameWithStakes(setup, "stroke", "2", ["", "", ""]).game?.stake, 2);
  assert.equal(changedGameWithStakes(setup, "stroke", "", ["", "", ""]).game?.stake, undefined);
  const nassau = changedGameWithStakes(setup, "nassau", "", ["10", "10", "20"], undefined, { teams: [0, 1], teamNames: ["Maroon", "Gold"] });
  assert.deepEqual(nassau.game?.nassauStakes, [10, 10, 20], "team games keep their own money");
  assert.equal(nassau.game?.teamBet, undefined);
  assert.deepEqual(nassau.game?.teams, [0, 1]);
  assert.deepEqual(nassau.game?.teamNames, ["Maroon", "Gold"]);
  assert.equal(changedGameWithStakes(setup, "stroke", "2", ["", "", ""]).game?.net, true, "net carries over");
});

test("change game from the next hole: the old game keeps the holes before; from hole 1 replaces it", async () => {
  const { changedGameWithStakes } = await import("./roundSetupForm.ts");
  const setup = { holes: "18", game: { id: "skins", net: false, birdiesDouble: false, stake: 5 } } as unknown as Parameters<typeof changedGameWithStakes>[0];
  const next = changedGameWithStakes(setup, "stroke", "2", ["", "", ""], 6);
  assert.deepEqual(next.gameSegments, [{ game: setup.game, from: 0, to: 6 }]);
  assert.equal(next.game?.id, "stroke");
  const again = changedGameWithStakes(next, "skins", "10", ["", "", ""], 12);
  assert.deepEqual(again.gameSegments?.map((s) => [s.game.id, s.from, s.to]), [["skins", 0, 6], ["stroke", 6, 12]]);
  assert.equal(changedGameWithStakes(again, "skins", "1", ["", "", ""]).gameSegments, undefined, "from hole 1: earlier games are gone");
});

test("Change/Edit Game options: kept for the same game, only the ones the game uses", async () => {
  const { changedGameWithStakes, gameOptionsOf } = await import("./roundSetupForm.ts");
  const setup = { holes: "18", game: { id: "skins", net: true, allowance: 90, birdiesDouble: false, carryovers: false } } as unknown as Parameters<typeof changedGameWithStakes>[0];
  const opts = gameOptionsOf(setup.game, "skins");
  assert.equal(opts.carryovers, false);
  assert.equal(opts.allowance, 90);
  const skins = changedGameWithStakes(setup, "skins", "5", ["", "", ""], undefined, undefined, { ...opts, carryovers: true, net: false });
  assert.equal(skins.game?.carryovers, undefined, "carryovers on = the default");
  assert.equal(skins.game?.net, false);
  assert.equal(skins.game?.allowance, undefined);
  const vegas = changedGameWithStakes(setup, "vegas", "1", ["", "", ""], undefined, undefined, { ...gameOptionsOf(setup.game, "vegas"), birdiesDouble: true, autoPress: true });
  assert.equal(vegas.game?.birdiesDouble, true);
  assert.equal(vegas.game?.autoPress, undefined, "presses are Nassau only");
});

test("Order (owner 2026-12-01): playerOrder goes into the setup, and team picks follow the people, not the list spot", () => {
  const players = [{ name: "Cade", profileId: "p2", handicap: null }, { name: "Mike", profileId: "p3", handicap: null }, { name: "Jake", profileId: "p4", handicap: null }];
  // List order: me, Cade, Mike, Jake → teams me & Cade (0) v Mike & Jake (1). Playing order: Jake, me, Mike, Cade.
  const built = buildRoundSetup(form({ gameId: "bestball", players, teams: [0, 0, 1, 1], playerOrder: ["p4", "me-id", "p3", "p2"] }));
  assert.deepEqual(built.setup?.playerOrder, ["p4", "me-id", "p3", "p2"]);
  assert.deepEqual(built.game?.teams, [1, 0, 1, 0], "Jake 1, me 0, Mike 1, Cade 0");
  assert.equal(buildRoundSetup(form({ players })).setup?.playerOrder, undefined, "no order chosen = list order");
});

test("Stableford Change Points (owner 2026-12-01): off = standard; on = the typed points (blank / odd boxes keep standard)", async () => {
  const { stablefordPointValues } = await import("./roundSetupForm.ts");
  assert.equal(buildRoundSetup(form({ gameId: "stableford" })).game?.stablefordPoints, undefined);
  assert.deepEqual(buildRoundSetup(form({ gameId: "stableford", changePoints: true, stablefordPoints: ["6", "4", "2", "", "-1"] })).game?.stablefordPoints, [6, 4, 2, 1, -1]);
  assert.deepEqual(stablefordPointValues(["99", "x", "2", "1", "0"]), [4, 3, 2, 1, 0]);
});

test("gameConfigFrom / gameFormOf: the options panel builds a whole game and reads it back (owner 2026-12-02)", async () => {
  const { gameConfigFrom, gameFormOf, gameOptionsOf } = await import("./roundSetupForm.ts");
  const options = { ...gameOptionsOf(null, "vegas"), vegasEachHole: true, net: true, allowance: 90 };
  const config = gameConfigFrom("vegas", options, "2", ["", "", ""], { teams: [0, 1, 0, 1], teamNames: ["A", ""] });
  assert.equal(config.id, "vegas"); assert.equal(config.stake, 2); assert.equal(config.vegasTeams, "hole"); assert.equal(config.allowance, 90);
  assert.deepEqual(config.teams, [0, 1, 0, 1]);
  const back = gameFormOf(config, 4);
  assert.equal(back.stake, "2"); assert.equal(back.options.vegasEachHole, true); assert.deepEqual(back.teams, [0, 1, 0, 1]);
  const nassau = gameConfigFrom("nassau", gameOptionsOf(null, "nassau"), "", ["5", "5", "10"]);
  assert.deepEqual(nassau.nassauStakes, [5, 5, 10]);
  assert.deepEqual(gameFormOf(nassau, 2).nassau, ["5", "5", "10"]);
});

test("a Shotgun start hole is saved on an 18-hole round only (owner 2026-12-30)", () => {
  assert.equal(buildRoundSetup(form({ startHole: 7 })).setup?.startHole, 7);
  assert.equal(buildRoundSetup(form({ startHole: 10 })).setup?.startHole, 10);
  assert.equal(buildRoundSetup(form({ startHole: 1 })).setup?.startHole, undefined);
  assert.equal(buildRoundSetup(form({ startHole: 19 })).setup?.startHole, undefined);
  assert.equal(buildRoundSetup(form({ holes: "front", startHole: 7 })).setup?.startHole, undefined);
});
