import { test } from "node:test";
import assert from "node:assert/strict";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import { GAMES, gameDef, hasBonuses, allowsDoubles, type GameId, type HoleInput } from "./roundGames.ts";
import { gameConfigFrom, gameOptionsOf } from "./roundSetupForm.ts";
import { holePickMissing } from "./roundScoring.ts";
import {
  TRIP_GAMES, groupOf, groupPnl, meOn, myTripMoney, noTripGames, organizerGames, tripGameResult, tripGameSettled, tripGamesHidden, tripWolves, type TripGame,
} from "./tripGames.ts";

/**
 * Trip games, end to end (owner 2026-12-10: "test it all in a trip"): multi-round trips with tee-time groups, each
 * round with its own competition format (match play, one-ball, stroke, out of the competition). Per round the organizer
 * turns on games (Settings → Games, which leaves out clashing ones), every group gets its copies, and players add their
 * own (New Game, also filtered). Then the round is played hole by hole with every pick the scorecard asks for. Checked at
 * every stage: no clashing game is ever offered or made, each game's money adds to $0, the group P&L leaderboard adds to
 * $0, is in order and matches each card, "Settled" only once every score and pick is in, and a finished round's games
 * read exactly the same from a later round (Settled tab) as on the day.
 */

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const cents = (n: number) => Math.round(n * 100) / 100 + 0;
const sum = (xs: number[]) => cents(xs.reduce((a, b) => a + b, 0));
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

type Comp = { format: string; matchType: "Match Play" | "Stroke Play" } | null;
const COMPS: Comp[] = [
  { format: "Singles", matchType: "Match Play" }, { format: "Fourball", matchType: "Match Play" }, { format: "Scramble", matchType: "Match Play" },
  { format: "Alternate Shot", matchType: "Match Play" }, { format: "Chapman", matchType: "Stroke Play" }, { format: "Shamble", matchType: "Match Play" },
  { format: "Counting Scores", matchType: "Stroke Play" }, { format: "Stroke Play", matchType: "Stroke Play" }, null,
];

/** The trip as the Golf tab sees it on `round`, with earlier rounds kept as round standings (the Settled tab's source). */
function preview(names: string[], tees: string[], cards: Map<string, number[][]>, shown: number, holesIn: (round: number) => number, rounds: number): GolfMatchPreview {
  const rowFor = (name: string, r: number) => ({ position: "1", golfer: { name, hcp: 6 + names.indexOf(name) * 3, thru: "", score: "", teeTime: tees[names.indexOf(name)], course: "" },
    total: "", thru: "", today: "", netTotal: "", netToday: "", holes: PAR.map((_, h) => (h < holesIn(r) ? cards.get(name)![r - 1][h] : null)) });
  return {
    round: shown, roundCount: rounds, course: "Test", roundDate: "2027-10-14", format: "Fourball", handicap: false, par: PAR,
    sides: [{ name: "Maroon", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }, { name: "Gold", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }],
    matches: [], leaderboard: names.map((n) => rowFor(n, shown)),
    roundStandings: Array.from({ length: shown - 1 }, (_, i) => ({ round: i + 1, standingsRound: i + 1, par: PAR, format: "Fourball", leaderboard: names.map((n) => rowFor(n, i + 1)) })),
  } as unknown as GolfMatchPreview;
}

/** A game made on New Game: Play's options with a stake, as the screen saves it. */
function madeGame(id: GameId, round: number, players: string[], r: () => number, key: string): TripGame {
  const def = gameDef(id);
  const options = { ...gameOptionsOf(null, id), ...(hasBonuses(id) ? { birdiesDouble: r() < 0.4, eaglesTriple: r() < 0.3 } : {}), ...(allowsDoubles(id) ? { doubles: r() < 0.5 } : {}),
    ...(id === "vegas" ? { vegasEachHole: r() < 0.4 } : {}), ...(id === "wolf" ? { wolfLosing: r() < 0.4 } : {}) };
  const teams = players.map((_, i) => (i < players.length / 2 ? 0 : 1));
  const config = gameConfigFrom(id, options, "2", ["1", "1", "2"], def.teams ? { teams, teamNames: ["", ""] } : undefined);
  return { key, round, players, inputs: [], started: true, config };
}

