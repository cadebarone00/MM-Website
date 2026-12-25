import { test } from "node:test";
import assert from "node:assert/strict";
import {
  badBeat, calledIt, daySettled, dayWinner, decidedFor, decidedId, decidedPoolKey, hotHandLevel, msSinceMidnight, newlyDecided, passes, resultOf, settledMessage, winStreak,
} from "./predictResults";
import type { Book } from "./predictBook";
import type { Pool } from "./predictPools";

const pool = (key: string, chances: number[], done = true): Pool => ({ key, title: key, outcomes: chances.map((_, i) => `o${i}`), chances, done });

test("resultOf follows the phone: 1 won, 0 lost, else push; not done = null", () => {
  const m = new Map([["a", pool("a", [1, 0])], ["b", pool("b", [0.5, 0.5])], ["c", pool("c", [0.7, 0.3], false)]]);
  assert.equal(resultOf(m, "a", 0), "won"); assert.equal(resultOf(m, "a", 1), "lost");
  assert.equal(resultOf(m, "b", 0), "push"); assert.equal(resultOf(m, "c", 0), null);
  assert.equal(resultOf(m, "a", 5), null); assert.equal(resultOf(m, "zz", 0), null);
  // A "No" pick reads its base pool: option 0 won → its No lost.
  assert.equal(resultOf(m, "a|no:0", 1), "lost"); assert.equal(resultOf(m, "a|no:1", 1), "won");
});

test("newlyDecided skips known and open pools", () => {
  assert.deepEqual(newlyDecided([pool("a", [1, 0]), pool("b", [1, 0]), pool("c", [0.5, 0.5], false)], new Set(["a"])), ["b"]);
  // Review Focus 2: a pool that flipped back and is decided again is still known.
  assert.deepEqual(newlyDecided([pool("a", [0, 1])], new Set(["a"])), []);
});

test("a Head To Head today / day pool is decided once per round / day, not once per trip", () => {
  const h2h = { round: 2, day: 1 };
  assert.equal(decidedId("headToHead:today:A:B:0", h2h), "headToHead:today:A:B:0@r2");
  assert.equal(decidedId("headToHead:today:A:B:0", { round: 3, scoreRound: 2 }), "headToHead:today:A:B:0@r2");
  assert.equal(decidedId("headToHead:day:A:B:0", h2h), "headToHead:day:A:B:0@d1");
  assert.equal(decidedId("headToHead:trip:A:B:0", h2h), "headToHead:trip:A:B:0");
  assert.equal(decidedId("individualWinner@net", h2h), "individualWinner@net");
  // Round 1's claim doesn't hide Round 2's result on the same pair and spread.
  const id = (k: string) => decidedId(k, h2h);
  assert.deepEqual(newlyDecided([pool("headToHead:today:A:B:0", [1, 0])], new Set(["headToHead:today:A:B:0@r1"]), id), ["headToHead:today:A:B:0"]);
  assert.deepEqual(newlyDecided([pool("headToHead:today:A:B:0", [1, 0])], new Set(["headToHead:today:A:B:0@r2"]), id), []);
  assert.equal(decidedPoolKey("headToHead:today:A:B:0@r2"), "headToHead:today:A:B:0");
  assert.equal(decidedPoolKey("headToHead:day:A:B:0@d3"), "headToHead:day:A:B:0");
  assert.equal(decidedPoolKey("individualWinner@net"), "individualWinner@net");
});

test("decidedFor: a bet the phone already paid keeps the result it was paid, not the pool's today", () => {
  const pools = new Map([["h", pool("h", [0, 1])]]); // today's round: outcome 0 lost
  const book: Book = { balance: 0, positions: [
    { key: "h", outcome: 0, shares: 200, paid: 100, at: 1, settled: { pays: 200, at: 2 } }, // paid as a win last round
    { key: "h", outcome: 0, shares: 200, paid: 100, at: 3, settled: { pays: 100, at: 4 } }, // a push
    { key: "h", outcome: 0, shares: 200, paid: 100, at: 5 }, // not paid yet: today's pool
  ] };
  assert.deepEqual(decidedFor(book, new Set(["h"]), pools).map((i) => [i.result, i.profit]), [["won", 100], ["push", 0], ["lost", -100]]);
});

