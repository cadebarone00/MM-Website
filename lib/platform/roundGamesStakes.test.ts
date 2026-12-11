import { test } from "node:test";
import assert from "node:assert/strict";
import { courseHandicap, pairwiseMoney, scoreGame, stakeUnit, type GameConfig } from "./roundGames.ts";

// --- Play a round, round 2 (owner request 2026-11-21): stakes, eagles triple, carryovers, allowance, Nassau presses ---

const par = Array.from({ length: 18 }, () => 4);
const course = { par, rating: null, slope: null };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, handicap: null }));
const range: [number, number] = [0, 18];
/** Rows of 18 strokes, all `base`, with some holes changed: { [player]: { [hole]: strokes } }. */
function card(n: number, changes: Record<number, Record<number, number>> = {}, base = 4) {
  return Array.from({ length: n }, (_, p) => par.map((_, h) => changes[p]?.[h] ?? base));
}
const money = (result: ReturnType<typeof scoreGame>) => Object.fromEntries(result.standings.map((s) => [s.label, s.money]));
const config = (part: Partial<GameConfig> & Pick<GameConfig, "id">): GameConfig => ({ net: false, birdiesDouble: false, ...part });

test("money always adds up to zero, settled between every pair", () => {
  // P0 is 2 ahead of P1 and 3 ahead of P2 → 5 × $5; P1: −2 + 1; P2: −3 − 1.
  assert.deepEqual(pairwiseMoney([3, 1, 0], 5), [25, -5, -20]);
  assert.equal(pairwiseMoney([7, 2, 2, 9], 2.5).reduce((a, b) => a + b, 0), 0);
});

test("skins: $ per person into a pot, split across the skins won (owner 2026-12-01); no birdie / eagle bonus", () => {
  // Hole 1: P0 birdie wins 1 skin. Hole 2: P1 eagle wins 1 skin. Everything else tied → carries.
  // $5 each → $15 pot; 2 skins won → $7.50 a skin.
  const strokes = card(3, { 0: { 0: 3 }, 1: { 1: 2 } });
  const result = scoreGame(config({ id: "skins", birdiesDouble: true, eaglesTriple: true, stake: 5 }), players(3), course, range, strokes);
  assert.deepEqual(result.standings.map((s) => [s.label, s.value]), [["P0", "1 skin"], ["P1", "1 skin"], ["P2", "0 skins"]]);
  assert.deepEqual(money(result), { P0: 2.5, P1: 2.5, P2: -5 });
  assert.equal(result.note, "$15 pot · $7.5 a skin · 16 skins carrying over");
});

test("skins pot: one player takes every skin → they win everyone else's stake; nobody wins yet → no money moves", () => {
  const one = scoreGame(config({ id: "skins", stake: 10 }), players(4), course, range, card(4, { 0: { 0: 3 } }));
  assert.deepEqual(money(one), { P0: 30, P1: -10, P2: -10, P3: -10 });
  const none = scoreGame(config({ id: "skins", stake: 10 }), players(4), course, range, card(4, {}));
  assert.deepEqual(money(none), { P0: 0, P1: 0, P2: 0, P3: 0 });
});

test("skins without carryovers: a tied hole's skin is dead", () => {
  const strokes = card(2, { 0: { 0: 4, 1: 3 } }); // hole 1 tied, hole 2 P0 wins
  const on = scoreGame(config({ id: "skins" }), players(2), course, range, strokes);
  const off = scoreGame(config({ id: "skins", carryovers: false }), players(2), course, range, strokes);
  assert.equal(on.standings[0].value, "2 skins");
  assert.equal(off.standings[0].value, "1 skin");
  assert.equal(off.note, undefined);
});

test("stroke play: $ per stroke between every pair; no stake = no money", () => {
  const strokes = card(3, { 0: { 0: 3 }, 2: { 0: 6 } }); // totals 71, 72, 74
  assert.deepEqual(money(scoreGame(config({ id: "stroke", stake: 1 }), players(3), course, range, strokes)), { P0: 4, P1: 1, P2: -5 });
  assert.equal(scoreGame(config({ id: "stroke" }), players(3), course, range, strokes).standings[0].money, undefined);
});

