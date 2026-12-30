import assert from "node:assert/strict";
import test from "node:test";
import { applyTrade, freshBook, type Book, type Position } from "./predictBook";
import { runPredictServer } from "./predictRun";
import { poolsFor, type Pool } from "./predictPools";
import { walletPnl } from "./predictLeaderboard";
import { alignBook, dueItems, headToHeadNow, heldKeys, oldAppBook, oldAppKey, pickIdOf, poolOfPick, positionValue, rateOf } from "./predictPicks";
import { trustedTrade, type ServerOdds } from "./predictTrust";
import type { Market, TripSetup } from "./predictBets";

/**
 * Whole pretend trips through the real odds (owner 2026-12-29: "i dont want there to be bugs"): every bet offered before
 * the trip is bought, then followed to the end the way the server does it. No bet may change who it's on, go unpaid, pay
 * the wrong result, or show a PnL jump when it pays.
 */
const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5], names = ["Hal", "Ace", "Flo", "Bo", "Gus", "Cy", "Ed", "Di"], hc = [18, 2, 8, 6, 14, 9, 5, 12];
const course = { par: PAR, rating: 72, slope: 120 };
const FAIRWAYS = [2, 9, 13];
type Taps = { fairways: (0 | 1 | null)[]; greens: (0 | 1 | null)[]; putts: (number | null)[] };
type Trip = { taps: Record<string, Taps>[]; at: (holes: number) => TripSetup; cards: Record<string, number[]>[]; net: boolean };
function pretendTrip(seed0: number, net: boolean): Trip {
  let seed = seed0 * 7919;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const score = (h: number, par: number) => { const r = rnd(), over = h / 60; return Math.max(2, par + (r < 0.12 ? -1 : r < 0.6 - over ? 0 : r < 0.92 - over / 3 ? 1 : 2)); };
  const one = (o: number) => [0, 1, 2, 3].map((i) => ({ left: [names[i]], right: [names[4 + (i + o) % 4]], points: 1, nassau: false }));
  const rounds = [{ course, day: 1, matches: one(0), fairwayHoles: FAIRWAYS }, { course, day: 2, matches: one(1), fairwayHoles: FAIRWAYS }, { course, day: 2, matches: one(2), fairwayHoles: FAIRWAYS }];
  const cards = rounds.map(() => Object.fromEntries(names.map((n, i) => [n, PAR.map((p) => score(hc[i], p))])));
  // What everyone tapped, their own way (never the same as "par or better"). Gus never taps anything in Round 1; Ed skips the green on 3.
  const taps = rounds.map((_, r) => Object.fromEntries(names.map((n): [string, Taps] => { const none = n === "Gus" && r === 0;
    return [n, { fairways: PAR.map((p) => (none || p === 3 ? null : rnd() < 0.5 ? 1 : 0)), greens: PAR.map((_, h) => { const hit = rnd() < 0.4 ? 1 : 0; return none || (n === "Ed" && r === 0 && h === 2) ? null : hit; }), putts: PAR.map(() => (none ? null : 1 + Math.floor(rnd() * 3))) }]; })));
  return { cards, net, taps, at: (holes) => {
    const list = names.map((name, i) => ({ id: name, name, team: (i < 4 ? 0 : 1) as 0 | 1, rounds: [], handicapIndex: hc[i] }));
    // The trip's data can list the players in another order each time: it must not matter.
    const players = holes % 2 ? [...list].reverse() : [...list.slice(3), ...list.slice(0, 3)];
    const live = { holes: Object.fromEntries(names.map((n) => [n, rounds.map((_, r) => PAR.map((_, h) => (r * 18 + h < holes ? cards[r][n][h] : null)))])),
      cards: Object.fromEntries(names.map((n) => [n, rounds.map((_, r) => { const seen = <T,>(list: T[]) => list.map((x, h) => (r * 18 + h < holes ? x : null));
        return { fairways: seen(taps[r][n].fairways), greens: seen(taps[r][n].greens), putts: seen(taps[r][n].putts), start: 1, started: r * 18 < holes, closed: (r + 1) * 18 <= holes }; })])) };
    return { players, teamNames: ["Maroon", "White"], teamEvent: true, net, rounds, currentRound: Math.min(2, Math.floor(holes / 18)), ...(holes ? { live } : {}) };
  } };
}
const oddsOf = (markets: Market[]): ServerOdds => ({ pools: new Map(markets.flatMap(poolsFor).map((p) => [p.key, p])), h2h: headToHeadNow(markets) });
const HOUR = 3_600_000;

