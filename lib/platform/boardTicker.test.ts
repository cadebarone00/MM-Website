import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTickerFeed, seededRandom, tickerLine, tickerLoop, tickerRound, FRIENDS_PER_LOOP, type TickerFriendRound, type TickerLoaders, type TickerRound } from "./boardTicker.ts";
import type { PlayerRoundHole } from "./playerRounds.ts";

const TODAY = "2026-12-08";
const hole = (number: number, over: Partial<PlayerRoundHole> = {}): PlayerRoundHole =>
  ({ number, par: number % 3 === 0 ? 3 : 4, strokes: 5, putts: 2, fairway: "center", green: "left", ...over });
const card = (n: 9 | 18, over: (i: number) => Partial<PlayerRoundHole> = () => ({})) => Array.from({ length: n }, (_, i) => hole(i + 1, over(i)));
const base: TickerRound = { date: "2026-12-06", course: "Balata GC", holes: 18, total: 84, par: 72, fwy: { hit: 9, of: 13 }, grn: { hit: 5, of: 11 }, putts: 31 };
const friend = (key: string, date: string, name = key): TickerFriendRound => ({ ...base, key, name, date, course: "Arnold Palmer", total: 78 });

test("the line: label, date, course, score (to par), then only the stats tracked — no dots", () => {
  assert.equal(tickerLine("My Previous Round", base), "MY PREVIOUS ROUND  DEC 6  BALATA GC  84 (+12)  FWY 69%  GRN 45%  PUTTS 31");
  assert.equal(tickerLine("Collin Ross", { ...base, date: "2026-12-08", course: "Arnold Palmer", total: 78, par: 72, fwy: null, grn: null, putts: null }), "COLLIN ROSS  DEC 8  ARNOLD PALMER  78 (+6)");
  assert.ok(!tickerLine("x", base).includes("·") && !tickerLine("x", base).includes("•"));
  assert.match(tickerLine("x", { ...base, total: 72 }), / 72 \(E\)/);
  assert.match(tickerLine("x", { ...base, total: 70 }), / 70 \(−2\)/);
  assert.match(tickerLine("x", { ...base, holes: 9, par: 36, total: 40 }), /BALATA GC {2}9 HOLES {2}40 \(\+4\)/);
  assert.match(tickerLine("x", { ...base, par: null }), /BALATA GC {2}84 {2}FWY/, "total-only round: no to-par");
});

test("stats come only from what was tracked", () => {
  const full = tickerRound({ datePlayed: TODAY, course: { name: " Balata GC " }, holesPlayed: 18, total: 90, holes: card(18) });
  assert.equal(full.course, "Balata GC");
  assert.equal(full.par, 6 * 3 + 12 * 4);
  assert.deepEqual(full.fwy, { hit: 12, of: 12 }, "par 3s don't count for fairways");
  assert.deepEqual(full.grn, { hit: 0, of: 18 });
  assert.equal(full.putts, 36);
  const bare = tickerRound({ datePlayed: TODAY, course: { name: "X" }, holesPlayed: 18, total: 90, holes: card(18, () => ({ fairway: null, green: null, putts: null })) });
  assert.deepEqual([bare.fwy, bare.grn, bare.putts], [null, null, null]);
  const somePutts = tickerRound({ datePlayed: TODAY, course: { name: "X" }, holesPlayed: 18, total: 90, holes: card(18, (i) => ({ putts: i < 10 ? 2 : null })) });
  assert.equal(somePutts.putts, null, "putts only when every hole has them");
  const totalOnly = tickerRound({ datePlayed: TODAY, course: { name: "X" }, holesPlayed: 18, total: 90, holes: [] });
  assert.equal(totalOnly.par, null);
});