test("Sixes: $ per hole win — each winner gets the stake, each loser pays it (owner 2026-12-01)", () => {
  const strokes = card(4, { 0: { 0: 3 } }); // A+B beat C+D on hole 1; every other hole tied (carries squashed each third)
  const result = scoreGame(config({ id: "sixes", stake: 2 }), players(4), course, range, strokes);
  assert.deepEqual(money(result), { P0: 2, P1: 2, P2: -2, P3: -2 });
});

test("match play: the stake goes to each winner from each loser", () => {
  const strokes = card(2, { 0: { 0: 3 } });
  const result = scoreGame(config({ id: "match", stake: 10 }), players(2), course, range, strokes);
  assert.deepEqual(money(result), { P0: 10, P1: -10 });
});

test("nassau: separate front / back / overall stakes, and a press when 2 down on a nine", () => {
  // P1 wins holes 1 and 2 (P0 2 down → press from hole 3); P0 wins holes 3, 4, 5: the press goes 2 up after hole 4, so P1
  // (now 2 down in it) gets a press from hole 5. P0 wins the front 1 UP, press 1 by 3 and press 2 by 1.
  const strokes = card(2, { 1: { 0: 3, 1: 3 }, 0: { 2: 3, 3: 3, 4: 3 } });
  const plain = scoreGame(config({ id: "nassau", nassauStakes: [5, 5, 10] }), players(2), course, range, strokes);
  assert.deepEqual(money(plain), { Front: undefined, Back: undefined, Overall: undefined, P0: 15, P1: -15 }, "front $5 + overall $10 to P0");
  const pressed = scoreGame(config({ id: "nassau", nassauStakes: [5, 5, 10], autoPress: true }), players(2), course, range, strokes);
  assert.match(pressed.standings[0].value, /2 presses$/);
  assert.equal(money(pressed).P0, 25, "plus $5 for each press");
});

test("net allowance scales the course handicap; the setup's stake label fits the game", () => {
  assert.equal(courseHandicap(20, course, range), 20);
  assert.equal(courseHandicap(20, course, range, 80), 16);
  assert.equal(courseHandicap(20, course, [0, 9], 90), 9);
  assert.deepEqual(["skins", "stroke", "nassau", "wolf", "snake"].map((id) => stakeUnit(id as GameConfig["id"])), ["person", "stroke", "match", "point", "3-putt"]);
});

test("mid-round doubles: a doubled hole counts twice (and stacks with birdies), only when the game allows doubles", () => {
  const strokes = card(3, { 0: { 0: 3 }, 1: { 1: 3 } }); // P0 birdies hole 1, P1 birdies hole 2
  const inputs = [{ doubled: true }, {}];
  const skins = scoreGame(config({ id: "skins", birdiesDouble: true, doubles: true, stake: 1 }), players(3), course, range, strokes, inputs);
  assert.deepEqual(skins.standings.map((s) => [s.label, s.value]), [["P0", "1 skin"], ["P1", "1 skin"], ["P2", "0 skins"]], "Skins never doubles (pot game, owner 2026-12-01)");
  const wolf = scoreGame(config({ id: "wolf", doubles: true }), players(4), course, range, card(4, { 1: { 0: 3 } }), [{ wolfPartner: 1, doubled: true }]);
  assert.deepEqual(Object.fromEntries(wolf.standings.map((s) => [s.label, s.value])), { P0: "+4", P1: "+4", P2: "-4", P3: "-4" });
});

test("money by hole: each player's P&L per hole adds up to their total", async () => {
  const { moneyByHole } = await import("./roundGames.ts");
  const strokes = card(3, { 0: { 0: 3 }, 1: { 1: 2 } });
  strokes[2][17] = null as unknown as number; // hole 18 not finished for everyone
  const cfg = config({ id: "skins", birdiesDouble: true, eaglesTriple: true, stake: 5 });
  const byHole = moneyByHole(cfg, players(3), course, range, strokes)!;
  // $15 pot. After hole 1 P0 has the only skin (+10, others −5); after hole 2 the pot splits 2 ways ($7.50 a skin).
  assert.deepEqual(byHole.map((row) => row.slice(0, 2)), [[10, -7.5], [-5, 7.5], [-5, 0]]);
  assert.equal(byHole[0][17], null, "an unfinished hole has no P&L yet");
  const total = scoreGame(cfg, players(3), course, range, strokes).playerMoney!;
  byHole.forEach((row, p) => assert.equal(row.reduce<number>((sum, v) => sum + (v ?? 0), 0), total[p]));
  assert.equal(moneyByHole(config({ id: "skins" }), players(3), course, range, strokes), null, "no stake = no P&L");
});

