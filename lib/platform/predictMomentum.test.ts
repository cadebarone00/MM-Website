import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cashOutDue, cashOutsIn, dayStart, DAY_WINDOW, fadingFast, heatingUp, HOUR, moveSince, movesWorthChecking, openSingles, pct, pileOn,
  groupedMoveWords, isMatchWinnerKey, planMoveSends, swingClaimKey, swingDue, upsetDue, yourPriceStep, yourPriceWhat,
} from "./predictMomentum.ts";
import type { Position } from "./predictBook.ts";

const c = (bucket: string, open: number, close: number, volume = 1e-6) => ({ bet_key: "k", outcome: 0, bucket, open, close, volume });

test("moveSince: first real candle's open to the newest close", () => {
  const rows = [c("2026-12-21T10:00:00Z", 0.3, 0.32), c("2026-12-21T10:30:00Z", 0.32, 0.5, 0), c("2026-12-21T10:40:00Z", 0.5, 0.55)];
  assert.deepEqual(moveSince(rows, "k", 0, Date.parse("2026-12-21T09:50:00Z")), { from: 0.3, to: 0.55 });
  assert.equal(moveSince(rows, "k", 1, 0), null);
  assert.equal(moveSince(rows, "other", 0, 0), null);
  // Only candles at/after `since` count.
  assert.deepEqual(moveSince(rows, "k", 0, Date.parse("2026-12-21T10:35:00Z")), { from: 0.5, to: 0.55 });
});

test("dayStart: the open of the earliest candle in the last 12 hours; null when none", () => {
  const now = Date.parse("2026-12-21T20:00:00Z");
  const rows = [c("2026-12-21T07:00:00Z", 0.1, 0.12), c("2026-12-21T09:00:00Z", 0.2, 0.25), c("2026-12-21T19:00:00Z", 0.25, 0.6)];
  assert.equal(dayStart(rows, "k", 0, now), 0.2);
  assert.equal(dayStart(rows, "k", 1, now), null);
  assert.equal(dayStart([], "k", 0, now), null);
  assert.equal(DAY_WINDOW, 12 * HOUR);
});

test("heatingUp needs 15 points AND 3 bettors", () => {
  assert.equal(heatingUp({ from: 0.38, to: 0.55 }, 3), true);
  assert.equal(heatingUp({ from: 0.38, to: 0.55 }, 2), false);
  assert.equal(heatingUp({ from: 0.38, to: 0.52 }, 5), false);
  assert.equal(heatingUp(null, 5), false);
});

test("fadingFast only for a 40%+ side falling 15+", () => {
  assert.equal(fadingFast({ from: 0.6, to: 0.35 }), true);
  assert.equal(fadingFast({ from: 0.35, to: 0.1 }), false);
  assert.equal(fadingFast({ from: 0.6, to: 0.5 }), false);
  assert.equal(fadingFast(null), false);
});

test("pileOn: 5 bets, 3 people, 20 minutes", () => {
  const now = 10_000_000, b = (p: string, ago: number) => ({ profileId: p, at: now - ago });
  assert.deepEqual(pileOn([b("a", 1), b("a", 2), b("b", 3), b("c", 4), b("c", 5)], now)?.sort(), ["a", "b", "c"]);
  assert.equal(pileOn([b("a", 1), b("a", 2), b("b", 3), b("b", 4), b("b", 5)], now), null, "2 people");
  assert.equal(pileOn([b("a", 1), b("b", 2), b("c", 3), b("d", 4), b("e", 21 * 60_000)], now), null, "one too old");
});