for (const net of [false, true]) test(`a whole ${net ? "net" : "gross"} trip: every bet keeps its pick, pays once and pays right`, () => {
  const trip = pretendTrip(net ? 2 : 1, net);
  const first = oddsOf(runPredictServer(trip.at(0)));
  // Every open side of every bet, 10 coins each, 100 bets a wallet.
  const all: Position[] = [...first.pools.values()].flatMap((p) => p.outcomes.flatMap((_, outcome) => {
    if (!(p.chances[outcome] > 0 && p.chances[outcome] < 1)) return [];
    const asked = trustedTrade({ kind: "buy", key: p.key, outcome, chance: 0.5, chances: p.chances, spend: 10 }, freshBook(), first);
    assert.ok(asked.ok, `${p.key} can be bought`);
    const bought = applyTrade(freshBook(), asked.trade, 1);
    assert.ok(bought.ok);
    assert.ok(Math.abs(walletPnl(bought.book, first.pools).pnl) < 1e-6, `${p.key}: buying alone never changes PnL`);
    return bought.book.positions;
  }));
  assert.ok(all.length > 5000, `${all.length} bets`);
  const label = (p: Position, odds: ServerOdds) => { const on = poolOfPick(p, odds.pools); return on ? `${on.pool.title}: ${on.pool.outcomes[on.outcome]}` : null; };
  const bets = all.map((p) => ({ said: label(p, first)! }));
  let books: Book[] = Array.from({ length: Math.ceil(all.length / 100) }, (_, i) => ({ balance: 0, positions: all.slice(i * 100, i * 100 + 100) }));
  const problems: string[] = [];
  for (const holes of [9, 20, 31, 45, 54]) {
    const odds = oddsOf(runPredictServer({ ...trip.at(holes), held: heldKeys(books) }));
    books = books.map((book, b) => {
      const aligned = alignBook(book, odds.pools, odds.h2h);
      aligned.positions.forEach((p, i) => {
        if (p.settled) return;
        const said = label(p, odds), id = b * 100 + i;
        if (said === null) problems.push(`${holes}: no price for ${bets[id].said}`);
        else if (said !== bets[id].said) problems.push(`${holes}: "${bets[id].said}" became "${said}"`);
      });
      const before = walletPnl(aligned, odds.pools).pnl, items = dueItems(aligned, odds.pools);
      const paid = items.length ? applyTrade(aligned, { kind: "settle", items }, holes) : null;
      if (paid && !paid.ok) throw new Error(paid.error);
      const next = paid ? paid.book : aligned;
      if (Math.abs(walletPnl(next, odds.pools).pnl - before) > 1e-6) problems.push(`${holes}: PnL jumped at payout`);
      return next;
    });
  }
  assert.deepEqual(problems.slice(0, 10), []);
  const done = books.flatMap((b) => b.positions);
  assert.equal(done.filter((p) => !p.settled).length, 0, "nothing is left unpaid");
  assert.equal(done.length, all.length, "no bet went missing");

  // The results against the real cards, worked out here on their own (not by the odds).
  const total = (n: string, rs: number[]) => rs.reduce((a, r) => a + trip.cards[r][n].reduce((x, y) => x + y, 0), 0);
  const strokes = (n: string, rounds: number) => (net ? Math.round(hc[names.indexOf(n)] * 120 / 113) * rounds : 0);
  const stand = names.map((n) => [n, total(n, [0, 1, 2]) - strokes(n, 3)] as const), low = Math.min(...stand.map(([, t]) => t)), winners = stand.filter(([, t]) => t === low).map(([n]) => n);
  const pays = (p: Position) => p.settled!.pays, right = (p: Position, won: boolean) => assert.ok(Math.abs(pays(p) - (won ? p.shares : 0)) < 1e-6, `${p.key} ${p.pick ?? p.outcome} should have ${won ? "won" : "lost"}`);
  let checked = 0;
  for (const p of done) {
    const parts = p.key.split(":");
    if (p.key === "individualWinner") {
      checked++;
      if (winners.length > 1 && winners.includes(p.pick!)) assert.ok(Math.abs(pays(p) - p.paid) < 1e-6, "a tie gives the stake back");
      else right(p, winners[0] === p.pick);
    } else if (parts[0] === "roundScore" && parts.length === 4) { checked++; const over = total(parts[2], [Number(parts[1])]) > Number(parts[3]); right(p, (p.outcome === 0) === over); }
    else if (parts[0] === "headToHead") {
      checked++;
      const rs = parts[1] === "trip" ? [0, 1, 2] : parts[1] === "day2" ? [1, 2] : [Number(parts[1].slice(5)) - 1];
      const at = (n: string) => total(n, rs) - strokes(n, rs.length), ahead = at(parts[3]) - at(parts[2]);
      // The winner bet is [first player, Tie, second player], on strokes.
      if (parts[4] === "win") right(p, p.outcome === (ahead > 0 ? 0 : ahead < 0 ? 2 : 1));
      else right(p, (p.outcome === 0) === (ahead + Number(parts[4]) > 0));
    }
  }
  // Hole Bets, Player Points and the stat lines, from the taps and the cards (owner 2026-12-29).
  const back = (p: Position) => assert.ok(Math.abs(pays(p) - p.paid) < 1e-6, `${p.key} should give the coins back`);
  const points = (n: string) => trip.cards.reduce((sum, card, r) => {
    const i = names.indexOf(n), rival = i < 4 ? names[4 + (i + r) % 4] : names[(i - 4 - r + 8) % 4];
    let up = 0; for (let h = 0; h < 18; h++) up += Math.sign(card[rival][h] - card[n][h]);
    return sum + (Math.sign(up) + 1) / 2;
  }, 0);
  // Birdies and doubles or worse for the whole trip, each player's and everyone's (owner 2026-12-30).
  const count = (n: string, birdies: boolean) => trip.cards.reduce((a, card) => a + card[n].filter((s, h) => (birdies ? s < PAR[h] : s >= PAR[h] + 2)).length, 0);
  const seen = { fw: 0, gr: 0, sc: 0, points: 0, stats: 0, back: 0, trip: 0, group: 0 };
  for (const p of done) {
    const parts = p.key.split(":"), n = parts[3];
    if (parts[0] === "holeBets") {
      const h = Number(parts[2]) - 1, type = parts[3] as "fw" | "gr" | "sc", who = parts[4], tapped = type === "fw" ? trip.taps[0][who].fairways[h] : trip.taps[0][who].greens[h];
      seen[type]++;
      if (type === "sc") right(p, (p.outcome === 0) === trip.cards[0][who][h] > Number(parts[5]));
      else if (tapped === null) { seen.back++; back(p); } else right(p, (p.outcome === 0) === (tapped === 1));
      assert.ok(type === "gr" ? PAR[h] === 3 : type === "fw" ? FAIRWAYS.includes(h + 1) : PAR[h] === 3 || FAIRWAYS.includes(h + 1), `${p.key} is one of the round's holes`);
    } else if ((parts[0] === "roundBirdies" || parts[0] === "roundDoubles") && parts[1] === "null") {
      seen.trip++; right(p, (p.outcome === 0) === count(parts[2], parts[0] === "roundBirdies") > Number(parts[3]));
    } else if (parts[0] === "groupBirdies" || parts[0] === "groupDoubles") {
      seen.group++; right(p, (p.outcome === 0) === names.reduce((a, n) => a + count(n, parts[0] === "groupBirdies"), 0) > Number(parts[1]));
    } else if (parts[0] === "playerPoints" && !net) {
      seen.points++; assert.equal(Number(parts[3]) % 1, 0.5, "always .5");
      if (points(parts[2]) === Number(parts[3])) { seen.back++; back(p); } else right(p, (p.outcome === 0) === points(parts[2]) > Number(parts[3]));
    } else if (parts[0] === "roundStats" && /^\d+$/.test(parts[1]) && parts[2] === "gir" && parts.length === 5) {
      const greens = trip.taps[Number(parts[1])][n].greens, hit = greens.filter((x) => x === 1).length, blank = greens.filter((x) => x === null).length, line = Number(parts[4]);
      seen.stats++;
      if (hit > line || hit + blank < line) right(p, (p.outcome === 0) === hit > line); else { seen.back++; back(p); }
    }
  }
  assert.ok(seen.fw >= 48 && seen.gr >= 48 && seen.sc > 100 && (net || seen.points > 20) && seen.stats > 100 && seen.back > 10 && seen.trip > 40 && seen.group > 10, JSON.stringify(seen));
  assert.ok(checked > 1000, `${checked} results checked against the cards`);
});

