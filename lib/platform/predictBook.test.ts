import assert from "node:assert/strict";
import test from "node:test";
import { applyTrade, freshBook, parseBook, parseTrade, untouched } from "./predictBook";
import { modelPrice } from "./predictMarket";

test("buy locks in the price (1%-99%), spends at most the balance; sell cashes out at today's chance", () => {
  assert.equal(modelPrice(0.001), 0.01);
  assert.equal(modelPrice(0.999), 0.99);
  // Can't win any more = worth nothing; can't lose = worth full price. Neither can be bought (owner 2026-12-29).
  assert.deepEqual([modelPrice(0), modelPrice(1), modelPrice(NaN)], [0, 1, 0]);
  for (const chance of [0, 1]) assert.equal(applyTrade(freshBook(), { kind: "buy", key: "x", outcome: 0, chance, spend: 100 }).ok, false);
  const dead = applyTrade({ balance: 0, positions: [{ key: "x", outcome: 0, shares: 100_000, paid: 1000 }] }, { kind: "sell", index: 0, key: "x", chance: 0 });
  assert.equal(dead.ok, false, "a dead longshot can't be sold back for the full stake");
  const bought = applyTrade(freshBook(), { kind: "buy", key: "teamWinner", outcome: 0, chance: 0.5, spend: 100 });
  assert.ok(bought.ok);
  // Each bet remembers when it was bought (the 10-minute hold, owner 2026-12-04).
  assert.deepEqual({ ...bought.book, positions: bought.book.positions.map(({ at, ...rest }) => (assert.equal(typeof at, "number"), rest)) },
    { balance: 900, positions: [{ key: "teamWinner", outcome: 0, shares: 200, paid: 100 }] });
  const sold = applyTrade(bought.book, { kind: "sell", index: 0, key: "teamWinner", chance: 0.75 }, Date.now() + 10 * 60_000); // after the hold
  assert.ok(sold.ok);
  // A sold bet stays as a closed "Sold" slip (owner 2026-12-08: the leaderboard counts it); nothing open is left.
  assert.equal(sold.book.balance, 1050);
  assert.deepEqual(sold.book.positions.map((p) => [p.key, p.settled?.pays, p.settled?.sold]), [["teamWinner", 150, true]]);
  const allIn = applyTrade({ balance: 30, positions: [] }, { kind: "buy", key: "x", outcome: 1, chance: 0.5, spend: 100 });
  assert.ok(allIn.ok);
  assert.equal(allIn.book.balance, 0);
  assert.equal(allIn.book.positions[0].paid, 30);
});

test("can't spend coins you don't have or sell what you don't own", () => {
  assert.deepEqual(applyTrade({ balance: 0, positions: [] }, { kind: "buy", key: "x", outcome: 0, chance: 0.5, spend: 10 }).ok, false);
  assert.equal(applyTrade(freshBook(), { kind: "sell", index: 0, key: "x", chance: 0.5 }).ok, false);
  const book = { balance: 900, positions: [{ key: "a", outcome: 0, shares: 10, paid: 5 }] };
  assert.equal(applyTrade(book, { kind: "sell", index: 0, key: "b", chance: 0.5 }).ok, false, "position at that spot is a different pick");
});

test("wallets and trades are checked before use", () => {
  assert.deepEqual(parseBook({ balance: 500, positions: [{ key: "a", outcome: 1, shares: 3, paid: 2 }] }), { balance: 500, positions: [{ key: "a", outcome: 1, shares: 3, paid: 2 }] });
  assert.equal(parseBook({ balance: -1, positions: [] }), null);
  assert.equal(parseBook({ balance: 10, positions: [{ key: "", outcome: 0, shares: 1, paid: 1 }] }), null);
  assert.equal(parseBook({ balance: 10, positions: [{ key: "a", outcome: 0, shares: Infinity, paid: 1 }] }), null);
  assert.equal(parseBook(null), null);
  assert.deepEqual(parseTrade({ kind: "buy", key: "a", outcome: 0, chance: 0.4, spend: 25 }), { kind: "buy", key: "a", outcome: 0, chance: 0.4, spend: 25 });
  assert.equal(parseTrade({ kind: "buy", key: "a", outcome: 0, chance: 1.4, spend: 25 }), null);
  assert.equal(parseTrade({ kind: "buy", key: "a", outcome: 0, chance: 0.4, spend: -5 }), null);
  assert.equal(parseTrade({ kind: "sell", key: "a", index: -1, chance: 0.4 }), null);
  assert.equal(parseTrade({ kind: "steal", key: "a", chance: 0.4 }), null);
  assert.ok(untouched(freshBook()));
  assert.ok(!untouched({ balance: 1000, positions: [{ key: "a", outcome: 0, shares: 1, paid: 1 }] }));
});

