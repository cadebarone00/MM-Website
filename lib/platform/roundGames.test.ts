import assert from "node:assert/strict";
import test from "node:test";
import { courseHandicap, gamesFor, scoreGame, sixesTeams, strokesReceived, wolfFor, wolfLeftoverFrom, wolvesFor, type GameConfig, type GameCourse, type HoleInput } from "./roundGames";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const course: GameCourse = { par: PAR, rating: null, slope: null };
const ALL: [number, number] = [0, 18];
const names = (n: number) => ["Cam", "Cade", "Jake", "Mike", "Alex"].slice(0, n).map((name) => ({ name, handicap: null }));
/** Everyone pars every hole, then `edits` change single holes: [player, hole, strokes]. */
const card = (n: number, edits: [number, number, number][] = [], played = 18) => {
  const rows = Array.from({ length: n }, () => PAR.map((p, h) => h < played ? p : null) as (number | null)[]);
  for (const [p, h, s] of edits) rows[p][h] = s;
  return rows;
};
const game = (id: GameConfig["id"], extra: Partial<GameConfig> = {}): GameConfig => ({ id, net: false, birdiesDouble: false, ...extra });
const value = (result: ReturnType<typeof scoreGame>, label: string) => result.standings.find((s) => s.label === label)?.value;

test("games only show for group sizes they fit", () => {
  const ids = (n: number) => gamesFor(n).map((g) => g.id);
  assert.ok(ids(5).includes("daytona") && ids(5).includes("wolf") && !ids(5).includes("vegas"));
  assert.ok(ids(4).includes("wolf") && ids(4).includes("vegas") && ids(4).includes("sixes") && !ids(4).includes("daytona"));
  assert.ok(ids(3).includes("nines") && !ids(3).includes("wolf"));
});

test("daytona: middle with the outright low wins 1 from each of the other 4; left/right doesn't also score", () => {
  const spot: HoleInput = { daytona: { left: [0, 1], middle: 2, right: [3, 4] } };
  const r = scoreGame(game("daytona"), names(5), course, ALL, card(5, [[2, 0, 3]], 1), [spot]);
  assert.equal(value(r, "Jake"), "+4");
  assert.equal(value(r, "Cam"), "-1");
});

test("daytona: middle can't lose; left best ball beats right = +2 each / -2 each; birdies double", () => {
  const spot: HoleInput = { daytona: { left: [0, 1], middle: 2, right: [3, 4] } };
  const plain = scoreGame(game("daytona"), names(5), course, ALL, card(5, [[0, 0, 3], [2, 0, 6]], 1), [spot]);
  // Cam birdies hole 1 (left pair wins), Jake (middle) makes a 6 and loses nothing.
  assert.deepEqual([value(plain, "Cam"), value(plain, "Cade"), value(plain, "Jake"), value(plain, "Mike")], ["+2", "+2", "0", "-2"]);
  const doubled = scoreGame(game("daytona", { birdiesDouble: true }), names(5), course, ALL, card(5, [[0, 0, 3], [2, 0, 6]], 1), [spot]);
  assert.equal(value(doubled, "Cam"), "+4");
  const tied = scoreGame(game("daytona"), names(5), course, ALL, card(5, [], 1), [spot]);
  assert.ok(tied.standings.every((s) => s.value === "0"), "tied best balls = no points");
});

test("wolf: rotates, winners take 1 from each player they beat, Lone Wolf not doubled (owner 2026-12-13), unpicked holes don't score", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((h) => wolfFor(h, ALL, 5)), [0, 1, 2, 3, 4, 0]);
  const inputs: HoleInput[] = [{ wolfPartner: 1 }, { wolfPartner: null }];
  const r = scoreGame(game("wolf"), names(4), course, ALL, card(4, [[0, 0, 3], [1, 1, 4]], 3), inputs);
  // Hole 1: Cam (wolf) + Cade win: +2 each, Jake & Mike -2. Hole 2: Cade Lone Wolf birdies: +1 from each of 3 = +3.
  assert.equal(value(r, "Cade"), "+5");
  assert.equal(value(r, "Cam"), "+1");
  assert.equal(value(r, "Jake"), "-3");
});

test("skins carry over on ties; birdies never double a skin (pot game, owner 2026-12-01)", () => {
  const r = scoreGame(game("skins", { birdiesDouble: true }), names(3), course, ALL, card(3, [[1, 1, 4]], 2));
  assert.equal(value(r, "Cade"), "2 skins");
  const carry = scoreGame(game("skins"), names(3), course, ALL, card(3, [], 3));
  assert.equal(carry.note, "3 skins carrying over");
});

test("vegas: team numbers, low number wins the difference", () => {
  // Hole 1: Cam 4 + Cade 5 = 45 v Jake 5 + Mike 5 = 55 → +10 each to Cam & Cade.
  const r = scoreGame(game("vegas", { teams: [0, 0, 1, 1] }), names(4), course, ALL, card(4, [[1, 0, 5], [2, 0, 5], [3, 0, 5]], 1));
  assert.equal(value(r, "Cam"), "+20");
  assert.equal(value(r, "Jake"), "-20");
});