const pool = (key: string, ids: string[], chances: number[], done = false): Pool => ({ key, title: key, ids, outcomes: ids, chances, ...(done ? { done } : {}) });
const odds = (pools: Pool[], h2h: ServerOdds["h2h"] = null): ServerOdds => ({ pools: new Map(pools.map((p) => [p.key, p])), h2h });

test("a bet stays on its player when the list changes, Yes or No, and a player who left has no price", () => {
  const now = odds([pool("individualWinner", ["Ace", "Bo", "Cy"], [0.2, 0.3, 0.5])]), later = odds([pool("individualWinner", ["Aaron", "Ace", "Bo", "Cy"], [0.1, 0.1, 0.3, 0.5])]);
  const saved = alignBook({ balance: 0, positions: [{ key: "individualWinner", outcome: 1, shares: 10, paid: 3 }, { key: "individualWinner|no:1", outcome: 1, shares: 10, paid: 7 }] }, now.pools, null);
  assert.deepEqual(saved.positions.map((p) => p.pick), ["Bo", "Bo"], "a bet from before takes the player it's on now");
  const moved = alignBook(saved, later.pools, null);
  assert.deepEqual(moved.positions.map((p) => [p.key, p.outcome]), [["individualWinner", 2], ["individualWinner|no:2", 1]]);
  assert.equal(alignBook(moved, later.pools, null), moved, "nothing to change: the same wallet");
  const gone = odds([pool("individualWinner", ["Ace", "Cy"], [0.4, 0.6])]);
  assert.deepEqual(positionValue(saved.positions[0], gone.pools), { value: 3, priced: false }, "never someone else's price");
  assert.equal(pickIdOf(now.pools, "individualWinner|no:2", 0), "Cy");
});