test("yourPriceStep / swingDue / cashOutDue / upsetDue edges", () => {
  assert.equal(yourPriceStep(0.2, 0.45), 20); assert.equal(yourPriceStep(0.2, 0.61), 40); assert.equal(yourPriceStep(null, 0.9), null);
  assert.equal(yourPriceStep(0.6, 0.39), 20, "down counts too"); assert.equal(yourPriceStep(0.5, 0.6), null);
  assert.equal(swingDue(0.3, 0.7), true); assert.equal(swingDue(0.3, 0.59), false); assert.equal(swingDue(0.7, 0.4), true);
  assert.equal(cashOutDue(100, 150), true); assert.equal(cashOutDue(60, 95), false, "only 35 profit"); assert.equal(cashOutDue(200, 260), false, "only 1.3x");
  assert.equal(upsetDue(0.15, 0.55, "Team B"), true); assert.equal(upsetDue(0.15, 0.55, "Halved"), false); assert.equal(upsetDue(0.25, 0.6, "Team B"), false);
  assert.equal(upsetDue(null, 0.9, "Team B"), false); assert.equal(upsetDue(0.15, 0.45, "Team B"), false);
});

test("a 3-outcome match pool: only the side that jumped is an upset, never Halved", () => {
  const labels = ["Team A", "Halved", "Team B"], start = [0.6, 0.25, 0.15], now = [0.2, 0.25, 0.55];
  assert.deepEqual(labels.filter((l, i) => upsetDue(start[i], now[i], l)), ["Team B"]);
  assert.deepEqual(labels.filter((l, i) => upsetDue(0.15, 0.6, l) && i === 1), []);
});

test("openSingles drops parlays, settled and undated bets", () => {
  const open: Position = { key: "individualWinner", outcome: 1, shares: 100, paid: 30, at: 1000 };
  const positions: Position[] = [
    open,
    { key: "parlay:1", outcome: 0, shares: 50, paid: 10, at: 1000, legs: [] },
    { key: "individualWinner", outcome: 0, shares: 50, paid: 10, at: 1000, settled: { pays: 0, at: 2000 } },
    { key: "individualWinner", outcome: 2, shares: 50, paid: 10 },
  ];
  assert.deepEqual(openSingles(positions), [open]);
});

test("cashOutsIn: open, sellable bets on this pool worth 1.5× and 50+ profit; never parlays, settled, too new or other pools", () => {
  const now = 10_000_000, old = now - 11 * 60_000;
  const book = { positions: [
    { key: "k", outcome: 0, shares: 1000, paid: 300, at: old }, // the winner
    { key: "k", outcome: 0, shares: 1000, paid: 300, at: now - 60_000 }, // can't be sold yet
    { key: "k", outcome: 1, shares: 1000, paid: 300, at: old }, // losing
    { key: "k", outcome: 0, shares: 1000, paid: 300, at: old, settled: { pays: 1000, at: now - 1, sold: true as const } },
    { key: "k", outcome: 5, shares: 1000, paid: 300, at: old }, // an outcome the chances don't cover
    { key: "other", outcome: 0, shares: 1000, paid: 300, at: old },
  ] };
  const out = cashOutsIn(book, "k", [0.8, 0.2], { sold: [], b: 320 }, now);
  assert.equal(out.length, 1);
  assert.equal(out[0].at, old);
  assert.ok(out[0].value >= 450 && out[0].value - out[0].paid >= 50, String(out[0].value));
});

test("pct rounds to a whole percent", () => {
  assert.equal(pct(0.384), "38%"); assert.equal(pct(0.555), "56%"); assert.equal(pct(0), "0%");
});

test("movesWorthChecking: the distinct changed keys; nothing changed → nothing to read", () => {
  assert.deepEqual(movesWorthChecking([]), []);
  assert.deepEqual(movesWorthChecking([{ key: "a", outcome: 0, price: 0.4 }, { key: "a", outcome: 1, price: 0.6 }, { key: "b", outcome: 0, price: 0.1 }]), ["a", "b"]);
});

test("yourPriceWhat: only the trip winner (gross / net) and a round's low round, never a No pool or a Day version", () => {
  assert.equal(yourPriceWhat("individualWinner"), "to win the trip");
  assert.equal(yourPriceWhat("individualWinner@gross"), "to win the trip");
  assert.equal(yourPriceWhat("lowRoundToday:r2"), "to shoot the low round");
  assert.equal(yourPriceWhat("individualWinner|no:2"), null);
  assert.equal(yourPriceWhat("individualWinner:d2"), null);
  assert.equal(yourPriceWhat("lowTotal"), null);
});