test("decidedFor: open singles on decided pools, with profit and price; parlays and sold bets left out", () => {
  const pools = new Map([["a", pool("a", [1, 0])], ["b", pool("b", [0.5, 0.5])], ["c", pool("c", [0.3, 0.7], false)]]);
  const book: Book = { balance: 0, positions: [
    { key: "a", outcome: 0, shares: 400, paid: 100, at: 1 },
    { key: "a", outcome: 1, shares: 200, paid: 50, at: 2 },
    { key: "b", outcome: 0, shares: 200, paid: 100, at: 3 },
    { key: "a|no:0", outcome: 0, shares: 100, paid: 20, at: 4 },
    { key: "a", outcome: 0, shares: 100, paid: 50, at: 5, settled: { pays: 70, at: 6, sold: true } },
    { key: "parlay:1", outcome: 0, shares: 100, paid: 10, at: 7, legs: [{ key: "a", outcome: 0, price: 0.5 }, { key: "b", outcome: 0, price: 0.5 }] },
    { key: "c", outcome: 0, shares: 100, paid: 10, at: 8 },
  ] };
  const got = decidedFor(book, new Set(["a", "b"]), pools).map((i) => ({ at: i.position.at, result: i.result, profit: i.profit, price: i.price }));
  assert.deepEqual(got, [
    { at: 1, result: "won", profit: 300, price: 0.25 },
    { at: 2, result: "lost", profit: -50, price: 0.25 },
    { at: 3, result: "push", profit: 0, price: 0.5 },
    { at: 4, result: "won", profit: 80, price: 0.2 },
  ]);
  // Review Focus 4: nothing held on the decided pools → nothing.
  assert.deepEqual(decidedFor({ balance: 1000, positions: [] }, new Set(["a"]), pools), []);
  assert.deepEqual(decidedFor(book, new Set(), pools), []);
});

test("settledMessage words", () => {
  assert.deepEqual(settledMessage([{ pick: "Pete under 75.5", result: "won", profit: 240, paid: 100 }]), { title: "Won! +240", body: "Pete under 75.5" });
  assert.deepEqual(settledMessage([{ pick: "Pete under 75.5", result: "lost", profit: -100, paid: 100 }]), { title: "Lost 100", body: "Pete under 75.5" });
  // Review Focus 3: only a push → the coins back, never "+0".
  assert.deepEqual(settledMessage([{ pick: "X", result: "push", profit: 0, paid: 100 }]), { title: "Push: 100 back", body: "X" });
  assert.equal(settledMessage([{ pick: "A", result: "won", profit: 200, paid: 50 }, { pick: "B", result: "lost", profit: -20, paid: 20 }]).title, "2 bets settled: +180");
  assert.deepEqual(settledMessage([
    { pick: "Pete under 75.5", result: "won", profit: 100, paid: 100 }, { pick: "Team A to win", result: "lost", profit: -100, paid: 100 },
    { pick: "Cam over 72.5", result: "lost", profit: -50, paid: 50 }, { pick: "D", result: "lost", profit: -10, paid: 10 },
  ]), { title: "4 bets settled: −60", body: "Pete under 75.5, Team A to win, Cam over 72.5 +1 more" });
  assert.equal(settledMessage([{ pick: "A", result: "won", profit: 1240.4, paid: 50 }]).title, "Won! +1,240");
  assert.equal(settledMessage([{ pick: "A", result: "push", profit: 0, paid: 50 }, { pick: "B", result: "push", profit: 0, paid: 20 }]).title, "2 bets settled: 70 back");
});

