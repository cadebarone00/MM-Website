import assert from "node:assert/strict";
import test from "node:test";
import { applyTrade, freshBook, type Book } from "./predictBook";
import { marketsForOldApps, pointsLines, type HoleBet, type Market, type TripSetup } from "./predictBets";
import { betAbout } from "./predictBetPushes";
import { drawFairwayHoles, holeKeyParts, holeLocked, shotResult, withLocks, type PlayerCard } from "./predictHoles";
import { legsConflict } from "./predictParlay";
import { headToHeadNow, positionValue } from "./predictPicks";
import { holePrices, poolsFor } from "./predictPools";
import { runPredictServer } from "./predictRun";
import { worseForMe } from "./predictSelf";
import { LOCKED, trustedTrade, type ServerOdds } from "./predictTrust";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5], names = ["Ace", "Bo", "Cy", "Di"];
/** Scores with only these holes in. */
const only = (...holes: number[]) => PAR.map((p, h) => (holes.includes(h + 1) ? p : null));

test("hole 1 and 3 random par 4s or 5s, the same every time for a round, different between rounds and trips", () => {
  const holes = drawFairwayHoles("trip-a", 1, PAR);
  assert.equal(holes.length, 4);
  assert.deepEqual(drawFairwayHoles("trip-a", 1, PAR), holes);
  assert.deepEqual([...holes].sort((a, b) => a - b), holes);
  const all = Array.from({ length: 200 }, (_, i) => drawFairwayHoles(`trip-${i}`, 1, PAR));
  assert.ok(all.flat().every((h) => PAR[h - 1] > 3), "never a par 3");
  assert.ok(all.every((x) => x[0] === 1 && new Set(x).size === 4), "hole 1 every time, plus 3 others");
  const par3First = drawFairwayHoles("trip-a", 1, [3, ...PAR.slice(1)]);
  assert.deepEqual([par3First.length, par3First.includes(1)], [3, false], "a par 3 first hole has the green bet instead");
  const often = PAR.map((_, h) => all.filter((x) => x.includes(h + 1)).length);
  assert.ok(PAR.every((p, h) => p === 3 || often[h] > 20), "every par 4 and 5 comes up");
  assert.equal(drawFairwayHoles("t", 1, Array(9).fill(3)).length, 0);
});

test("a hole locks once any of the 3 holes before it is in, by the order they play", () => {
  assert.deepEqual([6, 7, 8, 9].map((h) => holeLocked(10, only(h))), [false, true, true, true]);
  assert.equal(holeLocked(10, only(1, 2, 3, 4, 5, 6)), false);
  assert.equal(holeLocked(10, only(10)), true, "its own score");
  assert.equal(holeLocked(10, only(12)), true, "a later one");
  assert.deepEqual([holeLocked(2, only()), holeLocked(2, only(1))], [false, true]);
  // A back nine start: 18 comes right before 1.
  assert.deepEqual([16, 17, 18].map((h) => holeLocked(2, only(h), 10)), [false, true, true]);
  assert.equal(holeLocked(2, only(10, 11, 12), 10), false);
  // Hole 1 has no 3-hole wait: on a back nine start only 18 (or hole 1 itself, or later) closes it.
  assert.deepEqual([16, 17, 18, 1, 2].map((h) => holeLocked(1, only(h), 10)), [false, false, true, true, true]);
  // Their first hole locks at the start; the others wait for a score.
  assert.deepEqual([holeLocked(1, only(), 1, false), holeLocked(1, only(), 1, true), holeLocked(10, only(), 10, true), holeLocked(2, only(), 1, true)], [false, true, true, false]);
});

test("a shot pays from the tap, waits while it can still come, and gives coins back when it never does", () => {
  assert.deepEqual([shotResult("fw", 4, true, 1, 5, false), shotResult("gr", 3, true, 0, 2, false)], [1, 0], "the tap, whatever the score");
  assert.equal(shotResult("fw", 4, true, null, 4, false), null, "score in, fairway not tapped yet");
  assert.equal(shotResult("fw", 4, true, 1, null, false), null, "tapped, hole not entered yet");
  assert.equal(shotResult("fw", 4, true, null, 4, true), 0.5, "submitted without it");
  assert.equal(shotResult("fw", 3, true, null, null, false), 0.5, "the course changed: a par 3 has no fairway");
  assert.equal(shotResult("gr", 3, false, 1, 3, false), 0.5, "stats switched off");
});

