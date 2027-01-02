import assert from "node:assert/strict";
import test from "node:test";
import type { ProfileHistoryRound } from "./playerRoundsRows";
import { marginOutcomes, ACE_CHANCE_PER_PAR3, UPSET_SHARE, BETS, betAllowed, fixedPointsTotal, holeInOneChance, priceTrip, type Market, type TripSetup } from "./predictBets";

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
const teamTrip: TripSetup = {
  players, teamNames: ["Maroon", "Gold"], teamEvent: true,
  rounds: [
    { course, matches: [{ left: ["a"], right: ["c"], points: 1, nassau: false }, { left: ["b"], right: ["d"], points: 1, nassau: false }] },
    { course, matches: [{ left: ["a", "b"], right: ["c", "d"], points: 2, nassau: false }] },
  ],
};
const get = <K extends Market["kind"]>(markets: Market[], bet: string) => markets.find((m) => m.bet === bet) as Extract<Market, { kind: K }>;
/** Lists keep one fixed order (owner 2026-12-29), so the favorite is the one with the best odds, not the first. */
const best = (xs: { id: string; chance: number }[]) => xs.reduce((a, b) => (b.chance > a.chance ? b : a)).id;
const sum = (xs: { chance: number }[]) => xs.reduce((a, x) => a + x.chance, 0);

test("37 bets in 4 tabs; team bets aren't offered for individual-only trips", () => {
  assert.equal(BETS.length, 37);
  assert.equal(betAllowed("teamWinner", false), false);
  assert.equal(betAllowed("birdies", false), true);
  const individual = priceTrip({ ...teamTrip, teamEvent: false, rounds: teamTrip.rounds.map((r) => ({ ...r, matches: [] })) }, 1500, 2);
  assert.ok(!individual.some((m) => m.bet === "teamWinner" || m.bet === "matchMargin"));
  assert.ok(individual.some((m) => m.bet === "individualWinner"));
});

test("team bets: the stronger team is favoured, chances add up, spreads move with the line", () => {
  const markets = priceTrip(teamTrip, 3000, 4);
  const winner = get<"outcomes">(markets, "teamWinner");
  assert.ok(Math.abs(sum(winner.outcomes) - 1) < 1e-9);
  assert.ok(winner.outcomes[0].chance > winner.outcomes[1].chance, "Maroon (the better players) favoured");
  const spread = get<"spread">(markets, "teamSpread");
  for (let i = 1; i < spread.lines.length; i++) assert.ok(spread.lines[i].chanceA >= spread.lines[i - 1].chanceA, "giving Maroon more points only helps");
  assert.ok(spread.lines.some((l) => l.spread === spread.defaultSpread));
  const top = get<"outcomes">(markets, "topPointEarner");
  assert.equal(best(top.outcomes), "a");
  assert.ok(Math.abs(sum(top.outcomes) - 1) < 1e-9);
  // Largest match margin: separate results (smallest first) whose chances add up to 1.
  const margin = get<"outcomes">(markets, "matchMargin");
  assert.ok(margin.outcomes.at(-1)!.label.endsWith("or bigger"));
  assert.ok(Math.abs(sum(margin.outcomes) - 1) < 1e-9);
});

test("scoring ladders, most / least and the net winner", () => {
  const markets = priceTrip({ ...teamTrip, net: true }, 3000, 6); // Individual Winner is net on a net trip
  const low = get<"ladder">(markets, "lowRound");
  assert.ok(low.lines.length >= 3);
  for (let i = 1; i < low.lines.length; i++) assert.ok(low.lines[i].chance >= low.lines[i - 1].chance, "under a higher number is more likely");
  assert.ok(low.lines.every((l) => l.label.startsWith("Under ")));
  const high = get<"ladder">(markets, "highTotal");
  for (let i = 1; i < high.lines.length; i++) assert.ok(high.lines[i].chance <= high.lines[i - 1].chance);
  const birdies = get<"twoSided">(markets, "birdies");
  assert.equal(best(birdies.most), "a");
  assert.equal(best(birdies.least), "d");
  const gross = get<"outcomes">(markets, "lowTotal"), net = get<"outcomes">(markets, "individualWinner");
  assert.equal(best(gross.outcomes), "a");
  assert.ok(net.outcomes.find((o) => o.id === "d")!.chance > gross.outcomes.find((o) => o.id === "d")!.chance, "handicaps help the high handicapper");
});

test("hole in one: 1 in 12,500 per par 3, times every par 3 every player plays", () => {
  const expected = 1 - (1 - ACE_CHANCE_PER_PAR3) ** (4 * 2 * 4);
  assert.ok(Math.abs(holeInOneChance(teamTrip) - expected) < 1e-12);
  assert.ok(holeInOneChance(teamTrip) > 0.002 && holeInOneChance(teamTrip) < 0.003);
});

test("live scores move the odds: a hot start helps, a finished trip is certain, an ace makes it 100%", () => {
  const before = priceTrip(teamTrip, 3000, 8);
  const bo = (markets: Market[]) => get<"outcomes">(markets, "lowTotal").outcomes.find((o) => o.id === "b")!.chance;
  // Bo (a 14) is 8 under through 18 holes of round 1.
  const hot = PAR.map((p, i) => i < 8 ? p - 1 : p);
  const after = priceTrip({ ...teamTrip, live: { holes: { b: [hot] } } }, 3000, 8);
  assert.ok(bo(after) > bo(before) + 0.1, `${bo(before)} → ${bo(after)}`);
  // Every round finished: whoever has the lowest total is a lock.
  const totals = { a: [80, 80], b: [70, 70], c: [90, 90], d: [95, 95] };
  const done = priceTrip({ ...teamTrip, live: { roundTotals: totals } }, 500, 8);
  assert.equal(bo(done), 1);
  const ace = PAR.map((p) => p === 3 ? 1 : p);
  assert.equal(holeInOneChance({ ...teamTrip, live: { holes: { c: [ace] } } }), 1);
  assert.ok(holeInOneChance({ ...teamTrip, live: { roundTotals: totals } }) === 0, "no par 3s left to play");
});

