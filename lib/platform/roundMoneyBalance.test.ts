import { test } from "node:test";
import assert from "node:assert/strict";
import type { PersonalRoundSetup } from "./personalRound.ts";
import { roundGameView, type BoardPerson } from "./roundBoard.ts";
import { allowsDoubles, GAMES, hasBonuses, moneyByHole, scoreGame, type GameConfig, type GameId, type HoleInput } from "./roundGames.ts";
import { sideGameMoney, type SideGames } from "./sideGames.ts";
import { formatCompetes } from "./roundSetupForm.ts";

/**
 * Money check (owner 2026-12-10: "test if all the money adds up for each game, and greenies / closest to the pin / long
 * drive settle correctly at the end"): every game, every player count, many random rounds. For each: the game's money
 * adds to $0, its hole-by-hole money adds up to each player's total, side games add to $0 and match their holes, and
 * the leaderboard's $ (game + side games) equals the sum of every hole's $.
 */

const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4];
const SI = [7, 11, 15, 1, 3, 13, 9, 17, 5, 8, 12, 16, 2, 4, 14, 10, 18, 6];
const cents = (n: number) => Math.round(n * 100) / 100 + 0; // + 0 turns −0 into 0
const sum = (xs: number[]) => cents(xs.reduce((a, b) => a + b, 0));