const card = (over: Partial<PlayerCard> = {}): PlayerCard => ({ fairways: Array(18).fill(null), greens: Array(18).fill(null), putts: Array(18).fill(null), start: 1, started: false, closed: false, ...over });
function setup(holes: Record<string, (number | null)[]> = {}, cards: Record<string, PlayerCard> = {}, over: Partial<TripSetup> = {}): TripSetup {
  const round = { course: { par: PAR, rating: 72, slope: 120 }, matches: [], fairwayHoles: [2, 9, 13] };
  return { players: names.map((name, i) => ({ id: name, name, team: null, rounds: [], handicapIndex: 5 + i })), rounds: [round, round], teamNames: ["A", "B"], teamEvent: false, currentRound: 0,
    live: { holes: Object.fromEntries(Object.entries(holes).map(([n, c]) => [n, [c, []]])), cards: Object.fromEntries(Object.entries(cards).map(([n, c]) => [n, [c, null]])) }, ...over };
}
const holesIn = (markets: Market[]) => markets.flatMap((m) => (m.kind === "holes" ? [m] : []));
const oddsOf = (markets: Market[]): ServerOdds => ({ pools: new Map(markets.flatMap(poolsFor).map((p) => [p.key, p])), h2h: headToHeadNow(markets) });

test("a round's Hole Bets: its 3 fairway holes, its par 3s, .5 score lines, locks and results", () => {
  const bo = card({ started: true, fairways: PAR.map((_, h) => (h === 1 ? 1 : null)) });
  const markets = runPredictServer(setup({ Bo: only(1, 2) }, { Bo: bo })), [m, ...more] = holesIn(markets);
  assert.equal(more.length, 0, "only the round being played");
  assert.deepEqual(m.holes.map((x: HoleBet) => [x.hole, x.shot]), [[2, "fw"], [3, "gr"], [7, "gr"], [9, "fw"], [12, "gr"], [13, "fw"], [16, "gr"]]);
  const { pools } = oddsOf(markets);
  assert.ok([...pools.values()].filter((p) => p.key.includes(":sc:")).every((p) => Number(p.key.split(":").pop()) % 1 === 0.5));
  assert.deepEqual([pools.get("holeBets:0:2:fw:Bo")!.chances, pools.get("holeBets:0:2:fw:Bo")!.done], [[1, 0], true], "tapped a hit");
  assert.equal(pools.get("holeBets:0:3:gr:Bo")!.locked, true);
  assert.equal(pools.get("holeBets:0:7:gr:Bo")!.locked, undefined);
  assert.equal(pools.get("holeBets:0:3:gr:Ace")!.locked, undefined, "only for the player who's there");
  const hit = pools.get("holeBets:0:9:fw:Ace")!.chances[0];
  assert.ok(hit > 0.3 && hit < 0.8, `${hit}`);
});

test("a locked hole can't be bought or sold, alone or in a parlay; the live scorecard locks it before the odds do", () => {
  const server = oddsOf(runPredictServer(setup())), key = "holeBets:0:9:fw:Ace", pool = server.pools.get(key)!;
  const buy = { kind: "buy" as const, key, outcome: 0, chance: pool.chances[0], chances: pool.chances, spend: 100 };
  assert.ok(trustedTrade(buy, freshBook(), server).ok);
  const live = (strokes: (number | null)[]) => ({ ...server, pools: withLocks(server.pools, (r, who) => (r === 0 && who === "Ace" ? { strokes, start: 1, started: true, closed: false } : null)) });
  assert.ok(trustedTrade(buy, freshBook(), live(only(1, 2, 3, 4, 5))).ok, "4 holes away");
  const shut = live(only(6)), refused = { ok: false, error: LOCKED };
  assert.deepEqual(trustedTrade(buy, freshBook(), shut), refused);
  const book: Book = { balance: 0, positions: [{ key, outcome: 0, shares: 200, paid: 100 }, { key: "parlay:1", outcome: 0, shares: 400, paid: 100, legs: [{ key, outcome: 0, price: 0.5 }, { key: "holeBets:0:16:gr:Bo", outcome: 1, price: 0.5 }] }] };
  assert.deepEqual(trustedTrade({ kind: "sell", index: 0, key, chance: 0.5 }, book, shut), refused);
  assert.deepEqual(trustedTrade({ kind: "sell", index: 1, key: "parlay:1", chance: 0.5 }, book, shut), refused);
  assert.ok(trustedTrade({ kind: "sell", index: 0, key, chance: 0.5 }, book, server).ok);
  assert.ok(trustedTrade({ ...buy, key: "holeBets:0:9:fw:Bo" }, freshBook(), shut).ok, "someone else's hole stays open");
});