test("Daytona has no Double Bet (owner 2026-12-01): a doubled hole counts once", async () => {
  const { allowsDoubles } = await import("./roundGames.ts");
  assert.equal(allowsDoubles("daytona"), false);
  assert.equal(allowsDoubles("wolf"), true);
  assert.equal(allowsDoubles("skins"), false);
});

test("Vegas, teams picked each hole (owner 2026-12-01): each hole's left pair v the other two; a hole with no pick doesn't score", () => {
  // Hole 1: P0 4, P1 5, P2 5, P3 5 (all par 4 or so). Left pair P0 + P2 = 45 v P1 + P3 = 55 → 10 a hole, from each loser.
  // Hole 2: same scores, left pair P0 + P1 = 45 v P2 + P3 = 55 → +10 to P0 & P1. Hole 3: no pick → nothing.
  const strokes = card(4, { 1: { 0: 5, 1: 5, 2: 5 }, 2: { 0: 5, 1: 5, 2: 5 }, 3: { 0: 5, 1: 5, 2: 5 } }); // P0 4s, everyone else 5s
  const inputs = [{ vegasLeft: [0, 2] }, { vegasLeft: [0, 1] }, {}];
  const r = scoreGame(config({ id: "vegas", vegasTeams: "hole" }), players(4), course, [0, 3], strokes, inputs);
  assert.deepEqual(Object.fromEntries(r.standings.map((s) => [s.label, s.value])), { P0: "+40", P1: "0", P2: "0", P3: "-40" });
});

test("Sixes (owner 2026-12-01): $ per hole win; partners picked per third; ties carry only within a third", async () => {
  const { sixesTeams, stakeUnit } = await import("./roundGames.ts");
  assert.equal(stakeUnit("sixes"), "hole win");
  assert.deepEqual(sixesTeams(0, [0, 18], [3, 1, 2]), [[0, 3], [1, 2]], "1st third: P0 + P3");
  assert.deepEqual(sixesTeams(6, [0, 18], [3, 1, 2]), [[0, 1], [2, 3]], "2nd third: P0 + P1");
  assert.deepEqual(sixesTeams(3, [0, 9]), [[0, 2], [1, 3]], "9 holes: hole 4 is the 2nd third (3 holes each)");
  // Default partners (P1, P2, P3). Hole 1 tie, hole 2 P0+P1 win (2 holes with the carry). Hole 6 tie carries into hole 7?
  // No: hole 7 starts the 2nd third, so the carry is squashed; hole 7 P0+P2 win 1.
  const strokes = card(4, { 2: { 0: 4, 1: 5, 6: 5 }, 3: { 0: 4, 1: 5, 6: 5 }, 1: { 6: 5 } }); // everyone 4 unless set
  // Hole 1 (h0): all 4 → tie. Hole 2 (h1): P2, P3 make 5 → P0+P1 win with the carry (×2). Holes 3–6: ties (carry 4).
  // Hole 7 (h6): new third (P0+P2 v P1+P3): P1 and P3 make 5, P2 5 too → P0 4 is best for P0+P2 (4) v P1+P3 (5) → win 1.
  for (const row of strokes) for (let h = 7; h < 18; h++) row[h] = null as unknown as number; // only 7 holes played
  const r = scoreGame(config({ id: "sixes", stake: 2 }), players(4), course, range, strokes);
  assert.deepEqual(money(r), { P0: 6, P1: 2, P2: -2, P3: -6 });
  assert.equal(r.note, undefined, "no carry left after hole 7");
  const off = scoreGame(config({ id: "sixes", stake: 2, carryovers: false }), players(4), course, range, strokes);
  assert.deepEqual(money(off), { P0: 4, P1: 0, P2: 0, P3: -4 }, "no carryovers: each win is 1 hole");
});

