import assert from "node:assert/strict";
import test from "node:test";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import { scoreGame } from "./roundGames";
import { tripGameRound, tripGameSettled, currentHole, gameCourse, gamePlayers, gameStrokes, groupOf, holesThru, meOn } from "./tripGames";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const golfer = (name: string, teeTime = "", hcp = 0) => ({ name, hcp, thru: "", score: "", teeTime, course: "" });
const row = (name: string, teeTime: string, holes: (number | null)[]) => ({ position: "1", golfer: golfer(name, teeTime, 10), total: "", thru: "", today: "", netTotal: "", netToday: "", holes });
const scores = (list: number[]) => PAR.map((_, h) => list[h] ?? null);
function trip(teeTimes: boolean): GolfMatchPreview {
  const t = (time: string) => teeTimes ? time : "";
  return { round: 2, roundCount: 3, course: "Test", roundDate: "2027-01-02", format: "Fourball", handicap: false, par: PAR,
    sides: [{ name: "Maroon", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }, { name: "White", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }],
    matches: [
      { left: { golfers: [golfer("Cam"), golfer("Drew")] }, right: { golfers: [golfer("Cade"), golfer("Luke")] }, gross: null, net: null },
      { left: { golfers: [golfer("Pete"), golfer("Hugo")] }, right: { golfers: [golfer("Kyle"), golfer("Quez")] }, gross: null, net: null },
    ],
    leaderboard: [
      row("Cam", t("8:00 AM"), scores([4, 5, 3])), row("Drew", t("8:00 AM"), scores([5, 4, 3])), row("Cade", t("8:00 AM"), scores([4, 6, 2])),
      row("Luke", t("8:00 AM"), scores([5, 5])), row("Pete", t("8:10 AM"), scores([4])), row("Hugo", t("8:10 AM"), []), row("Kyle", t("8:10 AM"), []), row("Quez", t("8:10 AM"), []),
    ] };
}

test("my group: my tee time, me first; without tee times, the players in my match", () => {
  assert.equal(meOn(trip(true)), "Cam");
  assert.equal(meOn(trip(true), "Someone Else"), "Cam", "a name that isn't on the trip falls back");
  assert.equal(meOn(trip(true), " Luke "), "Luke", "the signed-in player, matched by name");
  assert.deepEqual(groupOf(trip(true), "Luke"), ["Luke", "Cam", "Drew", "Cade"]);
  assert.deepEqual(groupOf(trip(true), "Cam"), ["Cam", "Drew", "Cade", "Luke"]);
  assert.deepEqual(groupOf(trip(false), "Pete"), ["Pete", "Hugo", "Kyle", "Quez"]);
});

test("scores come from the scorecard for the game's round only; current hole is the first one someone hasn't scored", () => {
  const m = trip(true);
  const strokes = gameStrokes(m, { round: 2, players: ["Cam", "Drew", "Cade", "Luke"] });
  assert.deepEqual(strokes.map((r) => r.slice(0, 3)), [[4, 5, 3], [5, 4, 3], [4, 6, 2], [5, 5, null]]);
  assert.equal(currentHole(strokes, 18), 2);
  assert.equal(holesThru(strokes, 18), 2);
  assert.ok(gameStrokes(m, { round: 1, players: ["Cam"] })[0].every((s) => s === null), "another round has no scores yet");
});

test("same rules as Play: a trip game's standings are exactly Play's scoreGame on the scorecard", () => {
  const m = trip(true), names = ["Cam", "Drew", "Cade", "Luke"];
  const strokes = gameStrokes(m, { round: 2, players: names });
  const config = { id: "wolf" as const, net: false, birdiesDouble: false };
  const inputs = [{ wolfPartner: 2 }, { wolfPartner: null }];
  const result = scoreGame(config, gamePlayers(m, names), gameCourse(m), [0, 18], strokes, inputs);
  assert.equal(result.standings.length, 4);
  // Hole 1: Wolf Cam picks Cade; Cam + Cade (best 4) beat Drew + Luke (best 5): +2 each, −2 each.
  // Hole 2: Drew is the Wolf and goes alone; his 4 beats everyone: +1 from each of 3 = +3 (Lone Wolf not doubled, owner 2026-12-13), the rest −1.
  const value = (name: string) => result.standings.find((s) => s.label === name)?.value;
  assert.deepEqual([value("Cam"), value("Drew"), value("Cade"), value("Luke")], ["+1", "+1", "+1", "-3"]);
});

