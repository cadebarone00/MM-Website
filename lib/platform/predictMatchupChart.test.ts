import assert from "node:assert/strict";
import test from "node:test";
import type { HeadToHeadPair, Market, TripSetup } from "./predictBets.ts";
import { priceTrip } from "./predictBets.ts";
import { plannedBetPushes } from "./predictBetPushes.ts";
import { headlineKeys, matchupPrices, matchupWinPool, poolByKey, poolsFor } from "./predictPools.ts";
import { worseForMe } from "./predictSelf.ts";

type H2h = Extract<Market, { kind: "headToHead" }>;
const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const history = (over: number[]) => Array.from({ length: 12 }, (_, n) => {
  const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + over[(i + n) % over.length], putts: null, fairway: null, green: null }));
  return { id: `r${n}`, holesPlayed: 18, holes, total: holes.reduce((a, h) => a + h.strokes, 0) };
});
const course = { par: PAR, rating: 72, slope: 113 };
const setup = (over: Partial<TripSetup> = {}): TripSetup => ({ players: [{ id: "Ace", name: "Ace", rounds: history([0, 1, 0, 1]) }, { id: "Bo", name: "Bo", rounds: history([1, 0, 1, 1]) }],
  teamNames: ["A", "B"], teamEvent: false, individualEvent: true, rounds: [{ course, matches: [], day: 0 }, { course, matches: [], day: 1 }], ...over }) as unknown as TripSetup;
const h2hOf = (s: TripSetup) => priceTrip(s, 400, 1).find((m): m is H2h => m.kind === "headToHead")!;
const card = (over: number) => PAR.map((p, i) => p + (i < over ? 1 : 0));

test("a matchup's winner / tie odds add up and agree with its stroke spreads", () => {
  const m = h2hOf(setup()), pair = m.pairs[0], pool = matchupWinPool(m, "today", pair)!;
  assert.deepEqual(pool.outcomes, ["Ace", "Tie", "Bo"]);
  assert.ok(Math.abs(pool.chances.reduce((a, c) => a + c, 0) - 1) < 1e-9);
  assert.ok(pool.chances[1] > 0, "a tie can happen");
  const outright = pair.today.find((l) => l.spread === -0.5)!, orTie = pair.today.find((l) => l.spread === 0.5)!;
  assert.ok(Math.abs(outright.chanceA - pool.chances[0]) < 1e-9);
  assert.ok(Math.abs(orTie.chanceA - pool.chances[0] - pool.chances[1]) < 1e-9);
  assert.ok(poolByKey(new Map(poolsFor(m).map((p) => [p.key, p])), "headToHead:round1:Ace:Bo:win|no:1"), "No on a tie has a price");
});

test("a tied round pays the Tie bet, and a held bet on a past round still pays", () => {
  const live = { holes: { Ace: [card(5), null], Bo: [card(5), null] } };
  const m = h2hOf(setup({ live, held: ["headToHead:round1:Ace:Bo:win", "headToHead:round1:Ace:Bo:win|no:0"] } as unknown as Partial<TripSetup>));
  const pools = poolsFor(m).filter((p) => p.key === "headToHead:round1:Ace:Bo:win");
  assert.equal(pools.length, 1);
  assert.deepEqual(pools[0].chances, [0, 1, 0]);
  assert.equal(pools[0].done, true);
});

test("the server saves each matchup's three prices; phones send none", () => {
  const m = { bet: "headToHead", kind: "headToHead", round: 1, day: 2, pairs: [{ a: "Ace", b: "Bo", names: ["Ace", "Bo"], today: [], trip: [], win: { today: [0.5, 0.1, 0.4], day: [0.5, 0.1, 0.4], trip: [0.6, 0, 0.4] } } as HeadToHeadPair] } as H2h;
  assert.deepEqual([...new Set(matchupPrices([m]).map((r) => r.key))], ["headToHead:round2:Ace:Bo:win", "headToHead:day2:Ace:Bo:win", "headToHead:trip:Ace:Bo:win"]);
  assert.equal(matchupPrices([m]).length, 9);
  assert.deepEqual(headlineKeys(m), []);
  assert.equal(matchupWinPool(m, "today", { ...m.pairs[0], win: undefined }), null, "odds saved before the Tie bet");
});

test("you can't back your opponent; a tie is open to everyone", () => {
  const key = "headToHead:trip:Ace:Bo:win";
  assert.deepEqual([0, 1, 2].map((o) => worseForMe(key, o, "Ace")), [false, false, true]);
  assert.deepEqual([0, 1, 2].map((o) => worseForMe(key, o, "Bo")), [true, false, false]);
  assert.equal(worseForMe(`${key}|no:0`, 1, "Ace"), true, "No on yourself");
  assert.equal(worseForMe(`${key}|no:2`, 1, "Ace"), false, "No on your opponent");
  assert.equal(worseForMe(`${key}|no:1`, 1, "Ace"), false);
  assert.equal(worseForMe(key, 2, "Cy"), false);
});

test("messages: backing yourself is a challenge, a tie tells nobody", () => {
  const push = (outcome: number, bettor: string) => plannedBetPushes({ key: "headToHead:round2:Ace:Bo:win", outcome, bettor, spend: 5, price: 0.5, payout: 10, coinsBefore: 1000 });
  assert.equal(push(0, "Ace").challenge?.line, "Ace to win in Round 2");
  assert.equal(push(0, "Ace").challenge?.to, "Bo");
  assert.equal(push(1, "Ace").challenge, undefined);
});
