import { test } from "node:test";
import assert from "node:assert/strict";
import { tvFromWatch } from "../platform/liveTvFromWatch.ts";
import { FIRST_MINUTE, LAST_MINUTE, pastDayCount, pastLiveTrip, pastYears } from "./pastLiveTrip.ts";
import { PAST_LIVE_TRIPS } from "./pastLiveTrips.generated.ts";

const TODAY = "2026-12-30";
const at = (year: number, day: number, minute: number) => { const { view } = pastLiveTrip({ year, day, minute }, TODAY); if (view.kind !== "trip") throw new Error("not a trip"); return { trip: view.trip, match: view.trip.match!, tv: tvFromWatch(view, TODAY) }; };

for (const record of PAST_LIVE_TRIPS) test(`${record.year}: the end of the trip equals the results on record`, () => {
  const { match, tv } = at(record.year, pastDayCount(record.year), LAST_MINUTE);
  for (const [i, round] of record.rounds.entries()) for (const m of round.matches) {
    const names = m.a.map((p) => record.players[p]).join(" / ");
    const shown = match.matches.find((x) => x.round === i + 1 && (("golfers" in x.left ? x.left.golfers : [x.left]).map((g) => g.name).join(" / ")) === names);
    const side = m.points[0] === m.points[1] ? null : m.points[0] > m.points[1] ? "left" : "right";
    assert.ok(shown?.result, `round ${i + 1} ${names}: has a result`);
    if (round.par && m.margin) assert.equal(shown.gross?.leader ?? null, side, `round ${i + 1} ${names}: winner`);
  }
  // 2024: two fourballs' saved scorecards don't add up to the points on record (Cam / Drew v Cade / Peyton in round 1: 0-2
  // from the cards, 0.25-1.75 on record; Luke / Cam v Cade / Dalton in round 4: 0.5-1.5, 1-1 on record). The board goes by the cards.
  const points = record.year === 2024 ? [12.75, 20.25] : record.points;
  assert.deepEqual(match.teamResult?.won, points, "team points");
  assert.equal(tv.phase, "final");
  assert.deepEqual(tv.match?.teams.map((t) => t.points), points, "the TV board's team points");
});

test("every half hour of every day: never a hole from the future, never an account id, totals only go with scores", () => {
  for (const year of pastYears) for (let day = 0; day <= pastDayCount(year); day++) for (let minute = FIRST_MINUTE; minute <= LAST_MINUTE; minute += 30) {
    const { trip, match, tv } = at(year, day, minute), where = `${year} day ${day} ${minute}`;
    assert.ok(!/aaaaaaaa-|bbbbbbbb-/.test(JSON.stringify(trip)), `${where}: leaked an id`);
    const entries = trip.scoring?.entries.length ?? 0, started = match.leaderboard.some((e) => /\d|E/.test(e.total));
    if (day === 0) assert.ok(!entries && !started && tv.phase === "before", `${where}: nothing before the trip`);
    if (entries) assert.ok(tv.individual?.some((r) => r.total !== null), `${where}: scores but no totals`);
    if (tv.phase === "live" && entries) assert.ok(tv.match?.matches.length, `${where}: live with no matches`);
  }
});

test("two rounds in a day: morning, between rounds, then the afternoon round takes over", () => {
  assert.equal(at(2026, 2, 610).trip.scoring?.roundNumber, 3);
  assert.equal(at(2026, 2, 610).tv.phase, "live");
  assert.equal(at(2026, 2, 775).tv.phase, "between");
  assert.equal(at(2026, 2, 840).trip.scoring?.roundNumber, 4);
  assert.equal(at(2026, 2, 840).tv.phase, "live");
});

test("the TV board: an under-par leader is on top with a score, and a player sitting out doesn't keep a round live", () => {
  const { tv, match } = at(2026, 2, 775);
  assert.deepEqual([tv.individual![0].name, tv.individual![0].total, tv.individual![0].today], ["Cade Barone", -1, -6]);
  assert.deepEqual(tv.individual!.map((r) => r.name), match.leaderboard.map((e) => e.golfer.name), "same order as the trip's own board");
  assert.equal(at(2024, 4, LAST_MINUTE).tv.phase, "final", "Luke didn't play the last round");
});

test("every round shows on its day, alternate shot afternoons included", () => {
  for (const { year, rounds } of PAST_LIVE_TRIPS) {
    const days = [...new Set(rounds.map((r) => r.day))];
    for (const [i, round] of rounds.entries()) {
      const { trip, tv } = at(year, days.indexOf(round.day) + 1, round.afternoon ? 840 : 610), where = `${year} round ${i + 1}`;
      assert.equal(trip.scoring?.roundNumber, i + 1, where);
      assert.deepEqual([tv.phase, tv.statusItems!.map((x) => [x.word, x.round])], ["live", [["Live", i + 1]]], where);
    }
  }
  const evening = at(2026, 1, LAST_MINUTE).tv; // round 2 was alternate shot
  assert.deepEqual([evening.phase, evening.statusItems!.map((x) => [x.word, x.round])], ["between", [["Final", 2], ["Upcoming", 3]]]);
});