test("today's matches: odds per match that follow the live holes", () => {
  type Matches = Extract<Market, { kind: "matches" }>;
  const start = priceTrip(teamTrip, 3000, 10).find((m) => m.bet === "todayMatches") as Matches;
  assert.equal(start.round, 0);
  assert.equal(start.matches.length, 2);
  assert.equal(start.matches[0].status, "Not started");
  assert.ok(Math.abs(start.matches[1].chances.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  // Bo (14) v Di (28): Di leads 3 up through 9 → Di's chance jumps.
  const bo = PAR.map((p, i) => i < 9 ? p + 1 : null), di = PAR.map((p, i) => i < 9 ? (i < 3 ? p : p + 1) : null);
  const live = priceTrip({ ...teamTrip, live: { holes: { b: [bo], d: [di] } } }, 3000, 10).find((m) => m.bet === "todayMatches") as Matches;
  assert.equal(live.matches[1].status, "Thru 9, Di 3 UP");
  assert.ok(live.matches[1].chances[2] > start.matches[1].chances[2] + 0.05, `${start.matches[1].chances[2]} → ${live.matches[1].chances[2]}`);
  // Net match play: handicap strokes make the 28 a real chance against the 14 from the first tee.
  const netTrip = { ...teamTrip, rounds: teamTrip.rounds.map((r) => ({ ...r, matches: r.matches.map((m) => ({ ...m, net: true })) })) };
  const net = priceTrip(netTrip, 3000, 10).find((m) => m.bet === "todayMatches") as Matches;
  assert.ok(net.matches[1].chances[2] > start.matches[1].chances[2] + 0.15, `gross ${start.matches[1].chances[2]} vs net ${net.matches[1].chances[2]}`);
  // Ace closes out Cy 5&4.
  const ace = PAR.map((p, i) => i < 14 ? (i < 5 ? p - 1 : p) : null), cy = PAR.map((p, i) => i < 14 ? p : null);
  const done = priceTrip({ ...teamTrip, live: { holes: { a: [ace], c: [cy] } } }, 1000, 10).find((m) => m.bet === "todayMatches") as Matches;
  assert.equal(done.matches[0].status, "Ace won 5&4");
  assert.equal(done.matches[0].chances[0], 1);
});

test("round over / unders: a line near 50 / 50 per player, and birdies already made raise it", () => {
  type Lines = Extract<Market, { kind: "playerLines" }>;
  const start = priceTrip(teamTrip, 3000, 12).find((m) => m.bet === "roundBirdies") as Lines;
  assert.equal(start.rows.length, 4);
  for (const row of start.rows) assert.ok(row.line % 1 === 0.5 && (row.line === 0.5 || (row.over > 0.15 && row.over < 0.85)), JSON.stringify(row));
  assert.ok(start.rows.find((r) => r.id === "a")!.line >= start.rows.find((r) => r.id === "d")!.line, "the better player gets the higher birdie line");
  // Di has 3 birdies through 6: their line can't sit below 3.5 any more.
  const hot = PAR.map((p, i) => i < 6 ? (i < 3 ? p - 1 : p) : null);
  const live = priceTrip({ ...teamTrip, live: { holes: { d: [hot] } } }, 3000, 12).find((m) => m.bet === "roundBirdies") as Lines;
  const di = live.rows.find((r) => r.id === "d")!;
  assert.equal(di.count, 3);
  assert.ok(di.line >= 3.5);
  const doubles = priceTrip(teamTrip, 3000, 12).find((m) => m.bet === "roundDoubles") as Lines;
  assert.ok(doubles.rows.find((r) => r.id === "d")!.line > doubles.rows.find((r) => r.id === "a")!.line, "the higher handicap gets the higher doubles line");
});

test("player score and greens / fairways / putts over / unders: better players get lower score lines, more greens, fewer putts", () => {
  const markets = priceTrip(teamTrip, 2000, 5);
  const round = get<"playerLines">(markets, "roundScore"), trip = get<"playerLines">(markets, "tripScore");
  assert.ok(round.rows[0].line < round.rows[3].line && trip.rows[0].line < trip.rows[3].line);
  assert.ok(trip.rows[0].line > round.rows[0].line * 1.8, "trip line covers both rounds");
  const stats = get<"statLines">(markets, "tripStats").stats;
  assert.ok(stats.gir[0].line > stats.gir[3].line && stats.fairways[0].line >= stats.fairways[3].line && stats.putts[0].line < stats.putts[3].line);
  for (const r of [...round.rows, ...stats.putts]) assert.ok(r.over > 0.25 && r.over < 0.75, "lines sit near 50 / 50");
  // Live: strokes already made count, and the line can't sit below them.
  const live = priceTrip({ ...teamTrip, live: { holes: { a: [PAR.map((p, h) => h < 9 ? p + 3 : null)] } } }, 2000, 5);
  const a = get<"playerLines">(live, "roundScore").rows[0];
  assert.ok(a.count > 0 && a.line > round.rows[0].line && a.line > a.count);
});

test("largest match margin: always the same results, smallest first (owner 2026-12-29)", () => {
  const rows = (leads: number[]) => marginOutcomes(leads).map((o) => [o.label, o.chance]);
  assert.deepEqual(rows([1, 2, 2, 3, 3, 3, 4, 4, 5, 9]),
    [["2&1 or smaller", 0.3], ["3&2", 0.3], ["4&3", 0.2], ["5&4", 0.1], ["6&5", 0], ["7&6", 0], ["8&7", 0], ["9&8 or bigger", 0.1]]);
  // Decided: the same rows, one of them at 1, so a bet on any of them pays or loses.
  assert.deepEqual(rows([6, 6, 6]).filter(([, c]) => c), [["6&5", 1]]);
  assert.deepEqual(marginOutcomes([6]).map((o) => o.id), marginOutcomes([3, 10]).map((o) => o.id));
});

test("over / under wheel: every line ends in .5, one apart, odds fall as the line rises, pools for each", async () => {
  const { poolsFor } = await import("./predictPools");
  const markets = priceTrip(teamTrip, 3000, 21);
  for (const bet of ["lowRound", "highTotal", "highRound"] as const) {
    const ladder = get<"ladder">(markets, bet);
    assert.ok(ladder.lines.length >= 3 && ladder.lines.every((l) => Math.abs(l.line % 1) === 0.5 && l.chance >= 0.05 && l.chance <= 0.95), bet);
    for (let i = 1; i < ladder.lines.length; i++) assert.equal(ladder.lines[i].line - ladder.lines[i - 1].line, 1);
  }
  for (const m of markets) {
    const rows = m.kind === "playerLines" ? m.rows : m.kind === "statLines" ? Object.values(m.stats).flat() : [];
    for (const row of rows) {
      assert.ok(row.lines.some((l) => l.line === row.line), "the 50 / 50 line is on the wheel");
      assert.ok(row.lines.every((l) => l.line % 1 === 0.5 && l.line > row.count), JSON.stringify(row));
      for (let i = 1; i < row.lines.length; i++) assert.ok(row.lines[i].line - row.lines[i - 1].line === 1 && row.lines[i].over <= row.lines[i - 1].over);
    }
    if (m.kind === "playerLines") assert.equal(poolsFor(m).length, m.rows.reduce((a, r) => a + r.lines.length, 0), "a pool per wheel line");
  }
});

test("upsets (owner 2026-12-03): before the trip nobody is at 0% to have the most or fewest doubles; a finished trip stays certain", () => {
  const markets = priceTrip(teamTrip, 2000, 4);
  const doubles = get<"twoSided">(markets, "doubles");
  for (const o of [...doubles.most, ...doubles.least]) assert.ok(o.chance >= UPSET_SHARE / teamTrip.players.length - 1e-9, JSON.stringify(o));
  const winner = get<"outcomes">(markets, "individualWinner");
  assert.ok(Math.abs(winner.outcomes.reduce((a, o) => a + o.chance, 0) - 1) < 1e-9, "still adds up to 100%");
});

test("fat tail (owner 2026-12-03): even the best player can bet on 2+ doubles in a round, with real odds", () => {
  const doubles = get<"playerLines">(priceTrip(teamTrip, 3000, 8), "roundDoubles");
  for (const row of doubles.rows) {
    assert.ok(row.lines.filter((l) => l.line > row.line).length >= 2, `long shots on the wheel: ${JSON.stringify(row.lines)}`);
    const two = row.lines.find((l) => l.line === 1.5);
    if (two) assert.ok(two.over > 0.03, `2+ doubles is a real chance: ${JSON.stringify(row)}`);
  }
});

test("new bets (owner 2026-12-03): winning margin, top 3, last place, head to head, low round today, front / back 9, 3-putts", async () => {
  const { poolsFor } = await import("./predictPools");
  const markets = priceTrip(teamTrip, 3000, 31);
  const margin = get<"ladder">(markets, "winMargin");
  assert.ok(margin.lines.length >= 2 && margin.lines.every((l) => l.line % 1 === 0.5 && l.line > 0));
  for (let i = 1; i < margin.lines.length; i++) assert.ok(margin.lines[i].chance <= margin.lines[i - 1].chance);
  const top = get<"playerYesNo">(markets, "topThree");
  assert.ok(Math.abs(top.rows.reduce((a, r) => a + r.chance, 0) - 3) < 0.01, "three top-3 spots");
  assert.equal(top.rows[0].id, "a", "the best player is the most likely top 3");
  assert.ok(Math.abs(top.bottom!.reduce((a, r) => a + r.chance, 0) - 3) < 0.01, "three bottom-3 spots");
  assert.equal(top.bottom![3].id, "a", "the best player is the least likely bottom 3");
  const topPools = poolsFor(top), bottomPools = topPools.filter((p) => p.key.startsWith("bottomThree:"));
  assert.equal(new Set(topPools.map((p) => p.key)).size, 8, "a top 3 and a bottom 3 pool per player, no shared keys");
  assert.deepEqual([bottomPools[0].key, bottomPools[0].title.startsWith("Bottom 3 Finish "), bottomPools[0].chances[0]], [`bottomThree:${top.bottom![0].id}`, true, top.bottom![0].chance]);
  assert.equal(poolsFor({ ...top, bottom: undefined }).length, 4, "odds saved before Bottom 3 still work");
  const dayPools = poolsFor({ ...top, span: { kind: "day", n: 2 } });
  assert.ok(dayPools.some((p) => p.key === "bottomThree:d2:d" && p.title.startsWith("Bottom 3 Finish (Day 2) ")));
  const last = get<"outcomes">(markets, "lastPlace");
  assert.equal(best(last.outcomes), "d", "the highest handicap is the most likely last");
  const h2h = get<"headToHead">(markets, "headToHead");
  assert.equal(h2h.pairs.length, 6, "every pair of 4 players");
  const ad = h2h.pairs.find((p) => p.a === "a" && p.b === "d")!;
  const middle = ad.trip.reduce((best, l) => Math.abs(l.chanceA - 0.5) < Math.abs(best.chanceA - 0.5) ? l : best);
  assert.ok(middle.spread < -10, `the 4 gives the 20 lots of strokes over the trip: ${middle.spread}`);
  assert.ok(ad.trip.every((l) => Math.abs(l.spread % 1) === 0.5));
  const low = get<"outcomes">(markets, "lowRoundToday");
  assert.equal(best(low.outcomes), "a");
  const front = get<"playerLines">(markets, "frontNine"), back = get<"playerLines">(markets, "backNine");
  assert.ok(front.rows.every((r) => r.line % 1 === 0.5) && back.rows[0].line < back.rows[3].line);
  const stats = get<"statLines">(markets, "roundStats");
  assert.ok(stats.stats.threePutts.length === 4 && stats.stats.threePutts[0].line <= stats.stats.threePutts[3].line, "3-putts: higher handicap, higher line");
  const keys = markets.flatMap(poolsFor).map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length, "every pool has its own key");
});

test("Player Score (Trip) reads to par (owner 2026-12-03): same strokes lines and pools, shown as +N.5", async () => {
  const { poolsFor } = await import("./predictPools");
  const trip = priceTrip(teamTrip, 2000, 9).find((m) => m.bet === "tripScore") as Extract<Market, { kind: "playerLines" }>;
  assert.equal(trip.par, 144, "two par-72 rounds");
  const pool = poolsFor(trip).find((p) => p.key === `tripScore:null:a:${trip.rows.find((r) => r.id === "a")!.line}`)!;
  assert.match(pool.outcomes[0], /^Ace over [+-]\d+\.5$/);
});

test("Round tab (owner 2026-12-07): every round has its own round bets; today's are marked current; keys never clash", async () => {
  const { poolsFor } = await import("./predictPools");
  const { marketRound, marketKey } = await import("./predictBets");
  const markets = priceTrip({ ...teamTrip, currentRound: 1 }, 1500, 5);
  for (const bet of ["lowRoundToday", "roundScore", "roundBirdies", "frontNine", "roundStats", "todayMatches"]) {
    const rounds = markets.filter((m) => m.bet === bet && !m.variant).map(marketRound).filter((r) => r !== null).sort(); // (birdies also have a whole-trip version)
    assert.deepEqual(rounds, [0, 1], `${bet} for both rounds`);
  }
  // Today's round, or a Session / Day version that covers it (owner 2026-12-08).
  assert.ok(markets.filter((m) => m.current).every((m) => m.span ? m.span.kind === "session" && m.span.n === 1 : marketRound(m) === 1), "current = today's round");
  assert.notEqual(marketKey(markets.find((m) => m.bet === "lowRoundToday" && marketRound(m) === 0)!), marketKey(markets.find((m) => m.bet === "lowRoundToday" && marketRound(m) === 1)!));
  const keys = markets.flatMap(poolsFor).map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length, "every pool has its own key");
});