/** A wallet store in memory that behaves like the database row: writes only land on the version they started from. */
function memoryStore(state: { wallet: import("./predictBook").Wallet | null; installed?: boolean }) {
  return {
    async load() { return state.installed === false ? "not_installed" as const : state.wallet ?? { book: freshBook(), version: 0 }; },
    async write(version: number, book: import("./predictBook").Book) {
      if (state.installed === false) return "not_installed" as const;
      if ((state.wallet?.version ?? 0) !== version) return "conflict" as const;
      state.wallet = { book, version: version + 1 };
      return "ok" as const;
    },
  };
}

test("saves go up a version; a save from an older version is refused with the current wallet (two phones never lose a trade)", async () => {
  const { tradeOn } = await import("./predictBook");
  const state = { wallet: null as import("./predictBook").Wallet | null };
  const store = memoryStore(state);
  const buy = { kind: "buy" as const, key: "teamWinner", outcome: 0, chance: 0.5, spend: 100 };
  const first = await tradeOn(store, 0, buy);
  assert.ok(first.ok && first.wallet.version === 1 && first.wallet.book.balance === 900);
  // Phone B still thinks it's at version 0.
  const stale = await tradeOn(store, 0, { ...buy, spend: 50 });
  assert.equal(stale.ok, false);
  assert.ok(!stale.ok && stale.code === "conflict" && stale.wallet.version === 1 && stale.wallet.book.balance === 900);
  // After reloading, phone B's trade lands on top: both trades kept.
  const retry = await tradeOn(store, 1, { ...buy, spend: 50 });
  assert.ok(retry.ok && retry.wallet.book.balance === 850 && retry.wallet.book.positions.length === 2);
  const refused = await tradeOn(store, 2, { kind: "sell", index: 5, key: "teamWinner", chance: 0.5 });
  assert.ok(!refused.ok && refused.code === "refused");
});

test("both phones saving the very first wallet at once: the loser gets a conflict, not a lost trade", async () => {
  const { tradeOn } = await import("./predictBook");
  const state = { wallet: null as import("./predictBook").Wallet | null };
  const store = memoryStore(state);
  const [a, b] = await Promise.all([
    tradeOn(store, 0, { kind: "buy", key: "a", outcome: 0, chance: 0.5, spend: 10 }),
    tradeOn(store, 0, { kind: "buy", key: "b", outcome: 0, chance: 0.5, spend: 10 }),
  ]);
  assert.deepEqual([a.ok, b.ok].sort(), [false, true]);
  assert.equal(state.wallet?.book.positions.length, 1);
});

test("not installed is passed on; a device wallet moves over only when nothing is saved yet", async () => {
  const { importTo, tradeOn } = await import("./predictBook");
  const off = await tradeOn(memoryStore({ wallet: null, installed: false }), 0, { kind: "buy", key: "a", outcome: 0, chance: 0.5, spend: 10 });
  assert.ok(!off.ok && off.code === "not_installed");
  const state = { wallet: null as import("./predictBook").Wallet | null };
  const moved = await importTo(memoryStore(state), { balance: 640, positions: [{ key: "a", outcome: 0, shares: 400, paid: 360 }] });
  assert.ok(moved.ok && moved.wallet.version === 1);
  const again = await importTo(memoryStore(state), freshBook());
  assert.ok(!again.ok && again.code === "conflict" && again.wallet.book.balance === 640);
});