test("vegas: a birdie flips the other team's number; birdies double then doubles the difference", () => {
  // Hole 1 (par 4): Cam 3 + Cade 4 = 34 (birdie) v Jake 5 + Mike 4 = 45, flipped to 54 → 20 a hole.
  const edits: [number, number, number][] = [[0, 0, 3], [1, 0, 4], [2, 0, 5], [3, 0, 4]];
  const flipOnly = scoreGame(game("vegas", { teams: [0, 0, 1, 1] }), names(4), course, ALL, card(4, edits, 1));
  assert.equal(value(flipOnly, "Cam"), "+40", "20 from each of the two opponents");
  const doubled = scoreGame(game("vegas", { teams: [0, 0, 1, 1], birdiesDouble: true }), names(4), course, ALL, card(4, edits, 1));
  assert.equal(value(doubled, "Cam"), "+80", "40 a hole (20 doubled) from each opponent");
  assert.equal(value(doubled, "Jake"), "-80");
  // Both teams birdie: no flip. 34 v 35 → 1, doubled 2.
  const both = scoreGame(game("vegas", { teams: [0, 0, 1, 1], birdiesDouble: true }), names(4), course, ALL, card(4, [[0, 0, 3], [1, 0, 4], [2, 0, 3], [3, 0, 5]], 1));
  assert.equal(value(both, "Cam"), "+4");
});

test("nines: 5-3-1, ties split", () => {
  const r = scoreGame(game("nines"), names(3), course, ALL, card(3, [[0, 0, 3], [2, 0, 5], [0, 1, 4], [1, 1, 4]], 2));
  // Hole 1: 5/3/1. Hole 2: Cam & Cade tie low (4,4,1).
  assert.deepEqual([value(r, "Cam"), value(r, "Cade"), value(r, "Jake")], ["9 pts", "7 pts", "2 pts"]);
});

test("sixes rotates partners every 6 holes", () => {
  assert.deepEqual(sixesTeams(0, ALL), [[0, 1], [2, 3]]);
  assert.deepEqual(sixesTeams(6, ALL), [[0, 2], [1, 3]]);
  assert.deepEqual(sixesTeams(17, ALL), [[0, 3], [1, 2]]);
});

test("match play status and nassau segments", () => {
  const r = scoreGame(game("match"), names(2), course, ALL, card(2, [[0, 0, 3], [0, 1, 4]], 3));
  assert.equal(r.note, "Cam 2 UP");
  const nassau = scoreGame(game("nassau"), names(2), course, ALL, card(2, [[1, 10, 3]]));
  assert.deepEqual(nassau.standings.map((s) => s.value), ["All square", "Cade 1 UP (won)", "Cade 1 UP (won)"]);
});

test("stableford, bingo bango bongo, snake and team formats", () => {
  const st = scoreGame(game("stableford", { birdiesDouble: true }), names(2), course, ALL, card(2, [[0, 0, 3]], 1));
  assert.equal(value(st, "Cam"), "3 pts", "a birdie is 3, never doubled (owner 2026-12-01)");
  const custom = scoreGame(game("stableford", { stablefordPoints: [8, 5, 2, 0, -1] }), names(2), course, ALL, card(2, [[0, 0, 3]], 1));
  assert.equal(value(custom, "Cam"), "5 pts", "Change Points: birdie = 5");
  const bbb = scoreGame(game("bbb"), names(3), course, ALL, card(3, [], 1), [{ bbb: { bingo: 0, bango: 0, bongo: 2 } }]);
  assert.equal(value(bbb, "Cam"), "2 pts");
  const snake = scoreGame(game("snake"), names(3), course, [0, 9], card(3), [{ snake: 1 }, {}, { snake: 2 }]);
  assert.equal(snake.note, "Jake has the snake · 2 3-putts", "no $ = no pot (owner 2026-12-01)");
  assert.equal(value(snake, "Jake"), "1 3-putt");
  const scramble = scoreGame(game("scramble", { teams: [0, 0, 1, 1] }), names(4), course, ALL, card(4, [[1, 0, 3]], 1));
  assert.equal(scramble.standings[0].label, "Cam & Cade");
  assert.equal(scramble.standings[0].value, "3");
});

test("net: course handicap strokes go to the hardest holes first", () => {
  const rated: GameCourse = { par: PAR, rating: 72, slope: 113, strokeIndex: PAR.map((_, i) => i + 1) };
  assert.equal(courseHandicap(10.4, rated, ALL), 10);
  assert.equal(courseHandicap(10.4, rated, [0, 9]), 5);
  const got = strokesReceived(20, rated, ALL);
  assert.equal(got[0], 2);
  assert.equal(got[17], 1);
  assert.equal(got.reduce((a, b) => a + b, 0), 20);
  const net = scoreGame({ id: "stroke", net: true, birdiesDouble: false }, [{ name: "Cam", handicap: 18 }, { name: "Cade", handicap: 0 }], rated, ALL, card(2, [], 1));
  assert.equal(net.standings[0].label, "Cam");
});