test("match bets by format (owner 2026-12-07): margin spreads and team scores that follow the round's format", async () => {
  const { poolsFor } = await import("./predictPools");
  const { SCRAMBLE_EDGE, SHAMBLE_EDGE, teamScoring } = await import("./predictBets");
  const pairs = (format: string): TripSetup => ({ ...teamTrip, rounds: teamTrip.rounds.map((r) => ({ ...r, matches: [{ left: ["a", "b"], right: ["c", "d"], points: 1, nassau: false, format }] })) });
  const team = (format: string) => {
    const m = get<"matches">(priceTrip(pairs(format), 2500, 9), "todayMatches").matches[0];
    return { m, left: m.teams![0].line, right: m.teams![1].line };
  };
  const bb = team("Best Ball"), scr = team("Scramble"), sham = team("Shamble"), alt = team("Alternate Shot"), sf = team("Stableford");
  assert.equal(bb.m.format, "bestball"); assert.equal(scr.m.format, "scramble"); assert.equal(alt.m.format, "alternate"); assert.equal(sf.m.format, "stableford");
  assert.ok(bb.left < bb.right, "the better pair has the lower best-ball line");
  assert.ok(Math.abs(bb.left - scr.left - SCRAMBLE_EDGE) <= 1.5, `scramble ≈ best ball − ${SCRAMBLE_EDGE}: ${bb.left} vs ${scr.left}`);
  assert.ok(scr.left < sham.left && sham.left < bb.left, `scramble < shamble < best ball: ${scr.left} ${sham.left} ${bb.left}`);
  assert.ok(Math.abs(bb.left - sham.left - SHAMBLE_EDGE) <= 1.5);
  assert.ok(alt.left > bb.left + 2, `alternate shot plays well above best ball: ${alt.left} vs ${bb.left}`);
  assert.ok(sf.left > sf.right, "Stableford: the better pair scores more points");
  assert.equal(teamScoring("Best Ball", 1), "singles", "one player a side = singles");
  // Margin lines are .5, the left (better) side gives holes, and every pool key is unique.
  assert.ok(bb.m.margins!.every((l) => Math.abs(l.spread % 1) === 0.5));
  assert.ok(bb.m.defaultMargin! < 0, "the better pair is the margin favourite");
  const keys = priceTrip(pairs("Scramble"), 1500, 3).flatMap(poolsFor).map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length);
});