test("isMatchWinnerKey: the match winner pool only, not its margin / Ends By / team-score lines", () => {
  assert.equal(isMatchWinnerKey("todayMatches:1:0"), true);
  assert.equal(isMatchWinnerKey("todayMatches:1:0:m2"), false);
  assert.equal(isMatchWinnerKey("todayMatches:1:0:t0:150"), false);
  assert.equal(isMatchWinnerKey("matchMargin:1:0"), false);
});

test("swingClaimKey: once per bet per round; the trip's day when the round can't be told", () => {
  assert.equal(swingClaimKey({ trip: "t", profile: "p", key: "k", outcome: 1, at: 99, round: 2, day: "2026-12-21" }), "predict-swing:t:p:k:1:99:r2");
  assert.equal(swingClaimKey({ trip: "t", profile: "p", key: "k", outcome: 1, at: 99, round: 0, day: "2026-12-21" }), "predict-swing:t:p:k:1:99:r0");
  assert.equal(swingClaimKey({ trip: "t", profile: "p", key: "k", outcome: 1, at: 99, round: null, day: "2026-12-21" }), "predict-swing:t:p:k:1:99:2026-12-21");
});

test("groupedMoveWords: one player all down, all up, mixed, and you", () => {
  const down = [{ subject: "Tristan", dir: -1 }, { subject: "Tristan", dir: -1 }, { subject: "Tristan", dir: -1 }];
  assert.deepEqual(groupedMoveWords(down, "Cade"), { Title: "📉 Tristan's odds dropped", Body: "3 of Tristan's Predict odds just moved. Tap to see the new odds." });
  assert.equal(groupedMoveWords([{ subject: "Tristan", dir: 1 }, { subject: "Tristan", dir: 1 }], "Cade").Title, "📈 Tristan's odds are up");
  assert.equal(groupedMoveWords([{ subject: "Tristan", dir: 1 }, { subject: "Tristan", dir: 0 }], "Cade").Title, "Tristan's odds moved");
  assert.deepEqual(groupedMoveWords(down, "Tristan"), { Title: "📉 Your odds dropped", Body: "3 of your Predict odds just moved. Tap to see the new odds." });
});

test("groupedMoveWords: several players, and none known", () => {
  const many = [{ subject: "Tristan", dir: -1 }, { subject: "Cade", dir: 1 }, { subject: "Ty", dir: 1 }];
  assert.deepEqual(groupedMoveWords(many, "Cade"), { Title: "Predict odds just moved", Body: "Tristan, You + 1 more. Tap to see the new odds." });
  assert.equal(groupedMoveWords(many.slice(0, 2), "Bo").Body, "Tristan, Cade. Tap to see the new odds.");
  assert.equal(groupedMoveWords([{ subject: null, dir: 0 }, { subject: null, dir: 1 }], "Bo").Body, "2 Predict odds just moved. Tap to see the new odds.");
});

test("planMoveSends: 3 moves for one person → 1 grouped push opening the biggest; 1 move → the normal push", () => {
  const h = (kind: string, Bet: string, size: number) => ({ kind, values: { Bet, Outcome: 0, Pick: "x" }, subject: "Tristan", dir: -1, size });
  const held = new Map([
    ["cade", [h("predictFading", "gross", 0.16), h("predictFading", "net", 0.22), h("predictFading", "low", 0.18)]],
    ["bo", [h("predictFading", "gross", 0.16)]],
  ]);
  const sends = planMoveSends(held, new Map([["cade", "Cade"], ["bo", "Bo"]]));
  assert.equal(sends.length, 2);
  assert.deepEqual(sends[0], { to: "cade", kind: "predictMovesGrouped", values: { Bet: "net", Outcome: 0, Title: "📉 Tristan's odds dropped", Body: "3 of Tristan's Predict odds just moved. Tap to see the new odds." } });
  assert.deepEqual(sends[1], { to: "bo", kind: "predictFading", values: { Bet: "gross", Outcome: 0, Pick: "x" } });
});