/** The scorecard's taps for a game on hole h (Wolf partner, Daytona spots, Vegas pair, BBB, Snake, doubles). */
function tap(game: TripGame, h: number, wolf: number | undefined, r: () => number): HoleInput {
  const n = game.players.length, any = () => Math.floor(r() * n), c = game.config, input: HoleInput = {};
  if (c.id === "wolf" && wolf !== undefined) { const others = game.players.map((_, i) => i).filter((i) => i !== wolf); input.wolfPartner = r() < 0.25 ? null : others[Math.floor(r() * others.length)]; }
  if (c.id === "daytona") { const p = [0, 1, 2, 3, 4].sort(() => r() - 0.5); input.daytona = { left: [p[0], p[1]], middle: p[2], right: [p[3], p[4]] }; }
  if (c.id === "vegas" && c.vegasTeams === "hole") { const p = [0, 1, 2, 3].sort(() => r() - 0.5); input.vegasLeft = [p[0], p[1]]; }
  if (c.id === "bbb") input.bbb = { bingo: any(), bango: any(), bongo: any() };
  if (c.id === "snake" && r() < 0.3) input.snakePutts = [any()];
  if (c.doubles && r() < 0.2) input.doubled = true;
  return input;
}

const reached = { trips: 0, games: 0, organizer: 0, own: 0, settled: 0, laterView: 0, pnlRows: 0, oneBallEmpty: 0, clashBlocked: 0 };

for (let seed = 1; seed <= 60; seed++) {
  const r = rng(seed * 977);
  const size = [6, 8, 10, 12, 16][Math.floor(r() * 5)];
  const rounds = 1 + Math.floor(r() * 4);
  const comps = Array.from({ length: rounds }, () => COMPS[Math.floor(r() * COMPS.length)]);
  test(`trip #${seed}: ${size} players · ${comps.map((c) => c ? c.format : "not in comp").join(" / ")}`, () => {
    reached.trips++;
    const names = Array.from({ length: size }, (_, i) => `Golfer${i + 1}`);
    // Tee times in groups of 4 (the last group can be 2–5).
    const tees = names.map((_, i) => `${8 + Math.floor(Math.min(i, size - (size % 4 === 1 ? 5 : 1)) / 4)}:00 AM`);
    const cards = new Map(names.map((n, p) => [n, Array.from({ length: rounds }, () => PAR.map((par) => Math.max(1, par + Math.floor(r() * 4) - 1 + (p % 4 === 3 ? 1 : 0))))]));
    const me = names[Math.floor(r() * size)];

    // Organizer → Settings → Games: per round, only games that don't clash (the Settings list), some switched on.
    const allocations: Record<string, GameId[]> = {};
    comps.forEach((comp, i) => {
      const hidden = tripGamesHidden(comp);
      const offered = TRIP_GAMES.filter((g) => !hidden.includes(g.id));
      if (noTripGames(comp)) { assert.equal(offered.length, 0, "a one-ball round offers no games"); reached.oneBallEmpty++; }
      if (comp?.matchType === "Match Play" && !noTripGames(comp)) for (const id of ["match", "nassau", "bestball"]) { assert.ok(!offered.some((g) => g.id === id), `${id} offered in a match play round`); reached.clashBlocked++; }
      allocations[String(i + 1)] = offered.filter(() => r() < 0.3).map((g) => g.id);
    });

    for (let round = 1; round <= rounds; round++) {
      const comp = comps[round - 1];
      const day = preview(names, tees, cards, round, (x) => (x < round ? 18 : 0), rounds);
      const mine = meOn(day, me);
      assert.equal(mine, me, "I'm found on the trip by name");
      const group = groupOf(day, me);
      assert.equal(group[0], me, "me first in my group");
      assert.ok(group.length >= 2 && group.length <= 5, `group of ${group.length}`);

      // My group's games: the organizer's (made once) plus one I add on New Game, from the games offered this round.
      let games: TripGame[] = organizerGames({ [round]: allocations[String(round)] }, group, []);
      assert.deepEqual(organizerGames({ [round]: allocations[String(round)] }, group, games), [], "the organizer's games are made only once");
      for (const g of games) {
        assert.ok(!tripGamesHidden(comp).includes(g.config.id), `organizer game ${g.config.id} clashes with ${comp?.format}`);
        assert.ok(gameDef(g.config.id).players.includes(g.players.length), `${g.config.id} made for ${g.players.length}`);
        reached.organizer++;
      }
      // Organizer team games need teams picked first; started as New Game does.
      games = games.map((g) => ({ ...g, started: true }));
      const offered = TRIP_GAMES.filter((g) => !tripGamesHidden(comp).includes(g.id) && g.players.includes(group.length));
      if (offered.length) { const pick = offered[Math.floor(r() * offered.length)]; games.push(madeGame(pick.id, round, group, r, `own-${round}`)); reached.own++; }

      // Play the round hole by hole; the scorecard asks for each game's picks.
      for (let holes = 0; holes <= 18; holes++) {
        const now = preview(names, tees, cards, round, (x) => (x < round ? 18 : x === round ? holes : 0), rounds);
        const results = games.map((g) => tripGameResult(now, g));
        results.forEach((res, i) => {
          if (!res) { assert.equal(holes, 0, `${games[i].config.id}: no result after ${holes} holes`); return; }
          assert.ok(!/NaN|Infinity/.test(JSON.stringify(res)), `${games[i].config.id}: NaN`);
          if (res.playerMoney) assert.equal(sum(res.playerMoney), 0, `${games[i].config.id} after ${holes}: money ${JSON.stringify(res.playerMoney)}`);
          for (const name of games[i].players) assert.equal(myTripMoney(res, games[i].players, name), res.playerMoney ? res.playerMoney[games[i].players.indexOf(name)] : null, "my money = my share");
          // Settled only once every hole and every pick is in.
          const settled = tripGameSettled(now, games[i]);
          if (holes < 18) assert.equal(settled, false, `${games[i].config.id} settled after ${holes} holes`);
        });
        // The group P&L leaderboard: everyone in the group, best first, adds to $0, equals the cards.
        const pnl = groupPnl(group, games, results);
        assert.equal(pnl.length, group.length);
        for (let i = 1; i < pnl.length; i++) assert.ok(pnl[i - 1].money >= pnl[i].money, "P&L in order");
        assert.equal(sum(pnl.map((p) => p.money)), 0, `P&L after ${holes} holes doesn't add to $0`);
        for (const row of pnl) assert.equal(row.money, sum(games.map((g, i) => myTripMoney(results[i], g.players, row.name) ?? 0)), `${row.name}'s P&L ≠ their games`);
        reached.pnlRows += pnl.length;
        if (holes === 18) break;
        // Tap this hole's picks (Wolf needs to know whose turn it is).
        games = games.map((g) => {
          const wolf = g.config.id === "wolf" ? tripWolves(now, g)[holes] : undefined;
          if (g.config.id === "wolf") assert.ok(wolf !== undefined && wolf >= 0 && wolf < g.players.length, "a Wolf every hole");
          const inputs = [...g.inputs]; inputs[holes] = tap(g, holes, wolf, r);
          return { ...g, inputs };
        });
      }
      // Round over: every game is settled, and from the next round (Settled tab) reads exactly the same.
      const done = preview(names, tees, cards, round, (x) => (x <= round ? 18 : 0), rounds);
      const later = preview(names, tees, cards, Math.min(rounds, round + 1), (x) => (x <= round ? 18 : 0), rounds);
      for (const g of games) {
        assert.equal(tripGameSettled(done, g), true, `${g.config.id} isn't settled after the round (missing pick: ${g.inputs.some((x, h) => h < 18 && holePickMissing(g.config, x))})`);
        reached.settled++;
        if (round < rounds) {
          assert.deepEqual(tripGameResult(later, g)?.playerMoney, tripGameResult(done, g)?.playerMoney, `${g.config.id}: money changes when viewed from round ${round + 1}`);
          assert.equal(tripGameSettled(later, g), true, `${g.config.id} not settled from round ${round + 1}`);
          reached.laterView++;
        }
        reached.games++;
      }
    }
  });
}