test("the phone can't make up a price or a result", () => {
  const server = odds([pool("individualWinner", ["Ace", "Bo", "Cy"], [0.8, 0.15, 0.05]), pool("lastPlace", ["Ace", "Bo", "Cy"], [0, 0, 1], true)]);
  const cheap = trustedTrade({ kind: "buy", key: "individualWinner", outcome: 0, pick: "Ace", chance: 0.01, chances: [0.01, 0.5, 0.49], spend: 100 }, freshBook(), server);
  assert.ok(cheap.ok && cheap.trade.kind === "buy" && cheap.trade.chance === 0.8, "the server's price, not the phone's");
  assert.equal(trustedTrade({ kind: "buy", key: "lastPlace", outcome: 2, pick: "Cy", chance: 0.5, spend: 100 }, freshBook(), server).ok, false, "decided");
  // An older app sends a place in the list: only taken when its odds are the server's.
  const old = (chances: number[]) => trustedTrade({ kind: "buy", key: "individualWinner", outcome: 0, chance: chances[0], chances, spend: 100 }, freshBook(), server);
  assert.ok(old([0.8, 0.15, 0.05]).ok);
  assert.equal(old([0.15, 0.8, 0.05]).ok, false, "another order: refused, not put on someone else");
  // A sale at a made-up price, and a "No" sold after the list moved.
  const book: Book = { balance: 0, positions: [{ key: "individualWinner", outcome: 1, pick: "Bo", shares: 100, paid: 15 }] };
  const sale = trustedTrade({ kind: "sell", index: 0, key: "individualWinner", chance: 0.99 }, book, server);
  assert.ok(sale.ok && sale.trade.kind === "sell" && sale.trade.chance === 0.15);
});