test("a round that can't count for handicap has no individual bets and stays out of the trip's totals (owner 2026-12-07)", async () => {
  const { roundCountsForHandicap } = await import("./predictBets");
  assert.deepEqual(["Singles", "Fourball", "Best Ball", "Stableford", "Stroke Play", undefined].map(roundCountsForHandicap), [true, true, true, true, true, true]);
  assert.deepEqual(["Scramble", "Shamble", "Alternate Shot", "Foursomes", "Chapman", "Greensome"].map(roundCountsForHandicap), [false, false, false, false, false, false]);
  const scramble: TripSetup = { ...teamTrip, currentRound: 1,
    rounds: [teamTrip.rounds[0], { ...teamTrip.rounds[1], matches: [{ left: ["a", "b"], right: ["c", "d"], points: 2, nassau: false, format: "Scramble" }], ownBall: false }] };
  const markets = priceTrip(scramble, 600, 1);
  const individualRound = new Set(["roundScore", "roundBirdies", "roundDoubles", "roundStats", "lowRoundToday", "frontNine", "backNine"]);
  const r2 = markets.filter((m) => "round" in m && m.round === 1 && m.bet !== "headToHead");
  assert.deepEqual(r2.map((m) => m.bet), ["todayMatches"], "round 2 keeps only its match bets");
  assert.ok(markets.some((m) => individualRound.has(m.bet) && "round" in m && m.round === 0), "round 1 still has them");
  // Trip totals are round 1 only: every Player Score (Trip) line sits near one round's score, not two.
  const trip = markets.find((m) => m.bet === "tripScore" && !m.variant) as Extract<Market, { kind: "playerLines" }>;
  assert.equal(trip.par, 72);
  assert.ok(trip.rows.every((r) => r.line < 110), "one round's strokes");
  const h2h = get<"headToHead">(markets, "headToHead");
  assert.equal(h2h.round, 1, "still today's card");
  assert.equal(h2h.scoreRound, 0, "today's lines are the last round that counts");
  // Every round shared-ball: no individual bets at all.
  const allTeam = priceTrip({ ...scramble, rounds: scramble.rounds.map((r) => ({ ...r, ownBall: false })) }, 300, 1);
  for (const bet of ["individualWinner", "lowTotal", "tripScore", "tripStats", "winMargin", "lastPlace", "headToHead", "topThree", "birdies", "doubles", "lowRound"]) assert.ok(!allTeam.some((m) => m.bet === bet), bet);
  assert.ok(allTeam.some((m) => m.bet === "teamWinner"));
});

test("decided bets (owner 2026-12-07, settlement): a finished round's bets are marked done with exact chances", async () => {
  const { roundsDone } = await import("./predictBets");
  const { poolsFor } = await import("./predictPools");
  const card = (over: number) => PAR.map((p) => p + over);
  const live = { holes: { a: [card(0), []], b: [card(1), []], c: [card(2), []], d: [card(3), []] } };
  const trip: TripSetup = { ...teamTrip, live, currentRound: 1 };
  assert.deepEqual(roundsDone(trip), [true, false]);
  const markets = priceTrip(trip, 400, 1);
  const low = markets.find((m) => m.bet === "lowRoundToday" && "round" in m && m.round === 0) as Extract<Market, { kind: "outcomes" }>;
  assert.ok(low.done, "round 1 is decided");
  assert.equal(low.outcomes.find((o) => o.id === "a")!.chance, 1, "no upset slice once it's decided: Ace won it");
  assert.ok(poolsFor(low).every((p) => p.done));
  assert.ok(!markets.find((m) => m.bet === "individualWinner")!.done, "the trip isn't over");
  const r0Matches = markets.find((m) => m.bet === "todayMatches" && "round" in m && m.round === 0) as Extract<Market, { kind: "matches" }>;
  assert.ok(r0Matches.done && r0Matches.matches.every((m) => m.chances.some((c) => c === 1)), "finished matches are 1 / 0");
});

