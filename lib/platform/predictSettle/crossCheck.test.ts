import { test } from "node:test";
import assert from "node:assert/strict";
import type { ProfileHistoryRound } from "../playerRoundsRows.ts";
import { priceTrip, type TripSetup } from "../predictBets.ts";
import { poolsFor, type Pool } from "../predictPools.ts";
import type { SettleFacts } from "./facts.ts";
import { parsePoolKey } from "./keys.ts";
import { settlePool } from "./settle.ts";

/**
 * The settler against today's grading (owner 2026-12-30, switch-over safety): on an ORDINARY finished round, every pool
 * the settler covers must come out exactly as today's code decides it. Where they differ on purpose (a sit-out, an early
 * end) is tested in settle.test.ts and shadow.test.ts, not here.
 */
const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const course = { par: PAR, rating: 72, slope: 113 };
function history(over: number[]): ProfileHistoryRound[] {
  return Array.from({ length: 12 }, (_, n) => {
    const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + over[(i + n) % over.length], putts: null, fairway: null, green: null }));
    return { id: `r${n}`, holesPlayed: 18, holes, total: holes.reduce((a, h) => a + h.strokes, 0) } as unknown as ProfileHistoryRound;
  });
}
const players = [
  { id: "a", name: "Ace", team: 0 as const, rounds: history([0, 0, -1, 0, 1, 0]), handicapIndex: 3 },
  { id: "b", name: "Bo", team: 0 as const, rounds: history([1, 0, 1, 2, 0, 1]), handicapIndex: 14 },
  { id: "c", name: "Cy", team: 1 as const, rounds: history([1, 1, 2, 1, 0, 2]), handicapIndex: 20 },
  { id: "d", name: "Di", team: 1 as const, rounds: history([2, 1, 2, 3, 1, 2]), handicapIndex: 28 },
];
const trip = (round1: Record<string, number[]>): TripSetup => ({
  players, teamNames: ["Maroon", "Gold"], teamEvent: true, currentRound: 1,
  rounds: [
    { course, matches: [{ left: ["a"], right: ["c"], points: 1, nassau: false }, { left: ["b"], right: ["d"], points: 1, nassau: false }] },
    { course, matches: [{ left: ["a", "b"], right: ["c", "d"], points: 2, nassau: false }] },
  ],
  live: { holes: Object.fromEntries(Object.entries(round1).map(([id, holes]) => [id, [holes, []]])) },
});
/** A card with a little shape to it, so front and back nines differ. */
const card = (over: number, extra: number[] = []) => PAR.map((p, i) => p + over + (extra.includes(i) ? 1 : 0));

function compare(round1: Record<string, number[]>): { compared: number; kinds: Set<string> } {
  const setup = trip(round1);
  const facts: SettleFacts = { rounds: [{ finished: true, par: PAR, cards: round1 }, { finished: false, par: PAR, cards: {} }] };
  const pools: Pool[] = priceTrip(setup, 300, 1).flatMap(poolsFor);
  let compared = 0;
  const kinds = new Set<string>();
  for (const pool of pools) {
    const key = parsePoolKey(pool.key);
    if (!key || !pool.done) continue;
    const settled = settlePool(pool, facts);
    assert.ok(settled && "chances" in settled, `${pool.key}: today decided it ${JSON.stringify(pool.chances)}, the settler said ${JSON.stringify(settled)}`);
    settled.chances.forEach((chance, i) => assert.ok(Math.abs(chance - pool.chances[i]) < 1e-9, `${pool.key}: today ${JSON.stringify(pool.chances)}, settler ${JSON.stringify(settled.chances)}`));
    compared += 1;
    kinds.add(key.kind === "playerLine" ? key.bet : key.bet);
  }
  return { compared, kinds };
}

test("an ordinary finished round: the settler pays every covered pool exactly as today's grading does", () => {
  const { compared, kinds } = compare({ a: card(0, [2, 11]), b: card(1, [5]), c: card(1, [0, 9, 13]), d: card(2) });
  assert.ok(compared >= 20, `only ${compared} pools were compared`);
  for (const bet of ["roundScore", "frontNine", "backNine", "lowRoundToday", "highRoundToday"]) assert.ok(kinds.has(bet), `${bet} was never compared`);
});

test("a tie for the low round and for the high round: the same shares as today", () => {
  const { compared } = compare({ a: card(1), b: card(1), c: card(2), d: card(2) });
  assert.ok(compared >= 20, `only ${compared} pools were compared`);
});

test("a round nobody has finished: today's grading decides nothing the settler covers", () => {
  const setup = trip({ a: card(0).slice(0, 9), b: card(1).slice(0, 9), c: card(1).slice(0, 9), d: card(2).slice(0, 9) });
  const open = priceTrip(setup, 300, 1).flatMap(poolsFor).filter((p) => parsePoolKey(p.key) && p.done);
  // Front 9 lines may already be decided today (the nine holes are in); nothing about 18 holes is.
  assert.ok(open.every((p) => p.key.startsWith("frontNine")), open.map((p) => p.key).join(", "));
});