test("badBeat: lost after being 90%+", () => {
  assert.equal(badBeat("lost", 0.9), true); assert.equal(badBeat("lost", 0.89), false);
  assert.equal(badBeat("lost", null), false); assert.equal(badBeat("won", 0.95), false); assert.equal(badBeat("push", 0.95), false);
});

test("calledIt: bought at 10% or less, won, 300+ profit", () => {
  assert.equal(calledIt(0.1, "won", 300), true); assert.equal(calledIt(0.08, "won", 1100), true);
  assert.equal(calledIt(0.11, "won", 1000), false); assert.equal(calledIt(0.05, "won", 299), false); assert.equal(calledIt(0.05, "lost", 500), false);
});

test("hot hand: 5 then 10, once each", () => {
  assert.equal(hotHandLevel(4, 5), 5); assert.equal(hotHandLevel(5, 6), null); assert.equal(hotHandLevel(9, 11), 10);
  assert.equal(hotHandLevel(3, 12), 10); assert.equal(hotHandLevel(0, 4), null);
  assert.equal(winStreak([{ result: "won", at: 3 }, { result: "push", at: 2 }, { result: "won", at: 1 }, { result: "lost", at: 0 }]), 2);
  assert.equal(winStreak([{ result: "lost", at: 0 }, { result: "won", at: 5 }]), 1);
  assert.equal(winStreak([]), 0);
});

test("passes: top 3 only, the one who went above", () => {
  const before = [{ id: "a", pnl: 300 }, { id: "b", pnl: 200 }, { id: "c", pnl: 100 }, { id: "d", pnl: 50 }];
  assert.deepEqual(passes(before, [{ id: "a", pnl: 300 }, { id: "b", pnl: 200 }, { id: "c", pnl: 100 }, { id: "d", pnl: 250 }]),
    [{ passed: "b", by: "d", rank: 3 }, { passed: "c", by: "d", rank: 4 }]);
  assert.deepEqual(passes(before, before), []);
  // 4th to 5th isn't top 3.
  const five = [...before, { id: "e", pnl: 10 }];
  assert.deepEqual(passes(five, [...before.slice(0, 3), { id: "d", pnl: 5 }, { id: "e", pnl: 10 }]), []);
  // A tie keeps the order before: no pass.
  assert.deepEqual(passes(before, [{ id: "a", pnl: 300 }, { id: "b", pnl: 200 }, { id: "c", pnl: 100 }, { id: "d", pnl: 100 }]), []);
  // Dropped because someone above fell? No: only someone who was below and is now above passes.
  assert.deepEqual(passes(before, [{ id: "a", pnl: 150 }, { id: "b", pnl: 200 }, { id: "c", pnl: 100 }, { id: "d", pnl: 50 }]), [{ passed: "a", by: "b", rank: 2 }]);
});

test("dayWinner: the biggest profit, only above 0", () => {
  assert.deepEqual(dayWinner([{ profileId: "a", profit: 100 }, { profileId: "b", profit: 840 }, { profileId: "c", profit: -50 }]), { profileId: "b", profit: 840 });
  assert.equal(dayWinner([{ profileId: "a", profit: 0 }, { profileId: "b", profit: -5 }]), null);
  assert.equal(dayWinner([]), null);
});

test("the day settles when every round dated today is finished", () => {
  assert.equal(daySettled([true, false, false], [1]), true, "one round today");
  assert.equal(daySettled([true, true, false], [1, 2]), true, "two rounds today");
  assert.equal(daySettled([true, false, false], [1, 2]), false, "the afternoon round is a card short");
  assert.equal(daySettled([false, true], [1, 2]), false);
  assert.equal(daySettled([true, true], []), false, "no round today");
  assert.equal(daySettled([true], [1, 2]), false, "a round Predict doesn't know yet");
});

test("today starts at the trip's midnight", () => {
  assert.equal(msSinceMidnight("2027-04-11T00:00"), 0);
  assert.equal(msSinceMidnight("2027-04-11T11:05"), (11 * 60 + 5) * 60_000);
});