/** A small seeded random, so a failure can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

const TEAM_SPLIT = (n: number) => Array.from({ length: n }, (_, i) => (i < Math.ceil(n / 2) ? 0 : 1));

function randomRound(id: GameId, n: number, seed: number) {
  const r = rng(seed);
  const pick = (k: number) => Math.floor(r() * k);
  const strokes = Array.from({ length: n }, () => PAR.map((p) => Math.max(1, p + pick(5) - 2)));
  const inputs: HoleInput[] = PAR.map((p) => {
    const input: HoleInput = {};
    if (id === "wolf") { const partner = pick(n + 1); input.wolfPartner = partner === n ? null : partner; }
    if (id === "daytona") { const order = [0, 1, 2, 3, 4].sort(() => r() - 0.5); input.daytona = { left: [order[0], order[1]], middle: order[2], right: [order[3], order[4]] }; }
    if (id === "bbb") input.bbb = { bingo: pick(n), bango: pick(n), bongo: pick(n) };
    if (id === "snake" && r() < 0.4) input.snakePutts = [pick(n)];
    if (r() < 0.25) input.doubled = true;
    // Side games: a winner, or (greenie) nobody = carry over.
    if (p === 3) { const g = pick(n + 1); input.greenie = g === n ? null : g; input.closestPin = pick(n); }
    if (p === 5) input.longestDrive = pick(n);
    return input;
  });
  const handicaps = Array.from({ length: n }, () => pick(25));
  const game: GameConfig = {
    id, net: r() < 0.5, birdiesDouble: hasBonuses(id) && r() < 0.5, eaglesTriple: hasBonuses(id) && r() < 0.5,
    doubles: allowsDoubles(id) && r() < 0.7, stake: 1 + pick(10),
    // Team formats only compete 2 v 2 (formatCompetes); otherwise everyone is one team, as setup saves it.
    ...(GAMES.find((g) => g.id === id)!.teams ? { teams: GAMES.find((g) => g.id === id)!.teamFormat && n !== 4 ? new Array<number>(n).fill(0) : TEAM_SPLIT(n) } : {}),
    ...(id === "nassau" ? { nassauStakes: [1 + pick(10), 1 + pick(10), 1 + pick(10)] as [number, number, number], autoPress: r() < 0.5, ...(r() < 0.3 ? { nassauScoring: "stroke" as const } : {}) } : {}),
    ...(id === "bbb" ? { bbbStakes: [1 + pick(5), 1 + pick(5), 1 + pick(5)] as [number, number, number] } : {}),
    ...(id === "match" && r() < 0.3 ? { matchPay: "stroke" as const } : {}),
    ...(id === "skins" ? { carryovers: r() < 0.7 } : {}),
    ...(id === "wolf" && r() < 0.5 ? { wolfLast: "losing" as const } : {}),
    ...((id === "scramble" || id === "shamble") && n === 4 && r() < 0.5 ? { formatWinner: "match" as const } : {}),
  };
  const side: SideGames = { greenies: { value: 1 + pick(5) }, longestDrive: { value: 1 + pick(5), holes: [5, 14] }, closestPin: { value: 1 + pick(5), holes: [3, 8, 12, 17] } };
  return { strokes, inputs, handicaps, game, side };
}

const course = { par: PAR, strokeIndex: SI, rating: 72, slope: 130 };

for (const def of GAMES) {
  for (const n of def.players) {
    test(`${def.name}, ${n} players: game money adds to $0 and its holes add up to each total`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const { strokes, inputs, handicaps, game } = randomRound(def.id, n, seed * 97 + n);
        const players = handicaps.map((h, i) => ({ name: `P${i + 1}`, handicap: h }));
        const result = scoreGame(game, players, course, [0, 18], strokes, inputs);
        const money = result.playerMoney;
        if (!money) continue; // games with no $ split per player (none expected with a stake)
        assert.equal(sum(money), 0, `seed ${seed}: game money ${JSON.stringify(money)} doesn't add to $0`);
        const byHole = moneyByHole(game, players, course, [0, 18], strokes, inputs);
        if (byHole) money.forEach((total, p) => assert.equal(sum(byHole[p].map((v) => v ?? 0)), cents(total), `seed ${seed}: P${p + 1}'s holes don't add to their total`));
      }
    });
  }
}

test("every game setup asks a $ for pays it out per player", () => {
  // Setup only asks for a $ when the game isn't a one-ball team format, or is Scramble / Shamble 2 v 2 (formatCompetes).
  const missing = GAMES.flatMap((def) => def.players.filter((n) => !def.teamFormat || formatCompetes(def.id, n, false)).flatMap((n) => {
    const { strokes, inputs, handicaps, game } = randomRound(def.id, n, 5);
    const result = scoreGame(game, handicaps.map((h, i) => ({ name: `P${i + 1}`, handicap: h })), course, [0, 18], strokes, inputs);
    return result.playerMoney ? [] : [`${def.name} (${n})`];
  }));
  assert.deepEqual(missing, []);
});

test("side games: greenies (with carry-overs), longest drive and closest to the pin add to $0 and match their holes", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const n = 2 + (seed % 4);
    const { inputs, side } = randomRound("stroke", n, seed);
    const money = sideGameMoney(side, n, PAR, [0, 18], inputs)!;
    assert.equal(sum(money.total), 0, `seed ${seed}`);
    money.total.forEach((t, p) => assert.equal(sum(money.byHole[p].map((v) => v ?? 0)), cents(t), `seed ${seed} P${p + 1}`));
  }
});

test("side games by hand: a carried greenie pays double, the winner collects from each player", () => {
  // Par 3s are holes 3, 8, 12, 17. Hole 3: nobody (carry). Hole 8: P2 wins → $2 × 2 holes from each of 3 others.
  const inputs: HoleInput[] = PAR.map(() => ({}));
  inputs[2] = { greenie: null }; inputs[7] = { greenie: 1, closestPin: 0 }; inputs[4] = { longestDrive: 2 };
  const m = sideGameMoney({ greenies: { value: 2 }, longestDrive: { value: 3, holes: [5] }, closestPin: { value: 4, holes: [8] } }, 4, PAR, [0, 18], inputs)!;
  // P1: CTP +12, greenie −4, LD −3 = +5. P2: greenie +12, CTP −4, LD −3 = +5. P3: LD +9, −4, −4 = +1. P4: −4 −4 −3 = −11.
  assert.deepEqual(m.total, [5, 5, 1, -11]);
});

for (const def of GAMES) {
  const n = def.players[def.players.length - 1];
  test(`${def.name} on the leaderboard: game + side games $ equals every hole's $ added up`, () => {
    for (let seed = 1; seed <= 15; seed++) {
      const { strokes, inputs, handicaps, game, side } = randomRound(def.id, n, seed * 31);
      const setup = {
        course: { ref: "c", name: "C", place: "", par: PAR, strokeIndex: SI, tees: [] }, tee: { name: "Blue", rating: 72, slope: 130 }, holes: "18",
        stats: false, countForHandicap: false, datePlayed: "2026-12-10", players: [], myHandicap: null, game, sideGames: side,
      } as unknown as PersonalRoundSetup;
      const people: BoardPerson[] = strokes.map((s, i) => ({ key: `p${i}`, name: `P${i + 1}`, handicap: handicaps[i], strokes: s }));
      const view = roundGameView(setup, people, inputs);
      const totals = people.map((_, p) => cents((view.result?.playerMoney?.[p] ?? 0) + (view.extraMoney?.[p] ?? 0)));
      assert.equal(sum(totals), 0, `seed ${seed}: everyone's $ ${JSON.stringify(totals)} doesn't add to $0`);
      if (view.holeMoney) totals.forEach((t, p) => assert.equal(sum(view.holeMoney![p].map((v) => v ?? 0)), t, `seed ${seed}: P${p + 1}'s P&L row doesn't add to their $`));
    }
  });
}