test("one player's new rounds don't move another player's own bets (owner 2026-12-07: own random numbers each)", () => {
  const before = priceTrip(teamTrip, 800, 3);
  const changed: TripSetup = { ...teamTrip, players: teamTrip.players.map((p) => p.id === "a" ? { ...p, rounds: history([3, 4, 2, 5, 3, 4]), handicapIndex: 12 } : p) };
  const after = priceTrip(changed, 800, 3);
  const diRow = (markets: Market[]) => (markets.find((m) => m.bet === "roundScore" && "round" in m && m.round === 0 && !m.variant) as Extract<Market, { kind: "playerLines" }>).rows.find((r) => r.id === "d")!;
  assert.equal(diRow(after).line, diRow(before).line);
  assert.equal(diRow(after).over, diRow(before).over, "Di's own score odds are exactly the same");
  const aceRow = (markets: Market[]) => (markets.find((m) => m.bet === "roundScore" && "round" in m && m.round === 0 && !m.variant) as Extract<Market, { kind: "playerLines" }>).rows.find((r) => r.id === "a")!;
  assert.notEqual(aceRow(after).line, aceRow(before).line, "Ace's own odds did move");
});

test("one player's new rounds don't move another player's stat odds either", async () => {
  const { statLines } = await import("./predictStats");
  const before = statLines(teamTrip, 0, 600, 3);
  // Ace plays 9 holes: his draws change (fewer holes left), which used to shift everyone after him.
  const changed: TripSetup = { ...teamTrip, live: { holes: { a: [PAR.map((p, h) => (h < 9 ? p + 1 : null))] } } };
  const after = statLines(changed, 0, 600, 3);
  const di = (lines: typeof before) => lines.gir.find((r) => r.id === "d")!;
  assert.equal(di(after).over, di(before).over);
  assert.equal(di(after).line, di(before).line);
});

test("stats off for a round (owner 2026-12-09): no Greens, Fairways & Putts bets for it; every round off = none at all", () => {
  const solo = { ...teamTrip, teamEvent: false, rounds: teamTrip.rounds.map((r) => ({ ...r, matches: [] })) };
  const statRounds = (ms: Market[]) => ms.filter((m) => m.bet === "roundStats" && !("span" in m && m.span)).map((m) => "round" in m ? m.round : null);
  const one = priceTrip({ ...solo, rounds: [{ ...solo.rounds[0], stats: false }, solo.rounds[1]] }, 600, 2);
  assert.deepEqual(statRounds(one), [1]);
  assert.ok(one.some((m) => m.bet === "tripStats"));
  assert.ok(one.some((m) => m.bet === "roundScore"), "score bets stay");
  const none = priceTrip({ ...solo, rounds: solo.rounds.map((r) => ({ ...r, stats: false as const })) }, 600, 2);
  assert.ok(!none.some((m) => m.bet === "roundStats" || m.bet === "tripStats"));
});

test("every leader bet has its worst side (owner 2026-12-15)", () => {
  const markets = priceTrip(teamTrip, 3000, 8);
  const high = get<"outcomes">(markets, "highTotalPlayer"), low = get<"outcomes">(markets, "lowTotal");
  assert.equal(best(high.outcomes), "d", "the highest handicap most likely has the highest total");
  assert.equal(best(low.outcomes), "a");
  assert.ok(Math.abs(sum(high.outcomes) - 1) < 1e-9);
  const highRound = markets.filter((m) => m.bet === "highRoundToday");
  assert.equal(highRound.length, 2, "one per round");
  for (const bet of ["greensLeader", "fairwaysLeader", "puttsLeader"]) {
    const m = get<"twoSided">(markets, bet);
    assert.ok(m, bet);
    assert.ok(Math.abs(sum(m.most) - 1) < 1e-9 && Math.abs(sum(m.least) - 1) < 1e-9, bet);
  }
  assert.equal(markets.filter((m) => m.bet === "greensLeader" && m.kind === "twoSided" && m.round !== undefined).length, 2, "each round's stat leaders too");
});

test("Lowest Total Line: under a higher number is more likely (owner 2026-12-15)", () => {
  const low = get<"ladder">(priceTrip(teamTrip, 3000, 9), "lowTotalLine");
  assert.ok(low.lines.length >= 2);
  for (let i = 1; i < low.lines.length; i++) assert.ok(low.lines[i].chance >= low.lines[i - 1].chance);
  assert.ok(low.lines.every((l) => l.label.startsWith("Under ")));
});

test("match margin counts at the close-out: a 4&3 stays 4 even if the other side wins the last 3 holes (owner 2026-12-20)", async () => {
  const { poolsFor } = await import("./predictPools");
  // Ace pars every hole; Cy bogeys 1-4 (Ace 4 up), pars 5-15 (closed out 4&3), then birdies 16-18 (would be 1 up).
  const ace = PAR.slice(), cy = PAR.map((p, h) => h < 4 ? p + 1 : h >= 15 ? p - 1 : p);
  const card = (r0: number[]) => [r0, Array(18).fill(null)];
  const setup: TripSetup = { ...teamTrip, rounds: [{ course, matches: [{ left: ["a"], right: ["c"], points: 1, nassau: false }] }],
    live: { holes: { a: card(ace), c: card(cy), b: card(PAR.slice()), d: card(PAR.slice()) },
      roundTotals: { a: [ace.reduce((x, y) => x + y, 0)], c: [cy.reduce((x, y) => x + y, 0)], b: [72], d: [72] } } };
  const m = get<"matches">(priceTrip(setup, 400, 5), "todayMatches").matches[0];
  assert.deepEqual(m.chances, [1, 0, 0], "Ace won");
  const line = (spread: number) => m.margins!.find((l) => l.spread === spread)?.chanceA;
  assert.equal(line(-3.5), 1, "Ace −3.5 wins: the margin is 4");
  assert.equal(line(-4.5), 0, "Ace −4.5 loses");
  assert.equal(line(-10.5), 0, "every line is still there once it's decided");
  assert.ok(priceTrip(setup, 400, 5).flatMap(poolsFor).some((p) => p.key.endsWith(":m-3.5")));
});

