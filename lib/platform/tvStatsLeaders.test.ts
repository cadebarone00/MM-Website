import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTvStat, shortPlayerName, tvStatPairs } from "./tvStatsLeaders.ts";
import type { TripRound } from "./tripInsights.ts";

/** A made-up 18-hole round: pars 4 4 3 5 repeating; `strokes` per hole, putts 2 unless given. */
const PARS = [4, 5, 3, 4, 4, 3, 5, 4, 4, 4, 5, 3, 4, 4, 3, 5, 4, 4];
const round = (profileId: string, over: number[], putts?: number[]): TripRound => ({
  profileId, total: 0, holesPlayed: 18, course: { ref: null, name: "Test Course", place: "" },
  holes: PARS.map((par, i) => ({ number: i + 1, par, strokes: par + over[i], putts: putts ? putts[i] : 2, fairway: par === 3 ? null : "center", green: "center" })),
} as unknown as TripRound);
const even = Array(18).fill(0);

test("shortPlayerName: first name and last initial", () => {
  assert.equal(shortPlayerName("Cade Barone"), "Cade B.");
  assert.equal(shortPlayerName("Cam"), "Cam");
});

test("pairs come in the agreed order and each board is capped at the top 12", () => {
  const rounds = Array.from({ length: 14 }, (_, i) => round(`p${i}`, even.map((_, h) => (h < i ? 1 : 0))));
  const pairs = tvStatPairs(rounds, (id) => id);
  // Boards with nobody in them (here: nobody missed a green, nobody made a birdie) are left out, the rest keep the agreed order.
  const agreed = ["par3", "par4", "par5", "birdies", "birdieTotal", "parTotal", "scrambling", "doubleTotal", "puttsPerGreen", "threePuttTotal", "fairways", "gir", "bounceBack", "fallOff"];
  const ids = pairs.flat().map((board) => board.id);
  assert.deepEqual(ids, agreed.filter((id) => ids.includes(id)));
  assert.ok(pairs.every((pair) => pair.length >= 1 && pair.length <= 2));
  for (const pair of pairs) for (const board of pair) assert.ok(board.rows.length <= 12, `${board.id} has ${board.rows.length}`);
});

test("count boards rank the most first; putts per green ranks the fewest first", () => {
  const threePutty = round("a", even, [3, 3, 2, 3, ...Array(14).fill(2)]); // three 3-putts, none on the par 3 (3 putts on a 3 is not possible)
  const clean = round("b", even);
  const doubles = round("c", [2, 2, ...Array(16).fill(0)]);
  const pairs = tvStatPairs([threePutty, clean, doubles], (id) => id);
  const board = (id: string) => pairs.flat().find((b) => b.id === id)!;
  assert.deepEqual(board("threePuttTotal").rows[0], { name: "a", value: 3 });
  assert.deepEqual(board("doubleTotal").rows[0], { name: "c", value: 2 });
  assert.equal(board("puttsPerGreen").rows[0].name, "b");
  assert.equal(board("parTotal").rows.find((r) => r.name === "b")!.value, 18);
});

test("no rounds: every pair still runs, listing the roster's top 12 with a dash for each stat", () => {
  const roster = Array.from({ length: 14 }, (_, i) => `Player${i + 1} Smith`);
  const pairs = tvStatPairs([], (id) => id, roster);
  assert.equal(pairs.length, 7);
  for (const board of pairs.flat()) {
    assert.equal(board.rows.length, 12);
    assert.ok(board.rows.every((row) => row.value === null));
    assert.equal(board.rows[0].name, "Player1 S.");
  }
  assert.equal(formatTvStat("count", null), "–");
});

test("ranked players come first and the roster fills the rest of the 12 spots", () => {
  const pairs = tvStatPairs([round("Ann Lee", even)], (id) => shortPlayerName(id), ["Ann Lee", "Bo Ray", "Cy Fox"]);
  const parTotal = pairs.flat().find((b) => b.id === "parTotal")!;
  assert.deepEqual(parTotal.rows, [{ name: "Ann L.", value: 18 }, { name: "Bo R.", value: null }, { name: "Cy F.", value: null }]);
});

test("formatTvStat", () => {
  assert.equal(formatTvStat("toPar", 0.4), "+0.40");
  assert.equal(formatTvStat("toPar", -0.25), "-0.25");
  assert.equal(formatTvStat("toPar", 0), "E");
  assert.equal(formatTvStat("pct", 42), "42%");
  assert.equal(formatTvStat("dec", 1.789), "1.79");
  assert.equal(formatTvStat("count", 5), "5");
});