test("Nines (owner 2026-12-01): no Birdies Double / Eagles Triple; the Double Bet still doubles a hole", async () => {
  const { hasBonuses, allowsDoubles } = await import("./roundGames.ts");
  assert.equal(hasBonuses("nines"), false);
  assert.equal(allowsDoubles("nines"), true);
  const strokes = card(3, { 0: { 0: 3 }, 2: { 0: 5 } }); // hole 1: P0 birdie (5), P1 par (3), P2 bogey (1)
  const one = (part: Partial<GameConfig>, inputs: { doubled?: boolean }[] = []) => {
    const rows = strokes.map((row) => row.map((v, h) => (h === 0 ? v : null as unknown as number)));
    return Object.fromEntries(scoreGame(config({ id: "nines", ...part }), players(3), course, range, rows, inputs).standings.map((s) => [s.label, s.value]));
  };
  assert.deepEqual(one({ birdiesDouble: true, eaglesTriple: true }), { P0: "5 pts", P1: "3 pts", P2: "1 pts" }, "birdie doesn't multiply");
  assert.deepEqual(one({ doubles: true }, [{ doubled: true }]), { P0: "10 pts", P1: "6 pts", P2: "2 pts" }, "a doubled hole counts twice");
});

test("Bingo Bango Bongo (owner 2026-12-01): its own $ for each point, won from every other player; no bonuses or doubles; no teams", async () => {
  const { hasBonuses, allowsDoubles, gameDef } = await import("./roundGames.ts");
  assert.equal(hasBonuses("bbb"), false);
  assert.equal(allowsDoubles("bbb"), false);
  assert.equal(gameDef("bbb").teams, false);
  assert.equal(gameDef("nines").teams, false);
  // 3 players. Hole 1: P0 bingo, P1 bango, P0 bongo. Hole 2: P2 bingo (birdie, doubled — neither counts extra).
  const strokes = card(3, { 2: { 1: 3 } });
  const inputs = [{ bbb: { bingo: 0, bango: 1, bongo: 0 } }, { bbb: { bingo: 2 }, doubled: true }];
  const r = scoreGame(config({ id: "bbb", bbbStakes: [1, 2, 3], birdiesDouble: true, doubles: true }), players(3), course, range, strokes, inputs);
  assert.deepEqual(Object.fromEntries(r.standings.map((s) => [s.label, s.value])), { P0: "2 pts", P1: "1 pts", P2: "1 pts" });
  // Bingo $1: P0 1, P2 1 → P0 +1, P2 +1, P1 −2. Bango $2: P1 +4, others −2. Bongo $3: P0 +6, others −3.
  assert.deepEqual(money(r), { P0: 5, P1: -1, P2: -4 });
});

test("Match Play $ per match (owner 2026-12-01): each winner +stake, each loser −stake, 1 v 1 or 2 v 2", () => {
  const two = scoreGame(config({ id: "match", stake: 10 }), players(2), course, range, card(2, { 0: { 0: 3 } }));
  assert.deepEqual(money(two), { P0: 10, P1: -10 });
  const four = scoreGame(config({ id: "match", stake: 10, teams: [0, 0, 1, 1] }), players(4), course, range, card(4, { 0: { 0: 3 } }));
  assert.deepEqual(four.playerMoney, [10, 10, -10, -10]);
});

test("Nassau (owner 2026-12-01): winner by match play or stroke play; $ per 9 (front, back) and $ per match (overall); each player wins / loses the amount once", () => {
  // 2 v 2. Front: side A wins hole 1 by 1 stroke and loses hole 2 by 2 strokes → match play all square, stroke play side B by 1.
  const strokes = card(4, { 0: { 0: 3 }, 2: { 1: 2 } });
  const cfg = (part: Partial<GameConfig>) => config({ id: "nassau", teams: [0, 0, 1, 1], nassauStakes: [5, 5, 10], ...part });
  const match = scoreGame(cfg({}), players(4), course, range, strokes);
  assert.equal(match.standings[0].value, "All square", "front by holes: 1 each");
  assert.deepEqual(match.playerMoney, [0, 0, 0, 0]);
  const stroke = scoreGame(cfg({ nassauScoring: "stroke" }), players(4), course, range, strokes);
  assert.equal(stroke.standings[0].value, "P2 & P3 by 1");
  // Side B wins front ($5), back is all square, overall by 1 stroke ($10): each B player +15, each A player −15.
  assert.deepEqual(stroke.playerMoney, [-15, -15, 15, 15]);
});

