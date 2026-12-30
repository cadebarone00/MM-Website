import { test } from "node:test";
import assert from "node:assert/strict";
import type { GolfLeaderboardEntry } from "./golfTripPreviewFixture.ts";
import type { PlayerRoundHole, ShotResult } from "./playerRounds.ts";
import { matchSideStats } from "./matchSideStats.ts";

const hole = (par: number, putts: number | null, fairway: ShotResult | null, green: ShotResult | null): PlayerRoundHole =>
  ({ number: 1, par, strokes: par, putts, fairway, green });
const row = (name: string, holes: PlayerRoundHole[], putts?: (number | null)[]) => ({
  position: "1", golfer: { name, hcp: 0, thru: "", score: "", teeTime: "", course: "" }, total: "", thru: "", today: "", netTotal: "", netToday: "",
  holes: holes.map((h) => h.strokes), holeDetails: holes, ...(putts ? { putts } : {}),
}) as GolfLeaderboardEntry;

test("one player: fairways skip par 3s, GIR counts every green, PPG = putts per hole with putts", () => {
  const board = [row("Cade", [hole(4, 2, "center", "center"), hole(3, 1, "center", "left"), hole(5, 3, "left", "center"), hole(4, null, null, null)])];
  // Fairways: par 4 center + par 5 left = 1 of 2. Greens: 2 of 3. Putts: 2+1+3 over 3 holes.
  assert.deepEqual(matchSideStats(["Cade"], board), { fwy: "50%", gir: "67%", ppg: "2.00" });
});

test("a team side averages each player's own numbers", () => {
  const board = [
    row("A", [hole(4, 2, "center", "center"), hole(4, 2, "center", "center")]), // 100%, 100%, 2.00
    row("B", [hole(4, 1, "left", "left"), hole(4, 2, "left", "left")]), // 0%, 0%, 1.50
  ];
  assert.deepEqual(matchSideStats(["A", "B"], board), { fwy: "50%", gir: "50%", ppg: "1.75" });
});

test("players with nothing recorded are left out of the average; nothing at all = blank", () => {
  const board = [row("A", [hole(4, 2, "center", "center")]), row("B", [])];
  assert.deepEqual(matchSideStats(["A", "B"], board), { fwy: "100%", gir: "100%", ppg: "2.00" });
  assert.deepEqual(matchSideStats(["B", "Nobody"], board), { fwy: "", gir: "", ppg: "" });
  assert.deepEqual(matchSideStats([], board), { fwy: "", gir: "", ppg: "" });
});

test("the row's putts column wins over the hole details (saved trips carry both)", () => {
  const board = [row("A", [hole(4, null, "center", "center"), { ...hole(4, null, "center", "center"), number: 2 }], [1, 2, null])];
  assert.equal(matchSideStats(["A"], board).ppg, "1.50");
});