test("a held bet stays priced when its hole or round isn't offered any more, and buying never changes PnL", () => {
  const key = "holeBets:0:5:fw:Ace";
  const done = Object.fromEntries(names.map((n) => [n, [...PAR]])), closed = Object.fromEntries(names.map((n) => [n, card({ started: true, closed: true })]));
  const markets = runPredictServer(setup(done, closed, { currentRound: 1, held: [key, "holeBets:0:2:sc:Bo:4.5"] })), rounds = holesIn(markets), { pools } = oddsOf(markets);
  assert.deepEqual(rounds.map((m) => [m.round, !!m.held]), [[1, false], [0, true]], "the next round is offered");
  assert.deepEqual([pools.get(key)!.chances[0], pools.get(key)!.done], [0.5, true], "never tapped: coins back");
  assert.deepEqual([pools.get("holeBets:0:2:sc:Bo:4.5")!.chances[0], pools.get("holeBets:0:2:sc:Bo:4.5")!.done], [1, true], "a 5 is over 4.5");
  const bought = applyTrade(freshBook(), { kind: "buy", key: "holeBets:1:9:fw:Ace", outcome: 0, chance: pools.get("holeBets:1:9:fw:Ace")!.chances[0], spend: 500 });
  assert.ok(bought.ok && Math.abs(positionValue(bought.book.positions[0], pools).value - 500) < 1e-6);
});

test("nobody bets on themselves to do worse, and the words name the hole", () => {
  assert.deepEqual(["fw", "gr"].map((t) => [0, 1].map((o) => worseForMe(`holeBets:0:9:${t}:Ace`, o, "Ace"))), [[false, true], [false, true]]);
  assert.deepEqual([0, 1].map((o) => worseForMe("holeBets:0:9:sc:Ace:4.5", o, "Ace")), [true, false]);
  assert.deepEqual([0, 1].map((o) => worseForMe("playerPoints:null:Ace:2.5", o, "Ace")), [false, true]);
  assert.equal(worseForMe("holeBets:0:9:fw:Ace", 1, "Bo"), false);
  assert.deepEqual(holeKeyParts("holeBets:1:9:sc:Cam Latto:4.5"), { round: 1, hole: 9, type: "sc", player: "Cam Latto" });
  assert.deepEqual(betAbout("holeBets:0:9:fw:Ace", 1), { player: "Ace", pick: "on you to miss the fairway on hole 9" });
  assert.equal(betAbout("playerPoints:null:Ace:2.5", 0)?.pick, "on you to earn over 2.5 points");
});

test("parlays: the same player's two holes are fine, the same hole or that round isn't", () => {
  const leg = (key: string, scope: string) => ({ key, card: key, scope, names: ["Ace"] });
  assert.equal(legsConflict(leg("a", "r1h7"), leg("b", "r1h9")), false);
  assert.equal(legsConflict(leg("a", "r1h7"), leg("b", "r1h7")), true);
  assert.equal(legsConflict(leg("a", "r1h7"), leg("b", "r1")), true);
  assert.equal(legsConflict(leg("a", "r10h7"), leg("b", "r1")), false);
});

test("Player Points lines always end in .5, and landing on one is a tie", () => {
  const lines = pointsLines([1, 2, 2.5, 2.5, 3, 3.5]);
  assert.ok(lines.lines.every((l) => l.line % 1 === 0.5));
  assert.equal(lines.lines.find((l) => l.line === 2.5)!.over, 0.5, "2 over, 2 under, 2 ties left out");
  assert.equal(pointsLines(Array(10).fill(2.5), [2.5]).lines.find((l) => l.line === 2.5)!.over, 0.5, "certain tie: stake back");
  assert.equal(pointsLines(Array(10).fill(3), [2.5, 9.5]).lines.find((l) => l.line === 9.5)!.over, 0, "a held line stays");
});