test("a game the organizer switched on before the round became match play / one-ball isn't made", () => {
  const group = ["A", "B", "C", "D"];
  const made = organizerGames({ 2: ["match", "skins", "wolf"] }, group, [], () => ({ format: "Singles", matchType: "Match Play" }));
  assert.deepEqual(made.map((g) => g.config.id).sort(), ["skins", "wolf"]);
  assert.deepEqual(organizerGames({ 2: ["skins"] }, group, [], () => ({ format: "Scramble", matchType: "Match Play" })), []);
});

test("every trip game is offered somewhere, and the clash rules leave out exactly what they should", () => {
  const everywhere = new Set(COMPS.flatMap((c) => TRIP_GAMES.filter((g) => !tripGamesHidden(c).includes(g.id)).map((g) => g.id)));
  for (const g of TRIP_GAMES) assert.ok(everywhere.has(g.id), `${g.name} is never offered`);
  assert.equal(GAMES.filter((g) => !TRIP_GAMES.includes(g)).length, 6, "Stroke Play, Stableford and the 4 team formats stay off trips");
});

test("the trip-game checks really ran", () => {
  console.log(JSON.stringify(reached));
  assert.ok(reached.games >= 100 && reached.organizer >= 30 && reached.own >= 50 && reached.settled >= 100 && reached.laterView >= 30 && reached.oneBallEmpty >= 5 && reached.clashBlocked >= 10, JSON.stringify(reached));
});