test("Snake from the scorecard: whoever 3-putted holds it; a hole with no 3-putt leaves it where it was", async () => {
  const { snakeFromPutts } = await import("./tripGames");
  const m = trip(true);
  m.leaderboard = m.leaderboard.map((row) => ({ ...row, putts: row.golfer.name === "Drew" ? [3, 2, 2] : row.golfer.name === "Luke" ? [2, 3, 2] : [2, 2, 2] }));
  const inputs = snakeFromPutts(m, { round: 2, players: ["Cam", "Drew", "Cade", "Luke"] });
  assert.deepEqual(inputs.slice(0, 3), [{ snake: 1 }, { snake: 3 }, {}]);
  const result = scoreGame({ id: "snake", net: false, birdiesDouble: false }, gamePlayers(m, ["Cam", "Drew", "Cade", "Luke"]), gameCourse(m), [0, 18],
    gameStrokes(m, { round: 2, players: ["Cam", "Drew", "Cade", "Luke"] }), inputs);
  assert.equal(result.note, "Luke has the snake · 2 3-putts", "Snake shows the count since the pot change (owner 2026-12-01)");
});

test("Vegas hole by hole: with the same teams all round it matches Play's Vegas exactly; changing teams on a hole changes only that hole", async () => {
  const { vegasByHole } = await import("./tripGames");
  const m = trip(true), names = ["Cam", "Drew", "Cade", "Luke"];
  const strokes = gameStrokes(m, { round: 2, players: names }), players = gamePlayers(m, names);
  const config = { id: "vegas" as const, net: false, birdiesDouble: false, teams: [0, 0, 1, 1] };
  const play = scoreGame(config, players, gameCourse(m), [0, 18], strokes, []);
  const trip1 = vegasByHole({ key: "v", round: 2, players: names, inputs: [], config }, players, gameCourse(m), strokes);
  assert.deepEqual(trip1.standings.map((s) => [s.label, s.value]), play.standings.map((s) => [s.label, s.value]));
  const swapped = vegasByHole({ key: "v", round: 2, players: names, inputs: [{}, { teams: [0, 1, 0, 1] }], config }, players, gameCourse(m), strokes);
  const byName = (r: typeof trip1) => Object.fromEntries(r.standings.map((s) => [s.label, s.value]));
  // Hole 2 (par 5): Drew's 4 is a birdie, so the other side's number flips (56 → 65): 65 − 45 = 20 from each opponent.
  assert.deepEqual(byName(trip1), { Cam: "+40", Drew: "+40", Cade: "-40", Luke: "-40" });
  assert.deepEqual(byName(swapped), { Cam: "-40", Drew: "+40", Cade: "-40", Luke: "+40" }, "Drew & Luke win hole 2 with the swapped teams");
});

test("organizer games: each round's games become my group's games, sized to fit, made once", async () => {
  const { organizerGames } = await import("./tripGames");
  const group = ["Cam", "Drew", "Cade", "Luke"];
  const made = organizerGames({ "1": ["wolf", "nines", "daytona"], "2": ["match"] }, group, []);
  assert.deepEqual(made.map((g) => [g.round, g.config.id, g.players.length, g.started]), [[1, "wolf", 4, true], [1, "nines", 3, true], [2, "match", 4, false]],
    "Daytona needs 5 so it's skipped; Nines takes 3; Match Play waits for teams");
  assert.equal(organizerGames({ "1": ["wolf"] }, group, made).length, 0, "already made");
});

