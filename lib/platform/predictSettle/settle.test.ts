import { test } from "node:test";
import assert from "node:assert/strict";
import { settlePool } from "./settle.ts";
import type { SettleFacts } from "./facts.ts";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5]; // 72: front 36, back 36
const card = (over: number) => PAR.map((p) => p + over);
const facts = (cards: Record<string, (number | null)[]>, finished = true): SettleFacts => ({ rounds: [{ finished, par: PAR, cards }] });
const line = (bet: string, id: string, n: number) => ({ key: `${bet}:0:${id}:${n}`, outcomes: [`${id} over ${n}`, `${id} under ${n}`] });
const field = (bet: string, ids: string[]) => ({ key: `${bet}:r0`, outcomes: ids, ids });
const F = facts({ a: card(0), b: card(1), c: card(1), d: card(2) }); // 72, 90, 90, 108

test("a score line pays over or under by the real card", () => {
  assert.deepEqual(settlePool(line("roundScore", "a", 71.5), F), { chances: [1, 0] });
  assert.deepEqual(settlePool(line("roundScore", "a", 72.5), F), { chances: [0, 1] });
  assert.deepEqual(settlePool(line("frontNine", "b", 44.5), F), { chances: [1, 0] });  // front 36 + 9
  assert.deepEqual(settlePool(line("backNine", "b", 45.5), F), { chances: [0, 1] });
});

test("a line exactly on the score is a refund, never a win for either side", () => {
  assert.deepEqual(settlePool(line("roundScore", "a", 72), F), { refund: true });
});

test("a number that wasn't fully played is refunded: no card, or a hole missing", () => {
  assert.deepEqual(settlePool(line("roundScore", "zed", 80.5), F), { refund: true });
  const nine = facts({ a: PAR.map((p, i) => (i < 9 ? p : null)), b: card(1) });
  assert.deepEqual(settlePool(line("roundScore", "a", 80.5), nine), { refund: true });
  assert.deepEqual(settlePool(line("backNine", "a", 40.5), nine), { refund: true });
  assert.deepEqual(settlePool(line("frontNine", "a", 36.5), nine), { chances: [0, 1] }); // the front nine WAS played
});

test("low and high round are decided among the players who played all 18; ties share", () => {
  assert.deepEqual(settlePool(field("lowRoundToday", ["a", "b", "c", "d"]), F), { chances: [1, 0, 0, 0] });
  assert.deepEqual(settlePool(field("highRoundToday", ["a", "b", "c", "d"]), F), { chances: [0, 0, 0, 1] });
  const tied = facts({ a: card(1), b: card(1), c: card(1), d: card(2) });
  assert.deepEqual(settlePool(field("lowRoundToday", ["a", "b", "c", "d"]), tied), { chances: [1 / 3, 1 / 3, 1 / 3, 0] });
});

test("a player who sat out can't win low round, however good they are; a half-played card isn't in it either", () => {
  const satOut = facts({ b: card(1), c: card(2), d: card(3) }); // "a" has no card
  assert.deepEqual(settlePool(field("lowRoundToday", ["a", "b", "c", "d"]), satOut), { chances: [0, 1, 0, 0] });
  const half = facts({ a: PAR.map((p, i) => (i < 9 ? p - 1 : null)), b: card(1), c: card(2) });
  assert.deepEqual(settlePool(field("lowRoundToday", ["a", "b", "c"]), half), { chances: [0, 1, 0] });
  assert.deepEqual(settlePool(field("highRoundToday", ["a", "b", "c"]), half), { chances: [0, 0, 1] });
});

test("nobody finished the round: the field bet is refunded", () => {
  assert.deepEqual(settlePool(field("lowRoundToday", ["a", "b"]), facts({ a: PAR.map(() => null) })), { refund: true });
});

test("not decided here: the round isn't finished, isn't known, or the bet isn't covered", () => {
  assert.equal(settlePool(line("roundScore", "a", 71.5), facts({ a: card(0) }, false)), null);
  assert.equal(settlePool({ key: "roundScore:3:a:71.5", outcomes: ["o", "u"] }, F), null);
  assert.equal(settlePool({ key: "teamWinner", outcomes: ["x", "y"] }, F), null);
  assert.equal(settlePool({ key: "lowRoundToday:r0", outcomes: ["a", "b"] }, F), null); // no ids: can't tell who each outcome is
});

// Final review (2026-12-30).
test("a net trip: Low and High Round are net there, which this settler can't work out yet, so it leaves them alone", () => {
  const net: SettleFacts = { ...F, net: true };
  assert.equal(settlePool(field("lowRoundToday", ["a", "b", "c", "d"]), net), null);
  assert.equal(settlePool(field("highRoundToday", ["a", "b", "c", "d"]), net), null);
  assert.deepEqual(settlePool(line("roundScore", "a", 71.5), net), { chances: [1, 0] }); // a player's strokes are gross either way
});

test("a name two players share can't be graded: any pool that names it is left alone, never refunded or lost", () => {
  const twins: SettleFacts = { ...facts({ b: card(1), c: card(2) }), ambiguous: ["a"] };
  assert.equal(settlePool(line("roundScore", "a", 71.5), twins), null);
  assert.equal(settlePool(field("lowRoundToday", ["a", "b", "c"]), twins), null);
  assert.deepEqual(settlePool(line("roundScore", "b", 89.5), twins), { chances: [1, 0] });
  assert.deepEqual(settlePool(field("lowRoundToday", ["b", "c"]), twins), { chances: [1, 0] });
});

test("a round that isn't 18 holes isn't covered", () => {
  const nineHole: SettleFacts = { rounds: [{ finished: true, par: PAR.slice(0, 9), cards: { a: card(0).slice(0, 9) } }] };
  assert.equal(settlePool(line("roundScore", "a", 35.5), nineHole), null);
});