test("parlays (owner 2026-12-07): placed at the leg prices multiplied, sell at today's prices", async () => {
  const { applyTrade, freshBook, parseBook, parseTrade } = await import("./predictBook");
  const legs = [
    { key: "teamWinner", outcome: 0, chance: 0.5, chances: [0.5, 0.5], price: 0.5 },
    { key: "individualWinner", outcome: 2, chance: 0.4, chances: [0.3, 0.3, 0.4], price: 0.4 },
  ];
  const trade = parseTrade({ kind: "parlay", legs, spend: 100, oddsAt: 1 })!;
  assert.equal(trade.kind, "parlay");
  const placed = applyTrade(freshBook(), trade, 1000);
  assert.ok(placed.ok);
  if (!placed.ok) return;
  const slip = placed.book.positions[0];
  assert.ok(slip.key.startsWith("parlay:"));
  assert.ok(Math.abs(slip.shares - 100 / (0.5 * 0.4)) < 1, "payout = stake ÷ (0.5 × 0.4) ≈ 500");
  assert.equal(placed.book.balance, 900);
  assert.deepEqual(parseBook(JSON.parse(JSON.stringify(placed.book)))?.positions[0].legs?.length, 2, "legs survive saving");
  // Refused: the same bet twice, a leg out of range, a stale price.
  assert.equal(applyTrade(freshBook(), { ...trade, legs: [legs[0], legs[0]] } as never).ok, false);
  assert.equal(applyTrade(freshBook(), { ...trade, legs: [legs[0], { ...legs[1], chance: 0.01, chances: [0.495, 0.495, 0.01], price: 0.01 }] } as never).ok, false);
  assert.equal(applyTrade(freshBook(), { ...trade, legs: [legs[0], { ...legs[1], price: 0.2 }] } as never).ok, false);
  assert.equal(parseTrade({ kind: "parlay", legs: [legs[0]], spend: 100 }), null, "needs 2+ legs");
  // Sell after the hold: value = payout × today's prices multiplied (leg 1 now 0.6 → 500 × 0.6 × 0.4 = 120).
  const now = [{ ...legs[0], chance: 0.6, chances: [0.6, 0.4], price: 0.6 }, legs[1]];
  const early = applyTrade(placed.book, { kind: "sell", index: 0, key: slip.key, chance: 0.24, legs: now, price: 0.24 }, 2000);
  assert.equal(early.ok, false, "10-minute hold");
  const sold = applyTrade(placed.book, { kind: "sell", index: 0, key: slip.key, chance: 0.24, legs: now, price: 0.24 }, 1000 + 11 * 60_000);
  assert.ok(sold.ok && Math.abs(sold.book.balance - (900 + slip.shares * 0.24)) < 1 && sold.book.positions.every((p) => p.settled?.sold));
  assert.equal(applyTrade(placed.book, { kind: "sell", index: 0, key: slip.key, chance: 0.24, price: 0.24 }, 1000 + 11 * 60_000).ok, false, "a parlay sell needs its legs' prices");
});

test("parlay conflicts (owner 2026-12-07): same player and round, same pick, or a nameless line on the same card", async () => {
  const { legsConflict, namesIn } = await import("./predictParlay");
  const people = ["Ace", "Bo", "Cy", "Di", "Maroon", "Gold", "Cam", "Cam Jr"];
  assert.deepEqual(namesIn("Round 2 Ace & Bo vs Cy & Di Margin Ace +1.5", people).sort(), ["Ace", "Bo", "Cy", "Di"]);
  assert.deepEqual(namesIn("Cam Jr over 72.5", people), ["Cam Jr"], "a longer name isn't also the shorter one");
  assert.deepEqual(namesIn("Camden over 72.5", people), [], "whole words only");
  const leg = (key: string, card: string, scope: string, names: string[]) => ({ key, card, scope, names });
  const aceLowR2 = leg("lowRoundToday:1", "lowRoundToday:r1", "r1", ["Ace"]);
  assert.ok(legsConflict(aceLowR2, leg("roundScore:1:a:72.5", "roundScore:r1", "r1", ["Ace"])), "Ace low round + Ace's score, same round");
  assert.ok(!legsConflict(aceLowR2, leg("roundScore:0:a:72.5", "roundScore:r0", "r0", ["Ace"])), "different rounds are fine");
  assert.ok(legsConflict(leg("todayMatches:1:0", "m:r1", "r1", ["Ace", "Bo", "Cy", "Di"]), leg("todayMatches:1:0:m1.5", "m:r1", "r1", ["Ace", "Bo", "Cy", "Di"])), "match winner + its margin");
  assert.ok(!legsConflict(leg("todayMatches:1:0", "m:r1", "r1", ["Ace", "Cy"]), leg("todayMatches:1:1", "m:r1", "r1", ["Bo", "Di"])), "Match 1 + Match 2");
  assert.ok(legsConflict(leg("teamWinner", "tw", "trip", ["Maroon"]), leg("teamSpread:-1.5", "ts", "trip", ["Maroon", "Gold"])), "team winner + team spread");
  assert.ok(legsConflict(leg("lowRound:68", "lowRound", "trip", []), leg("lowRound:70", "lowRound", "trip", [])), "two lines of one ladder");
  assert.ok(!legsConflict(leg("holeInOne", "holeInOne", "trip", []), leg("lowRound:68", "lowRound", "trip", [])));
});