test("Ends By (owner 2026-12-20): the favourite wins and it's over by hole N; decided = every line at 0 / 1", async () => {
  const { poolsFor } = await import("./predictPools");
  const ace = PAR.slice(), cy = PAR.map((p, h) => h < 4 ? p + 1 : h >= 15 ? p - 1 : p); // Ace wins 4&3: over on 15
  const card = (r0: number[]) => [r0, Array(18).fill(null)];
  const setup: TripSetup = { ...teamTrip, rounds: [{ course, matches: [{ left: ["a"], right: ["c"], points: 1, nassau: false }] }],
    live: { holes: { a: card(ace), c: card(cy), b: card(PAR.slice()), d: card(PAR.slice()) } } };
  const m = get<"matches">(priceTrip(setup, 400, 5), "todayMatches").matches[0];
  assert.equal(m.favorite, 0);
  const at = (side: 0 | 1, line: number) => m.endsBy![side].find((l) => l.line === line)?.chance;
  assert.equal(at(0, 15.5), 1, "Ace 15½ wins");
  assert.equal(at(0, 14.5), 0, "Ace 14½ loses: it went to 15");
  assert.equal(at(1, 17.5), 0, "Cy never wins");
  const pool = priceTrip(setup, 400, 5).flatMap(poolsFor).find((p) => p.key.endsWith(":e0:15.5"))!;
  assert.deepEqual(pool.outcomes, ["Maroon 15½", "No"]);
  // Before it starts: the favourite's lines get likelier the later the hole.
  const fresh = get<"matches">(priceTrip({ ...setup, live: undefined }, 1500, 5), "todayMatches").matches[0];
  const lines = fresh.endsBy![fresh.favorite!];
  assert.ok(lines.length > 1 && lines.every((l, k) => k === 0 || l.chance >= lines[k - 1].chance));
  assert.ok(fresh.defaultEnd !== undefined);
});

test("on a real trip a decided match waits for the organizer's Finish Round (owner 2026-12-31): closed for betting, not paid", async () => {
  const { poolsFor } = await import("./predictPools");
  const holes = (over: number, n: number) => PAR.map((p, h) => (h < n ? p + over : null));
  const live = { holes: { a: [[], holes(-1, 10)], b: [[], []], c: [[], holes(1, 10)], d: [[], holes(1, 10)] } };
  const matchesOf = (finished: boolean[]) => priceTrip({ ...teamTrip, live, currentRound: 1, finished } as TripSetup, 400, 1)
    .find((m) => m.bet === "todayMatches" && "round" in m && m.round === 1) as Extract<Market, { kind: "matches" }>;
  // The match is won 10&8 on the course, but the organizer hasn't finished round 2.
  const waiting = matchesOf([false, false]);
  assert.ok(waiting.matches[0].decided && waiting.hold);
  const winner = poolsFor(waiting).find((p) => p.key === "todayMatches:1:0")!;
  assert.ok(!winner.done, "nothing is paid yet");
  assert.ok(winner.locked, "and nobody can buy the sure thing meanwhile");
  // Finish Round: the same match now settles the way it always has.
  const official = matchesOf([false, true]);
  assert.ok(!official.hold);
  assert.ok(poolsFor(official).find((p) => p.key === "todayMatches:1:0")!.done, "paid once the organizer finishes the round");
});

test("a match decided with a partner's card still blank settles (owner 2026-12-21: not left open at even odds)", async () => {
  const { poolsFor } = await import("./predictPools");
  const holes = (over: number, n: number) => PAR.map((p, h) => (h < n ? p + over : null));
  // Round 2's match: A & B vs C & D. A birdies 10 straight, C and D bogey them, B hasn't put a score in: 10&8.
  const live = { holes: { a: [[], holes(-1, 10)], b: [[], []], c: [[], holes(1, 10)], d: [[], holes(1, 10)] } };
  const markets = priceTrip({ ...teamTrip, live, currentRound: 1 } as TripSetup, 400, 1);
  const r1 = markets.find((m) => m.bet === "todayMatches" && "round" in m && m.round === 1) as Extract<Market, { kind: "matches" }>;
  const m = r1.matches[0];
  assert.match(m.status, /won 10&8/);
  assert.ok(m.decided);
  assert.deepEqual(m.chances, [1, 0, 0], "the left side won");
  assert.ok((m.endsBy?.[0] ?? []).filter((l) => l.line > 10).every((l) => l.chance === 1), "over by hole 10: every later Ends By line won");
  assert.ok((m.endsBy?.[1] ?? []).every((l) => l.chance === 0));
  assert.ok(!m.complete, "B's card is blank");
  const pools = poolsFor(r1);
  assert.ok(pools.find((p) => p.key === "todayMatches:1:0")!.done, "who won is settled");
  assert.ok(pools.filter((p) => p.key.startsWith("todayMatches:1:0:e1:")).every((p) => p.done), "the losing side's Ends By lines are settled");
  // A won all 10 holes alone: B's card can't change how much either, so the margin lines are certain and settle too.
  assert.ok(pools.filter((p) => p.key.startsWith("todayMatches:1:0:m")).every((p) => p.done && (p.chances[0] === 0 || p.chances[0] === 1)));
  assert.ok(pools.filter((p) => /:t[01]:/.test(p.key)).every((p) => !p.done), "team score lines wait for every card");
  const other = markets.find((x) => x.bet === "todayMatches" && "round" in x && x.round === 0) as Extract<Market, { kind: "matches" }>;
  assert.ok(other.matches.every((x) => !x.decided), "round 1's matches haven't started");
});

