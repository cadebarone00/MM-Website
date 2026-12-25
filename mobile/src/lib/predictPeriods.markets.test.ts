import { test } from "node:test";
import assert from "node:assert/strict";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { marketRound, priceTrip, type Market, type TripSetup } from "@/lib/platform/predictBets";
import { groupBets, tabsOf, type PeriodMarket } from "./predictPeriods.ts";

// A real priced trip (the same odds code the app uses): every day / round bet must still be reachable from its group.
const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const course = { par: PAR, rating: 72, slope: 113 };
const history = (over: number[]): ProfileHistoryRound[] => Array.from({ length: 12 }, (_, n) => {
  const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + over[(i + n) % over.length], putts: null, fairway: null, green: null }));
  return { id: `r${n}`, holesPlayed: 18, holes, total: holes.reduce((a, h) => a + h.strokes, 0) } as unknown as ProfileHistoryRound;
});
const players = [
  { id: "a", name: "Ace", team: 0 as const, rounds: history([0, 0, -1, 0, 1, 0]), handicapIndex: 3 },
  { id: "b", name: "Bo", team: 0 as const, rounds: history([1, 0, 1, 2, 0, 1]), handicapIndex: 14 },
  { id: "c", name: "Cy", team: 1 as const, rounds: history([1, 1, 2, 1, 0, 2]), handicapIndex: 20 },
  { id: "d", name: "Di", team: 1 as const, rounds: history([2, 1, 2, 3, 1, 2]), handicapIndex: 28 },
];
const singles = [{ left: ["a"], right: ["c"], points: 1, nassau: false }, { left: ["b"], right: ["d"], points: 1, nassau: false }];
const tripOf = (days: number[]): TripSetup => ({ players, teamNames: ["Maroon", "Gold"], teamEvent: true, rounds: days.map((day) => ({ course, matches: singles, day })) });

// Low Round is a round's Individual Finish, and Player Score a round's Total Scores (owner 2026-12-24): one box each with the trip's.
const as: Record<string, string> = { lowRoundToday: "individualWinner", roundScore: "tripScore" };
type Grouped = PeriodMarket & { m: Market };
/** Grouped the way the Predict screen does it (TripPredict.tsx). */
function grouped(days: number[]) {
  const markets = priceTrip(tripOf(days), 200, 1).filter((m) => !m.variant && m.kind !== "matches");
  const rank = [...new Set(days)].sort((a, b) => a - b), dayOf = (r: number) => rank.indexOf(days[r]) + 1;
  const groups = groupBets(markets.map((m): Grouped => m.kind === "headToHead" ? { bet: m.bet, round: null, m } : { bet: as[m.bet] ?? m.bet, span: m.span, round: marketRound(m), m }),
    { dayOf, twoPerDay: new Set(days).size < days.length, roundState: () => "upcoming", rounds: days.map((_, i) => i) });
  return { markets, groups };
}

for (const days of [[1, 2, 3], [1, 1, 2]]) {
  test(`days ${days.join(",")}: every bet is in exactly one group and every one of its periods is reachable`, () => {
    const { markets, groups } = grouped(days);
    assert.ok(markets.length > 10, "the trip priced");
    assert.equal(new Set(groups.map((g) => g.bet)).size, groups.length, "one box per bet");
    for (const m of markets) {
      const g = groups.find((x) => x.bet === (m.kind === "headToHead" ? m.bet : as[m.bet] ?? m.bet));
      assert.ok(g?.periods.some((p) => p.market.m === m), `${m.bet} ${JSON.stringify(m.span ?? marketRound(m))} has a way in`);
    }
    for (const g of groups) {
      const spots = g.periods.map((p) => `${p.scope}:${p.n}`);
      assert.equal(new Set(spots).size, spots.length, `${g.bet}: no two bets on the same tab row (${spots.join(" ")})`);
      assert.ok(g.periods.includes(g.main), `${g.bet}: the main box is one of its periods`);
    }
  });
}

test("one round a day has no Round tab; two rounds on a day has one", () => {
  const tabs = (days: number[]) => new Set(grouped(days).groups.flatMap((g) => tabsOf(g.periods)));
  assert.ok(!tabs([1, 2, 3]).has("round"));
  assert.ok(tabs([1, 1, 2]).has("round") && tabs([1, 1, 2]).has("day"));
});