test("Match Play Pay Per Stroke (owner 2026-12-01): best-ball totals, each player wins / loses the difference × stake; Best Ball left the list", async () => {
  const { GAME_GROUPS } = await import("./roundSetupForm.ts");
  assert.equal(GAME_GROUPS.flatMap((g) => g.ids).includes("bestball"), false);
  // A & B: P0 makes 3 on hole 1 → team 71 over 18. C & D: P2 makes 6 on hole 2, P3 5 → team 73.
  const strokes = card(4, { 0: { 0: 3 }, 2: { 1: 6 }, 3: { 1: 5 } });
  const r = scoreGame(config({ id: "match", matchPay: "stroke", stake: 2, teams: [0, 0, 1, 1] }), players(4), course, range, strokes);
  assert.equal(r.note, "P0 & P1 by 2");
  assert.deepEqual(r.playerMoney, [4, 4, -4, -4]);
  const solo = scoreGame(config({ id: "match", matchPay: "stroke", stake: 1 }), players(2), course, range, card(2, { 1: { 0: 6 } }));
  assert.deepEqual(solo.playerMoney, [2, -2], "1 v 1: plain stroke totals");
});

test("Snake (owner 2026-12-01): $ per 3-putt into a pot; the last 3-putter pays it, split between everyone else; no other bets", async () => {
  const { hasBonuses, allowsDoubles, stakeUnit } = await import("./roundGames.ts");
  assert.equal(stakeUnit("snake"), "3-putt");
  assert.equal(hasBonuses("snake") || allowsDoubles("snake"), false);
  // 4 players, $2: hole 1 P1 3-putts, hole 5 P2 and P0 (P0 last), hole 9 P3. Last = P3 → 4 three-putts = $8 pot.
  const inputs: { snakePutts?: number[] }[] = Array.from({ length: 18 }, () => ({}));
  inputs[0] = { snakePutts: [1] }; inputs[4] = { snakePutts: [2, 0] }; inputs[8] = { snakePutts: [3] };
  const done = scoreGame(config({ id: "snake", stake: 2 }), players(4), course, range, card(4), inputs);
  assert.equal(done.note, "P3 has the snake · 4 3-putts · $8 pot");
  assert.deepEqual(done.playerMoney?.map((v) => Math.round(v * 100) / 100), [2.66, 2.67, 2.67, -8]); // adds to exactly $0 (owner 2026-12-10)
  const mid = card(4); for (const row of mid) row[17] = null as unknown as number;
  assert.deepEqual(scoreGame(config({ id: "snake", stake: 2 }), players(4), course, range, mid, inputs).playerMoney, [0, 0, 0, 0], "nobody pays until the round is done");
});

test("Scramble / Shamble 2 v 2 (owner 2026-12-01): match play $ per win, stroke play $ per stroke, each player; one team = no money", async () => {
  const { formatCompetes } = await import("./roundSetupForm.ts");
  assert.equal(formatCompetes("scramble", 4, false), true);
  assert.equal(formatCompetes("scramble", 4, true), false, "one team");
  assert.equal(formatCompetes("shamble", 3, false), false, "only with 4");
  assert.equal(formatCompetes("alternate", 4, false), false);
  // Team A (P0 & P1) birdies hole 1; Team B (P2 & P3) birdies holes 2 and 3 → match: B 1 UP; strokes: B by 1.
  const strokes = card(4, { 0: { 0: 3 }, 2: { 1: 3 }, 3: { 2: 3 } });
  const match = scoreGame(config({ id: "scramble", stake: 10, teams: [0, 0, 1, 1], formatWinner: "match" }), players(4), course, range, strokes);
  assert.equal(match.note, "P2 & P3 1 UP");
  assert.deepEqual(match.playerMoney, [-10, -10, 10, 10]);
  const stroke = scoreGame(config({ id: "shamble", stake: 2, teams: [0, 0, 1, 1] }), players(4), course, range, strokes);
  assert.equal(stroke.note, "P2 & P3 by 1");
  assert.deepEqual(stroke.playerMoney, [-2, -2, 2, 2]);
  const one = scoreGame(config({ id: "scramble", stake: 10, teams: [0, 0, 0, 0] }), players(4), course, range, strokes);
  assert.equal(one.playerMoney, undefined);
});
