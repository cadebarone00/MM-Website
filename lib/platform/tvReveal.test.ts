import assert from "node:assert/strict";
import { test } from "node:test";
import type { TvBoardData } from "./liveTv.ts";
import type { LiveShots } from "./liveShots.ts";
import { revealed, stillHidden } from "./tvReveal.ts";

const row = (name: string, total: number, position = "") => ({ position, name, total, today: total, thru: "5" });
const board = (rows: ReturnType<typeof row>[], score = "AS", more = {}) => ({ phase: "live", roundLabel: "Round 1", individual: rows, match: { matches: [{ number: 1, left: "Ann / Bo", right: "Cy / Di", middle: "Thru 5", score, leader: null }] }, ...more }) as unknown as TvBoardData;
const old = board([row("Ann", 0, "1"), row("Bo", 1, "2"), row("Cy", 2, "3")]), newest = board([row("Cy", -1, "1"), row("Bo", 0, "T2"), row("Ann", 0, "T2")], "1 UP");
const places = (b: TvBoardData) => b.individual!.map((r) => `${r.position} ${r.name} ${r.total}`);

test("only the player whose putt was seen moves, and places are worked out again", () => {
  assert.deepEqual(places(revealed(old, newest, new Set(["Bo"]), new Set(["Cy"]))), ["T1 Ann 0", "T1 Bo 0", "3 Cy 2"]);
  assert.deepEqual(places(revealed(old, newest, new Set(["Bo", "Cy"]), new Set())), ["1 Cy -1", "T2 Ann 0", "T2 Bo 0"]);
});
test("a match changes only once nobody in it has a hole still to show", () => {
  assert.equal(revealed(old, newest, new Set(["Bo"]), new Set(["Cy"])).match!.matches[0].score, "AS");
  assert.equal(revealed(old, newest, new Set(["Bo"]), new Set()).match!.matches[0].score, "1 UP");
});
test("nothing seen, another hole of theirs waiting, or a new round: the board stays as it was", () => {
  assert.equal(revealed(old, newest, new Set(), new Set()), old);
  assert.equal(revealed(old, newest, new Set(["Bo"]), new Set(["Bo"])), old);
  assert.equal(revealed(old, board([], "AS", { roundLabel: "Round 2" }), new Set(["Bo"]), new Set()), old);
});
test("Stableford: most points first", () => {
  assert.deepEqual(places(revealed({ ...old, stableford: true }, newest, new Set(["Cy"]), new Set())), ["1 Bo 1", "2 Ann 0", "3 Cy -1"]);
});
test("who still has a finished hole to show", () => {
  const hole = (player: string, name: string, holed: boolean) => ({ player, name, hole: 4, par: 4, shots: [{}, { holed }], fresh: [0, 1], order: 0 });
  const live = { course: "x", holding: false, holes: [hole("p1", "Ann", true), hole("p2", "Bo", true), hole("p3", "Cy", false)] } as unknown as LiveShots;
  assert.deepEqual([...stillHidden(live, new Set(), new Set())], ["Ann", "Bo"]);
  assert.deepEqual([...stillHidden(live, new Set(["p1:4:1"]), new Set(["p2:4:1"]))], []);
});