test("games settle only with every participant score and keep their own historical round", () => {
  const m = trip(true);
  const game = { key: "history", round: 2, config: { id: "skins" as const, net: false, birdiesDouble: false }, players: ["Cam", "Drew"], inputs: [], started: true };
  assert.equal(tripGameSettled(m, game), false);
  const completed = { ...m, leaderboard: m.leaderboard.map(r => ({ ...r, holes: PAR.map(() => 4) })) };
  assert.equal(tripGameSettled(completed, game), true);
  assert.equal(tripGameSettled(completed, { ...game, config: { ...game.config, id: "wolf" }, inputs: [] }), false);
  const later = { ...m, round: 3, roundStandings: [{ round: 2, par: PAR, leaderboard: completed.leaderboard }] };
  assert.equal(tripGameSettled(later, game), true);
  assert.deepEqual(gameStrokes(tripGameRound(later, game), game), [PAR.map(() => 4), PAR.map(() => 4)]);
  assert.equal(tripGameSettled({ ...later, roundStandings: [] }, game), false);
  assert.equal(tripGameSettled(completed, { ...game, players: ["Missing"] }), false);
  assert.equal(tripGameSettled(completed, { ...game, players: [] }), false);
  const corrected = { ...completed, leaderboard: completed.leaderboard.map(r => ({ ...r, holes: [...r.holes.slice(0, 17), null] })) };
  assert.equal(tripGameSettled(corrected, game), false);
});

test("trip games score like Play (owner 2026-12-02): Skins pot money, my P&L", async () => {
  const { tripGameResult, myTripMoney } = await import("./tripGames");
  const m = trip(true);
  const game = { key: "g", round: 2, players: ["Cam", "Drew", "Cade"], inputs: [], started: true, config: { id: "skins" as const, net: false, birdiesDouble: false, stake: 10 } };
  const result = tripGameResult(m, game);
  assert.ok(result?.playerMoney, "money per player");
  assert.equal(result!.playerMoney!.reduce((a, b) => a + b, 0), 0, "money balances");
  assert.equal(myTripMoney(result, game.players, "Cade"), result!.playerMoney![2]);
  assert.equal(myTripMoney(result, game.players, "Nobody"), null);
  assert.equal(tripGameResult({ ...m, leaderboard: [] }, game), null);
});

test("games that clash with the trip are left out per round (owner 2026-12-10)", async () => {
  const { tripGamesHidden, noTripGames, NOT_ON_TRIPS } = await import("./tripGames.ts");
  const { GAMES } = await import("./roundGames.ts");
  assert.deepEqual(tripGamesHidden(null), NOT_ON_TRIPS, "a round outside the competition: only the usual ones out");
  const matchRound = tripGamesHidden({ format: "Singles", matchType: "Match Play" });
  for (const id of ["match", "nassau", "bestball"]) assert.ok(matchRound.includes(id as never), `${id} is out in a match play round`);
  assert.ok(!matchRound.includes("skins") && !matchRound.includes("wolf"), "Skins and Wolf still allowed");
  assert.ok(!tripGamesHidden({ format: "Counting Scores", matchType: "Stroke Play" }).includes("match"), "a stroke round keeps Match Play");
  for (const f of ["Scramble", "Alternate Shot", "Chapman"]) { assert.equal(tripGamesHidden({ format: f, matchType: "Match Play" }).length, GAMES.length, `${f}: no games`); assert.equal(noTripGames({ format: f }), true); }
  assert.equal(noTripGames({ format: "Shamble" }), false, "Shamble: everyone plays their own ball after the drive");
});

test("the group's P&L: each player's $ across the games, best first, adds to $0", async () => {
  const { groupPnl } = await import("./tripGames.ts");
  const games = [{ players: ["A", "B", "C"] }, { players: ["A", "B"] }];
  const results = [{ title: "", standings: [], playerMoney: [6, -3, -3] }, { title: "", standings: [], playerMoney: [-2, 2] }, ];
  const rows = groupPnl(["A", "B", "C", "D"], games, results);
  assert.deepEqual(rows, [{ name: "A", money: 4 }, { name: "D", money: 0 }, { name: "B", money: -1 }, { name: "C", money: -3 }]);
  assert.equal(rows.reduce((a, r) => a + r.money, 0), 0);
});