test("loop: my round first (60 days), then up to 5 friends from the last 14 days, no repeats", () => {
  const friends = ["a", "b", "c", "d", "e", "f", "g"].map((k, i) => friend(k, `2026-12-0${(i % 8) + 1}`));
  const items = tickerLoop({ me: base, friends }, TODAY, seededRandom(1));
  assert.match(items[0], /^MY PREVIOUS ROUND/);
  assert.equal(items.length, 1 + FRIENDS_PER_LOOP);
  assert.equal(new Set(items).size, items.length);
  assert.deepEqual(tickerLoop({ me: { ...base, date: "2026-10-01" }, friends: [] }, TODAY, seededRandom(1)), [], "my round older than 60 days is skipped");
  assert.equal(tickerLoop({ me: { ...base, date: "2026-10-09" }, friends: [] }, TODAY, seededRandom(1)).length, 1, "exactly 60 days still shows");
  assert.deepEqual(tickerLoop({ me: null, friends: [friend("old", "2026-11-23")] }, TODAY, seededRandom(1)), [], "a friend from 15 days ago is too old");
  assert.equal(tickerLoop({ me: null, friends: [friend("ok", "2026-11-24")] }, TODAY, seededRandom(1)).length, 1);
  assert.deepEqual(tickerLoop({ me: null, friends: [] }, TODAY, seededRandom(1)), [], "nothing → blank strip");
});

test("a friend shows once, with their newest round", () => {
  const items = tickerLoop({ me: null, friends: [friend("cam", "2026-12-01", "Cam Latto"), { ...friend("cam", "2026-12-07", "Cam Latto"), total: 75 }] }, TODAY, seededRandom(4));
  assert.deepEqual(items, ["CAM LATTO  DEC 7  ARNOLD PALMER  75 (+3)  FWY 69%  GRN 45%  PUTTS 31"]);
});

test("random but fresh: different loops shuffle differently, newer rounds picked more often", () => {
  const friends = Array.from({ length: 10 }, (_, i) => friend(`f${i}`, i < 5 ? "2026-12-08" : "2026-11-25"));
  const orders = new Set(Array.from({ length: 6 }, (_, seed) => tickerLoop({ me: null, friends }, TODAY, seededRandom(seed)).join("|")));
  assert.ok(orders.size > 1, "a new loop = a new shuffle");
  let fresh = 0, stale = 0;
  for (let seed = 0; seed < 300; seed++) for (const line of tickerLoop({ me: null, friends }, TODAY, seededRandom(seed))) { if (line.includes("DEC 8")) fresh++; else stale++; }
  assert.ok(fresh > stale * 2, `fresh ${fresh} vs stale ${stale}`);
});

const loaders = (over: Partial<TickerLoaders> = {}): TickerLoaders => ({
  myRounds: async () => [
    { datePlayed: "2026-12-01", course: { name: "Old" }, holesPlayed: 18, holes: [], total: 90 },
    { datePlayed: "2026-12-06", course: { name: "Removed" }, holesPlayed: 18, holes: [], total: 80, removedFromProfile: true },
    { datePlayed: "2026-12-05", course: { name: "Newest kept" }, holesPlayed: 18, holes: [], total: 85 },
  ],
  friends: async () => ["pub", "priv"],
  recentlyPlayed: async (ids) => [...ids, "stranger"],
  names: async () => new Map([["pub", "Collin Ross"], ["priv", "Private Pat"]]),
  // The database's privacy check: the private friend's rounds come back empty for me.
  roundsISee: async (id) => id === "pub" ? [{ datePlayed: "2026-12-08", course: { name: "Arnold Palmer" }, holesPlayed: 18, holes: [], total: 78 }] : [],
  ...over,
});

test("server feed: my newest kept round; only friends whose rounds I may see; never a stranger", async () => {
  const seen: string[] = [];
  const feed = await buildTickerFeed(loaders({ roundsISee: async (id) => { seen.push(id); return loaders().roundsISee(id); } }), TODAY);
  assert.equal(feed.me?.course, "Newest kept");
  assert.deepEqual(feed.friends.map((f) => [f.key, f.name, f.course]), [["pub", "Collin Ross", "Arnold Palmer"]]);
  assert.ok(!seen.includes("stranger"), "not a friend → never looked up");
});

test("server feed: no friends, failures and old rounds stay quiet", async () => {
  assert.deepEqual((await buildTickerFeed(loaders({ friends: async () => [] }), TODAY)).friends, []);
  const broken = await buildTickerFeed(loaders({ myRounds: async () => { throw new Error("x"); }, recentlyPlayed: async () => { throw new Error("x"); } }), TODAY);
  assert.deepEqual(broken, { me: null, friends: [] });
  const old = await buildTickerFeed(loaders({ roundsISee: async () => [{ datePlayed: "2026-11-01", course: { name: "Old" }, holesPlayed: 18, holes: [], total: 80 }] }), TODAY);
  assert.deepEqual(old.friends, []);
});