test("settlement (owner 2026-12-07): decided slips pay by themselves, once, and stay as receipts", async () => {
  const { applyTrade, parseBook, parseTrade } = await import("./predictBook");
  const book = { balance: 500, positions: [
    { key: "teamWinner", outcome: 0, shares: 200, paid: 100, at: 1 },
    { key: "individualWinner", outcome: 1, shares: 300, paid: 100, at: 1 },
    { key: "lowRoundToday:r0", outcome: 2, shares: 100, paid: 50, at: 1 },
  ] };
  const trade = parseTrade({ kind: "settle", items: [{ index: 0, key: "teamWinner", rate: 1 }, { index: 1, key: "individualWinner", rate: 0 }, { index: 2, key: "lowRoundToday:r0", rate: 0.5 }] })!;
  const paid = applyTrade(book, trade, 5000);
  assert.ok(paid.ok);
  if (!paid.ok) return;
  assert.equal(paid.book.balance, 500 + 200 + 0 + 50, "won pays 1 a contract, lost 0, a two-way tie half");
  assert.deepEqual(paid.book.positions.map((p) => p.settled?.pays), [200, 0, 50]);
  const again = applyTrade(paid.book, trade, 6000);
  assert.ok(again.ok && again.book.balance === paid.book.balance, "settling twice pays nothing more");
  assert.equal(applyTrade(paid.book, { kind: "sell", index: 0, key: "teamWinner", chance: 1 }, 1e9).ok, false, "can't sell a paid-out bet");
  assert.equal(parseBook(JSON.parse(JSON.stringify(paid.book)))?.positions[0].settled?.pays, 200, "receipts survive saving");
  assert.equal(parseTrade({ kind: "settle", items: [{ index: 0, key: "x", rate: 1.5 }] }), null);
});

test("round bonus: 1,000 to start, +500 as each round's day arrives (owner 2026-12-17)", async () => {
  const { grantedCoins, roundsStarted, ROUND_BONUS } = await import("./predictBook");
  const { walletPnl } = await import("./predictLeaderboard");
  assert.equal(ROUND_BONUS, 500);
  const now = Date.parse("2027-04-24T15:00:00Z");
  const rounds = [{ roundNumber: 1, playDate: "2027-04-23" }, { roundNumber: 2, playDate: "2027-04-24" }, { roundNumber: 3, playDate: "2027-04-24" },
    { roundNumber: 4, playDate: "2027-04-26" }, { roundNumber: 5, playDate: null }];
  assert.equal(roundsStarted(rounds, new Set(), now), 2, "yesterday and today's first round; not the afternoon, later or undated");
  assert.equal(roundsStarted(rounds, new Set([3]), now), 3, "the afternoon round once it has started");
  assert.equal(roundsStarted(rounds, new Set([4]), now), 2, "a later day doesn't count early even if opened");
  assert.equal(grantedCoins(0), 1000);
  assert.equal(grantedCoins(2), 2000);
  // 2,000 given, nothing bet, 2,000 left = no profit.
  assert.equal(walletPnl({ balance: 2000, positions: [] }, new Map(), grantedCoins(2)).pnl, 0);
  assert.equal(walletPnl({ balance: 2000, positions: [] }, new Map()).pnl, 1000, "old callers still count from 1,000");
});