test("net games: a player on other tees gets strokes from their own tee's rating / slope", () => {
  const course = { par: Array(18).fill(4), strokeIndex: Array.from({ length: 18 }, (_, i) => i + 1), rating: 74, slope: 140 };
  const card = Array(18).fill(5);
  const players = [{ name: "A", handicap: 10 }, { name: "B", handicap: 10, tee: { rating: 68, slope: 113 } }];
  // Same index: A (74 / 140) gets 14 strokes, B (68 / 113) gets 6, so on equal gross A wins more holes net.
  assert.equal(courseHandicap(10, course, [0, 18]), 14);
  assert.equal(courseHandicap(10, { ...course, ...players[1].tee }, [0, 18]), 6);
  const result = scoreGame({ id: "skins", net: true } as never, players, course, [0, 18], [card, card], []);
  const sort = (label: string) => result.standings.find((s) => s.label === label)!;
  assert.ok(sort("A").rank > sort("B").rank, JSON.stringify(result.standings));
});

test("team money: Total and Nassau for team games, per player; ties push; team names", () => {
  const course = { par: Array(18).fill(4), rating: null, slope: null };
  const four = ["Cam", "Jake", "Sam", "Rob"].map((name) => ({ name, handicap: null }));
  const row = (front: number, back: number) => [...Array(9).fill(front), ...Array(9).fill(back)];
  // Best ball: team 1 (Cam, Jake) 4s on the front, 5s on the back; team 2 (Sam, Rob) 5s front, 4s back. Total ties.
  const strokes = [row(4, 5), row(4, 5), row(5, 4), row(5, 4)];
  const teams = [0, 0, 1, 1];
  const total = scoreGame({ id: "bestball", net: false, birdiesDouble: false, teams, teamBet: { kind: "total", amount: 20 } }, four, course, [0, 18], strokes);
  assert.deepEqual(total.playerMoney, [0, 0, 0, 0], "18 holes tied: push");
  const nassau = scoreGame({ id: "bestball", net: false, birdiesDouble: false, teams, teamNames: ["Maroon", ""], teamBet: { kind: "nassau", front: 10, back: 5, overall: 20 } }, four, course, [0, 18], strokes);
  assert.deepEqual(nassau.playerMoney, [5, 5, -5, -5], "front +10, back −5, overall push");
  assert.ok(nassau.standings.some((s) => s.label === "Maroon" && s.money === 5));
  assert.ok(nassau.standings.some((s) => s.label === "Sam & Rob" && s.money === -5));
});

test("team money: match play counts holes won; uneven teams split what the losers pay", () => {
  const course = { par: Array(18).fill(4), rating: null, slope: null };
  const four = ["A", "B", "C", "D"].map((name) => ({ name, handicap: null }));
  // Team 1 wins hole 1 only, everything else halved.
  const strokes = [[3, ...Array(17).fill(4)], Array(18).fill(4), Array(18).fill(4), Array(18).fill(4)];
  const match = scoreGame({ id: "match", net: false, birdiesDouble: false, teams: [0, 0, 1, 1], teamBet: { kind: "total", amount: 10 } }, four, course, [0, 18], strokes);
  assert.deepEqual(match.playerMoney, [10, 10, -10, -10]);
  const three = ["A", "B", "C"].map((name) => ({ name, handicap: null }));
  const scramble = scoreGame({ id: "scramble", net: false, birdiesDouble: false, teams: [0, 1, 1], teamBet: { kind: "total", amount: 10 } }, three, course, [0, 18],
    [Array(18).fill(4), Array(18).fill(5), Array(18).fill(5)]);
  assert.deepEqual(scramble.playerMoney, [20, -10, -10], "1 v 2: the two losers pay 10 each to the one winner");
});

test("wolf Who's Losing (owner 2026-11-30): leftover holes go to the player lowest in points", () => {
  assert.equal(wolfLeftoverFrom(ALL, 5), 15, "5 players: holes 16-18");
  assert.equal(wolfLeftoverFrom(ALL, 4), 16, "4 players: holes 17-18");
  assert.equal(wolfLeftoverFrom([0, 9], 4), 8, "9 holes, 4 players: hole 9");
  // 5 players: on hole 1 Cam (wolf) goes lone and makes birdie; everyone else even after that.
  const inputs: HoleInput[] = [{ wolfPartner: null }];
  const strokes = card(5, [[0, 0, 3]], 15);
  const kept = wolvesFor(game("wolf"), names(5), course, ALL, strokes, inputs);
  assert.deepEqual(kept.slice(15), [0, 1, 2], "keep order: rotation carries on");
  const losing = wolvesFor(game("wolf", { wolfLast: "losing" }), names(5), course, ALL, strokes, inputs);
  // Lone Wolf wins 1 from each: Cam +4, the other four −1 each; Cade is first in the order among the lowest.
  assert.equal(losing[15], 1, "lowest points, ties to the first in order");
  assert.deepEqual(losing.slice(0, 15), kept.slice(0, 15), "earlier holes keep the rotation");
});