test("Greens, Fairways and Putts go by the taps, not the score (owner 2026-12-29)", () => {
  const pars = Object.fromEntries(names.map((n) => [n, [...PAR]])); // all pars: the old guess said 18 greens
  const tapped = (closed: boolean, blank = false) => Object.fromEntries(names.map((n, i) => [n, card({ started: true, closed, greens: PAR.map((_, h) => (blank && n === "Ace" && h < 4 ? null : h < 6 + i ? 1 : 0)) })]));
  const greens = (c: Record<string, PlayerCard>, held: string[]) => { const s = setup(pars, c, { held }); s.rounds = [s.rounds[0]]; return oddsOf(runPredictServer(s)).pools; };
  const held = ["roundStats:0:gir:Ace:5.5", "roundStats:0:gir:Ace:3.5", "roundStats:0:gir:Ace:1.5", "roundStats:0:gir:Ace:8.5", "roundStats:0:gir:Bo:6.5"];
  const all = greens(tapped(true), held);
  assert.deepEqual([all.get(held[0])!.chances[0], all.get(held[3])!.chances[0], all.get(held[4])!.chances[0]], [1, 0, 1]);
  // Ace left 4 greens blank with 2 hit: 2 to 6 in all.
  const open = greens(tapped(false, true), held);
  assert.deepEqual([open.get(held[0])!.done, open.get(held[0])!.locked, open.get(held[4])!.done], [undefined, true, true], "waits for the card, others pay");
  const shut = greens(tapped(true, true), held);
  assert.deepEqual([1, 2, 3].map((i) => shut.get(held[i])!.chances[0]), [0.5, 1, 0], "coins back only when the blanks could change it");
  const most = shut.get("greensLeader:most") ?? shut.get("greensLeader:most:r0")!;
  assert.equal(most.chances[most.ids!.indexOf("Ace")], 0.5, "a bet on them comes back");
  assert.equal(most.chances[most.ids!.indexOf("Di")], 1, "the rest are decided without them");
});

test("birdies and doubles for the whole trip: a line per player and everyone's total, never sent to an older app (owner 2026-12-30)", () => {
  const markets = runPredictServer(setup({ Ace: PAR.map((p, h) => (h < 3 ? p - 1 : p)) })), whole = (list: Market[]) => list.filter((m) => m.kind === "playerLines" && m.bet === "roundBirdies" && !m.span && m.round === null);
  const [mine, ...more] = whole(markets);
  assert.equal(more.length, 0);
  assert.ok(mine.kind === "playerLines" && mine.rows.length === 4 && mine.rows.find((r) => r.id === "Ace")!.count === 3 && mine.rows.find((r) => r.id === "Ace")!.line >= 3.5, "counts the 3 already made");
  assert.ok(markets.some((m) => m.bet === "groupBirdies" && m.kind === "ladder" && m.lines.length > 0) && markets.some((m) => m.bet === "groupDoubles"));
  const old = marketsForOldApps(markets);
  assert.equal(whole(old).length, 0);
  assert.ok(!old.some((m) => ["groupBirdies", "groupDoubles", "holeBets"].includes(m.bet)) && old.some((m) => m.bet === "roundBirdies" && m.kind === "playerLines" && m.round === 0));
  assert.deepEqual([0, 1].map((o) => worseForMe("roundBirdies:null:Ace:3.5", o, "Ace")), [false, true]);
});

test("Hole Bets charts: one saved price per open hole, player and bet, each a real bet's key (owner 2026-12-30)", () => {
  const markets = runPredictServer(setup({ Bo: only(1, 2) }, { Bo: card({ started: true }) })), saved = holePrices(markets), { pools } = oddsOf(markets);
  assert.ok(saved.length > 0 && saved.every((x) => pools.get(x.key)?.chances[x.outcome] === x.chance));
  assert.equal(new Set(saved.map((x) => x.key)).size, saved.length);
  assert.ok(!saved.some((x) => /^holeBets:0:3:.*Bo/.test(x.key)) && saved.some((x) => x.key === "holeBets:0:7:gr:Bo"), "a closed hole isn't saved any more");
});
