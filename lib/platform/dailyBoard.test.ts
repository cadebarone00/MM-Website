import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDailyBoard, comingUp, dailyRows, dailyScroll, DAILY_HOLD_MS, DAILY_ROW_H, DAILY_VISIBLE_ROWS, type DailyLoaders } from "./dailyBoard.ts";
import type { BoardEventChoice } from "./boardEvent.ts";

const r = (name: string, total: number, par: number | null, me = false) => ({ key: name, name, me, total, par });

test("dailyRows: lowest +/- on top, 9-hole rounds ranked with the rest, ties share a place", () => {
  const rows = dailyRows([r("Collin Ross", 76, 72), r("Ty Fox", 40, 36), r("Cade", 79, 72, true), r("Sam Lee", 80, 76)]);
  assert.deepEqual(rows.map((x) => [x.place, x.name, x.total, x.toPar]), [
    ["T1", "Collin Ross", 76, "+4"], ["T1", "Sam Lee", 80, "+4"], ["T1", "Ty Fox", 40, "+4"], ["4", "Cade", 79, "+7"],
  ]);
  assert.equal(rows[3].me, true);
  assert.deepEqual(dailyRows([r("A", 70, 72), r("B", 72, 72)]).map((x) => [x.place, x.toPar]), [["1", "−2"], ["2", "E"]]);
});

test("dailyRows: total-only rounds go at the bottom with —", () => {
  const rows = dailyRows([r("No card", 70, null), r("Card", 90, 72)]);
  assert.deepEqual(rows.map((x) => [x.place, x.name, x.toPar]), [["1", "Card", "+18"], ["2", "No card", "—"]]);
});

const hole = (par: number) => ({ hole: 1, par, strokes: par, putts: null, fairway: null, green: null } as never);
const round = (datePlayed: string, total: number) => ({ datePlayed, course: { name: "Balata GC" }, holesPlayed: 9 as const, holes: Array.from({ length: 9 }, () => hole(4)), total });

test("buildDailyBoard: my rounds + friends I may see, today only", async () => {
  const loaders: DailyLoaders = {
    myRounds: async () => [round("2026-12-13", 40), round("2026-12-12", 30)],
    myName: async () => "Cade",
    friends: async () => ["f1", "f2", "f3"],
    playedOn: async () => ["f1", "f2", "stranger"],
    names: async (ids) => new Map(ids.map((id) => [id, id.toUpperCase()])),
    roundsISee: async (id) => (id === "f1" ? [round("2026-12-13", 38)] : []), // f2 is private
  };
  const rows = await buildDailyBoard(loaders, "2026-12-13");
  assert.deepEqual(rows.map((x) => [x.name, x.total, x.me]), [["F1", 38, false], ["Cade", 40, true]]);
  assert.deepEqual(await buildDailyBoard(loaders, "bad"), []);
});

test("buildDailyBoard: a failing read leaves those rounds out", async () => {
  const rows = await buildDailyBoard({ myRounds: async () => { throw new Error("x"); }, myName: async () => "Me", friends: async () => ["f1"],
    playedOn: async () => ["f1"], names: async () => { throw new Error("x"); }, roundsISee: async () => [round("2026-12-13", 36)] }, "2026-12-13");
  assert.deepEqual(rows.map((x) => [x.name, x.toPar]), [["Golfer", "E"]]);
});

const event = (kind: BoardEventChoice["kind"], start: string, phase: BoardEventChoice["phase"] = "upcoming"): BoardEventChoice =>
  ({ kind, id: "e", name: "The Event", start, end: start, ended: false, phase });

test("comingUp: League 2 days, Tourney 4, Trip 7 before it starts", () => {
  const today = "2026-12-13";
  assert.deepEqual(comingUp(event("league", "2026-12-15"), today), { name: "The Event", when: "Starts in 2 days" });
  assert.equal(comingUp(event("league", "2026-12-16"), today), null);
  assert.deepEqual(comingUp(event("tourney", "2026-12-17"), today)?.when, "Starts in 4 days");
  assert.equal(comingUp(event("tourney", "2026-12-18"), today), null);
  assert.deepEqual(comingUp(event("trip", "2026-12-20"), today)?.when, "Starts in 7 days");
  assert.equal(comingUp(event("trip", "2026-12-21"), today), null);
  assert.equal(comingUp(event("trip", "2026-12-14"), today)?.when, "Starts tomorrow");
  assert.equal(comingUp(event("trip", "2026-12-13", "live"), today), null);
  assert.equal(comingUp(null, today), null);
});

test("dailyScroll: fits → normal time; more rows → hold 5 s, scroll, hold 5 s", () => {
  assert.deepEqual(dailyScroll(DAILY_VISIBLE_ROWS, 6000), { distance: 0, scrollMs: 0, totalMs: 6000 });
  const eight = dailyScroll(8, 6000);
  assert.equal(eight.distance, (8 - DAILY_VISIBLE_ROWS) * DAILY_ROW_H);
  assert.ok(eight.scrollMs > 4000, "slow");
  assert.equal(eight.totalMs, DAILY_HOLD_MS * 2 + eight.scrollMs);
});