test("a blank card on the LOSING side keeps a match open until it's out of reach (best ball: they could still win holes)", async () => {
  const holes = (over: number, n: number) => PAR.map((p, h) => (h < n ? p + over : null));
  // A & B birdie 10 straight; C bogeys them, D hasn't put a score in. D could have won every one: not over yet.
  const open = { holes: { a: [[], holes(-1, 10)], b: [[], holes(-1, 10)], c: [[], holes(1, 10)], d: [[], []] } };
  const m1 = (priceTrip({ ...teamTrip, live: open, currentRound: 1 } as TripSetup, 400, 1).find((m) => m.bet === "todayMatches" && "round" in m && m.round === 1) as Extract<Market, { kind: "matches" }>).matches[0];
  assert.match(m1.status, /won 10&8/, "the card's status counts the scores in");
  assert.ok(!m1.decided, "but D's blank holes could still turn it");
  // Everyone in: decided and complete.
  const all = { holes: { a: [[], holes(-1, 10)], b: [[], holes(-1, 10)], c: [[], holes(1, 10)], d: [[], holes(1, 10)] } };
  const m2 = (priceTrip({ ...teamTrip, live: all, currentRound: 1 } as TripSetup, 400, 1).find((m) => m.bet === "todayMatches" && "round" in m && m.round === 1) as Extract<Market, { kind: "matches" }>).matches[0];
  assert.ok(m2.decided && m2.complete);
  assert.deepEqual(m2.chances, [1, 0, 0]);
});

test("Team Winner carries each team's average final points (the team box's PROJECTED)", () => {
  const team = priceTrip(teamTrip, 2000, 7).find((m) => m.bet === "teamWinner" && !m.span) as Extract<Market, { kind: "outcomes" }>;
  assert.ok(team.expected, "points trip: expected is there");
  const [a, b] = team.expected!;
  assert.ok(Math.abs(a + b - 4) < 1e-6, `every point is won by someone: ${a} + ${b} = 4`);
  assert.ok(a > b, "the stronger team is projected ahead");
});

test("Team Winner carries the points both teams share, when it never changes (Team Head To Head's Points box)", () => {
  const all = priceTrip(teamTrip, 2000, 7);
  const team = all.find((m) => m.bet === "teamWinner" && !m.span) as Extract<Market, { kind: "outcomes" }>;
  assert.equal(team.pointsTotal, 4, "the whole trip's points");
  const day = all.find((m) => m.bet === "teamWinner" && m.span?.kind === "session") as Extract<Market, { kind: "outcomes" }> | undefined;
  if (day) assert.ok(day.pointsTotal === undefined || day.pointsTotal > 0, "a round's own share of the points");
  assert.equal(fixedPointsTotal([[2.5, 1.5], [4, 0], [0.5, 3.5]]), 4);
  assert.equal(fixedPointsTotal([[2, 1], [4, 0]]), undefined, "a total that changes: no Points box");
  assert.equal(fixedPointsTotal([]), undefined);
});

test("round done comes from the shared round state when the server passes it (owner 2026-12-30, one truth)", async () => {
  const { roundsDone } = await import("./predictBets");
  const card = (over: number) => PAR.map((p) => p + over);
  const lowRound = (trip: TripSetup) => priceTrip(trip, 200, 1).find((m) => m.bet === "lowRoundToday" && "round" in m && m.round === 0) as Extract<Market, { kind: "outcomes" }>;
  // Every hole is in, but the cards aren't submitted: not decided yet.
  const allIn: TripSetup = { ...teamTrip, live: { holes: { a: [card(0), []], b: [card(1), []], c: [card(2), []], d: [card(3), []] } }, currentRound: 0 };
  assert.deepEqual(roundsDone({ ...allIn, finished: [false, false] }), [false, false]);
  assert.ok(!lowRound({ ...allIn, finished: [false, false] }).done, "holes in, cards out: still open");
  assert.ok(lowRound({ ...allIn, finished: [true, false] }).done, "cards in: decided");
  // A list shorter than the rounds: the missing ones are not finished.
  assert.deepEqual(roundsDone({ ...allIn, finished: [true] }), [true, false]);
});

test("a finished round with holes missing (sit-out, withdrawn, ended early) is never paid from made-up golf", async () => {
  const { roundsDone } = await import("./predictBets");
  const card = (over: number) => PAR.map((p) => p + over);
  // Ace, the best player by far, sat the round out; the cards that were played are in and the round is finished.
  const satOut: TripSetup = { ...teamTrip, live: { holes: { b: [card(1), []], c: [card(2), []], d: [card(3), []] } }, currentRound: 1, finished: [true, false] };
  // Until Predict knows who is out of a round, that round stays open (as before): the model would otherwise invent Ace's
  // holes and pay "Ace shot the low round" as a sure thing.
  assert.deepEqual(roundsDone(satOut), [false, false]);
  for (const m of priceTrip(satOut, 300, 1)) {
    const round = "round" in m ? m.round : undefined;
    if (round === 0 || m.span?.n === 0) assert.ok(!m.done, `${m.bet} for the unfinished-by-holes round must stay open`);
  }
  // A player who stopped after nine holes in a round the organizer ended early: the same.
  const half = PAR.map((p, h) => (h < 9 ? p : null));
  const endedEarly: TripSetup = { ...teamTrip, live: { holes: { a: [half, []], b: [card(1), []], c: [card(2), []], d: [card(3), []] } }, currentRound: 1, finished: [true, false] };
  assert.deepEqual(roundsDone(endedEarly), [false, false]);
});

test("a trip with a competition: the trip-long bets pay on End Trip Comp, not when the last round is ended (owner 2026-12-31)", () => {
  const card = (over: number) => PAR.map((p) => p + over);
  const everyCard = { holes: { a: [card(0), card(0)], b: [card(1), card(1)], c: [card(2), card(2)], d: [card(3), card(3)] } };
  const trip: TripSetup = { ...teamTrip, live: everyCard, currentRound: 1, finished: [true, true] };
  const tripBets = (setup: TripSetup) => priceTrip(setup, 200, 1).filter((m) => !m.span && !("round" in m && typeof m.round === "number") && m.kind !== "headToHead" && m.kind !== "holes");
  assert.ok(tripBets(trip).length > 0, "there are trip-long bets to check");
  assert.ok(tripBets({ ...trip, tripFinal: false }).every((m) => !m.done), "every round ended, the comp not ended: nothing trip-long pays");
  assert.ok(tripBets({ ...trip, tripFinal: true }).some((m) => m.done), "End Trip Comp: they pay");
  assert.ok(tripBets(trip).some((m) => m.done), "no competition to end (or an old trip): the trip is over with its rounds, as before");
  // The rounds' own bets don't wait for it.
  const roundBets = priceTrip({ ...trip, tripFinal: false }, 200, 1).filter((m) => "round" in m && m.round === 0 && m.kind === "outcomes");
  assert.ok(roundBets.length > 0 && roundBets.every((m) => m.done));
});