test("trip side games (owner 2026-12-17): greenie / drive / pin $ add into each player's money; holes default to par 3s / par 5s", async () => {
  const { tripGameResult, myTripMoney, tripSideGamesOf } = await import("./tripGames");
  const m = trip(true);
  const inputs = PAR.map(() => ({}) as Record<string, unknown>);
  inputs[1] = { longestDrive: 0 }; // hole 2 (par 5): Cam's drive
  inputs[2] = { greenie: 2, closestPin: 2 }; // hole 3 (par 3): Cade's greenie and closest
  const game = { key: "g", round: 2, players: ["Cam", "Drew", "Cade"], inputs, started: true,
    config: { id: "skins" as const, net: false, birdiesDouble: false, sideGames: { greenies: { value: 5 }, longestDrive: { value: 10, holes: [] }, closestPin: { value: 2, holes: [] } } } };
  const side = tripSideGamesOf(game, PAR)!;
  assert.deepEqual(side.longestDrive!.holes, [2, 8, 13, 18], "every par 5");
  assert.deepEqual(side.closestPin!.holes, [3, 7, 12, 16], "every par 3");
  const result = tripGameResult(m, game);
  // No stake on the skins game, so the money is all side games: Cam +20 drive, Cade +10 greenie +4 pin, Drew pays all three.
  assert.equal(myTripMoney(result, game.players, "Cam"), 20 - 5 - 2);
  assert.equal(myTripMoney(result, game.players, "Cade"), -10 + 10 + 4);
  assert.equal(myTripMoney(result, game.players, "Drew"), -10 - 5 - 2);
  assert.equal(result!.playerMoney!.reduce((a, b) => a + b, 0), 0, "money balances");
});

test("side games on their own (owner 2026-12-17): no game, just greenie / drive / pin money", async () => {
  const { tripGameResult, myTripMoney, isSideOnly } = await import("./tripGames");
  const m = trip(true);
  const inputs = PAR.map(() => ({}) as Record<string, unknown>);
  inputs[2] = { greenie: 1 }; // hole 3 (par 3): Drew's greenie
  const game = { key: "s", round: 2, players: ["Cam", "Drew", "Cade"], inputs, started: true,
    config: { id: "stroke" as const, net: false, birdiesDouble: false, sideGames: { greenies: { value: 5 } } } };
  assert.equal(isSideOnly(game), true);
  const result = tripGameResult(m, game);
  assert.equal(result!.title, "Side Games");
  assert.deepEqual(result!.standings, [], "no Stroke Play standings");
  assert.equal(myTripMoney(result, game.players, "Drew"), 10);
  assert.equal(myTripMoney(result, game.players, "Cam"), -5);
});

test("my money hole by hole (owner 2026-12-17): adds up to my game total, side games included", async () => {
  const { tripGameResult, myTripMoney, tripMoneyByHole } = await import("./tripGames");
  const m = trip(true);
  const inputs = PAR.map(() => ({}) as Record<string, unknown>);
  inputs[2] = { greenie: 2 };
  const game = { key: "g", round: 2, players: ["Cam", "Drew", "Cade"], inputs, started: true,
    config: { id: "skins" as const, net: false, birdiesDouble: false, stake: 10, sideGames: { greenies: { value: 5 } } } };
  const result = tripGameResult(m, game);
  for (const name of game.players) {
    const byHole = tripMoneyByHole(m, game, name)!;
    assert.equal(byHole.length, 18);
    const sum = Math.round(byHole.reduce<number>((a, v) => a + (v ?? 0), 0) * 100) / 100;
    assert.equal(sum, myTripMoney(result, game.players, name), `${name}'s holes add up to their total`);
  }
  assert.equal(tripMoneyByHole(m, game, "Nobody"), null);
});