test("Head To Head bets carry their round, and older app builds still read and sell them", () => {
  const h2h = { round: 1, day: 2 };
  const server = odds([{ key: "headToHead:round2:Ace:Bo:-1.5", title: "", outcomes: ["Ace -1.5", "Bo +1.5"], chances: [0.4, 0.6] }], h2h);
  const bought = trustedTrade({ kind: "buy", key: "headToHead:today:Ace:Bo:-1.5", outcome: 0, chance: 0.4, chances: [0.4, 0.6], spend: 100 }, freshBook(), server);
  assert.ok(bought.ok && bought.trade.kind === "buy" && bought.trade.key === "headToHead:round2:Ace:Bo:-1.5");
  const book: Book = { balance: 0, positions: [{ key: "headToHead:round2:Ace:Bo:-1.5", outcome: 0, shares: 250, paid: 100 }, { key: "headToHead:round1:Ace:Bo:-1.5", outcome: 0, shares: 250, paid: 100 }, { key: "headToHead:day2:Ace:Bo:0.5", outcome: 0, shares: 2, paid: 1 }] };
  assert.deepEqual(oldAppBook(book, h2h).positions.map((p) => p.key), ["headToHead:today:Ace:Bo:-1.5", "headToHead:round1:Ace:Bo:-1.5", "headToHead:day:Ace:Bo:0.5"]);
  assert.equal(oldAppKey("headToHead:round21:A:B:1.5", h2h), "headToHead:round21:A:B:1.5");
  const sold = trustedTrade({ kind: "sell", index: 0, key: "headToHead:today:Ace:Bo:-1.5", chance: 0.9 }, book, server);
  assert.ok(sold.ok && applyTrade(book, sold.trade, HOUR).ok);
});

test("decided bets count at exactly what they pay: ties at the stake back, parlays without their pushed leg", () => {
  const { pools } = odds([pool("a", ["X", "Y"], [1, 0], true), pool("tie", ["X", "Y"], [0.5, 0.5], true), pool("open", ["X", "Y"], [0.25, 0.75])]);
  const at = (key: string, outcome: number) => positionValue({ key, outcome, shares: 1000, paid: 100 }, pools).value;
  assert.deepEqual([at("a", 0), at("a", 1), at("tie", 0)], [1000, 0, 100]);
  const parlay = (keys: [string, number, number][]): Position => ({ key: "parlay:1", outcome: 0, shares: 1000, paid: 100, legs: keys.map(([key, outcome, price]) => ({ key, outcome, price })) });
  assert.equal(rateOf(parlay([["a", 0, 0.5], ["tie", 0, 0.2]]), pools), 0.2, "the tied leg drops out");
  assert.equal(rateOf(parlay([["a", 0, 0.5], ["open", 0, 0.2]]), pools), null);
  assert.equal(rateOf(parlay([["a", 1, 0.5], ["open", 0, 0.2]]), pools), 0, "one lost leg ends it");
  assert.deepEqual(positionValue(parlay([["a", 0, 0.5], ["tie", 0, 0.2], ["open", 0, 0.2]]), pools), { value: 50, priced: true });
  assert.deepEqual(positionValue(parlay([["a", 0, 0.5], ["gone", 0, 0.2]]), pools), { value: 100, priced: false });
});