test("on the ladder a Day bet pays on the organizer's End Day, not when the day's last round is ended (owner 2027-01-01)", () => {
  const card = (over: number) => PAR.map((p) => p + over);
  const everyCard = { holes: { a: [card(0), card(0)], b: [card(1), card(1)], c: [card(2), card(2)], d: [card(3), card(3)] } };
  // Both rounds on the same golf day, so the day has its own bets.
  const trip: TripSetup = { ...teamTrip, rounds: teamTrip.rounds.map((round) => ({ ...round, day: 0 })), live: everyCard, currentRound: 1, finished: [true, true] };
  const dayBets = (setup: TripSetup) => priceTrip(setup, 200, 1).filter((m) => m.span?.kind === "day" && m.kind !== "yesNo");
  assert.ok(dayBets(trip).length > 0, "there are Day bets to check");
  assert.ok(dayBets({ ...trip, daysFinal: { 0: false } }).every((m) => !m.done), "both rounds ended, the day not ended: no Day bet pays");
  assert.ok(dayBets({ ...trip, daysFinal: { 0: true } }).some((m) => m.done), "End Day: they pay");
  assert.ok(dayBets(trip).some((m) => m.done), "an older trip (no day flips): the day is over with its rounds, as before");
  // The rounds' own bets don't wait for End Day.
  const roundBets = priceTrip({ ...trip, daysFinal: { 0: false } }, 200, 1).filter((m) => "round" in m && m.round === 0 && m.kind === "outcomes");
  assert.ok(roundBets.length > 0 && roundBets.every((m) => m.done));
});

// Owner 2027-01-02: a withdrawal takes that player out of the math. Di withdraws at the turn of Round 2 and the organizer
// picks Forfeit, so Maroon wins that match. Every card is in (Di's has 9 holes) and the organizer ended both rounds.
test("a withdrawal: Team Winner still pays, picks on the withdrawn player give the coins back, everyone else's pay", async () => {
  const { roundsDone, outOfRounds } = await import("./predictBets");
  const card = (over: number) => PAR.map((p) => p + over);
  const nine = (over: number) => PAR.map((p, h) => (h < 9 ? p + over : null));
  const withdrawal: TripSetup = {
    ...teamTrip,
    rounds: [teamTrip.rounds[0], { ...teamTrip.rounds[1], matches: [{ ...teamTrip.rounds[1].matches[0], fixed: "left" }] }],
    live: { holes: { a: [card(0), card(0)], b: [card(1), card(1)], c: [card(2), card(2)], d: [card(3), nine(3)] } },
    currentRound: 1, finished: [true, true], tripFinal: true, withdrawn: { d: 1 },
  };
  assert.deepEqual(outOfRounds(withdrawal).map((row) => row.join()), ["false,false", "false,false", "false,false", "false,true"]);
  assert.deepEqual(roundsDone(withdrawal), [true, true], "the rounds don't wait for the withdrawn player's holes");
  const markets = priceTrip(withdrawal, 200, 1);
  const team = markets.find((m) => m.bet === "teamWinner" && !m.span)!;
  assert.ok(team.done, "Team Winner is decided");
  assert.equal(team.kind === "outcomes" && team.outcomes.find((o) => o.id === "team0")!.chance, 1, "Maroon won both Round 1 matches and the forfeit");
  const winner = markets.find((m) => m.bet === "individualWinner" && !m.span && !m.variant)!;
  assert.ok(winner.done && winner.kind === "outcomes");
  const chance = (id: string) => (winner.kind === "outcomes" ? winner.outcomes.find((o) => o.id === id)!.chance : -1);
  assert.equal(chance("d"), 0.5, "a pick on the withdrawn player gives the coins back");
  assert.equal(chance("a"), 1, "the real leader wins");
  assert.equal(chance("b"), 0); assert.equal(chance("c"), 0);
  // Round 1's own bets: Di played all of it, so Di is in it like everyone else.
  const low1 = markets.find((m) => m.bet === "lowRoundToday" && m.kind === "outcomes" && m.round === 0)!;
  assert.equal(low1.kind === "outcomes" && low1.outcomes.find((o) => o.id === "d")!.chance, 0);
  // Round 2's: Di is out of it.
  const low2 = markets.find((m) => m.bet === "lowRoundToday" && m.kind === "outcomes" && m.round === 1)!;
  assert.equal(low2.kind === "outcomes" && low2.outcomes.find((o) => o.id === "d")!.chance, 0.5);
  // Di's own Round 2 score line gives the coins back; Ace's stays a real line.
  const score2 = markets.find((m) => m.bet === "roundScore" && m.kind === "playerLines" && m.round === 1 && !m.variant)!;
  assert.ok(score2.kind === "playerLines");
  assert.equal(score2.rows.find((r) => r.id === "d")!.over, 0.5);
  assert.ok(score2.rows.find((r) => r.id === "a")!.over === 0 || score2.rows.find((r) => r.id === "a")!.over === 1);
  // Nothing anywhere is NaN (it would break the odds every phone downloads).
  const bad: string[] = [];
  const walk = (x: unknown, path: string) => { if (typeof x === "number" && !Number.isFinite(x)) bad.push(path); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, `${path}.${k}`); };
  markets.forEach((m, i) => walk(m, `${m.bet}[${i}]`));
  assert.deepEqual(bad, [], "no number is NaN or infinite (it would break the odds every phone downloads)");
});

test("a withdrawal before the organizer ends the round: it stays open for everyone still playing", async () => {
  const { roundsDone } = await import("./predictBets");
  const card = (over: number) => PAR.map((p) => p + over);
  const half = (over: number) => PAR.map((p, h) => (h < 9 ? p + over : null));
  const playing: TripSetup = { ...teamTrip, live: { holes: { a: [card(0), half(0)], b: [card(1), half(1)], c: [card(2), half(2)], d: [card(3), half(3)] } },
    currentRound: 1, finished: [true, false], withdrawn: { d: 1 } };
  assert.deepEqual(roundsDone(playing), [true, false], "Round 2 waits for the players still in it");
  const low2 = priceTrip(playing, 200, 1).find((m) => m.bet === "lowRoundToday" && m.kind === "outcomes" && m.round === 1)!;
  assert.equal(low2.kind === "outcomes" && low2.outcomes.find((o) => o.id === "d")!.chance, 0, "the withdrawn player can't win it (0% while open)");
});
