import assert from "node:assert/strict";
import test from "node:test";
import type { HoleBet } from "@/lib/platform/predictBets";
import { holesByPlayer, holesFor, nextByHole, nextHoles } from "./predictNextHole.ts";

const HOLES = [2, 3, 7, 9, 12, 13, 16];
/** The round's holes, with the ones closed for each player. */
const card = (closed: Record<string, number[]>): HoleBet[] => HOLES.map((hole) => ({ hole, par: 4, rows: Object.entries(closed).map(([id, list]) => ({
  id, name: id, line: 4.5, lines: [{ line: 4.5, over: 0.5 }], ...(list.includes(hole) ? { locked: true as const } : {}) })) }));
const shown = (holes: HoleBet[]) => nextHoles(holes).map((x) => [x.row.id, x.hole.hole]);

test("each player has one row: their own next open hole", () => {
  assert.deepEqual(shown(card({ Ace: [], Bo: [2, 3], Cy: [2, 3, 7, 9] })), [["Ace", 2], ["Bo", 7], ["Cy", 12]]);
});
test("a back nine start goes on from 18 to 1", () => {
  assert.deepEqual(shown(card({ Ace: [12, 13], Bo: [12, 13, 16], Cy: [12, 13, 16, 2] })), [["Ace", 16], ["Bo", 2], ["Cy", 3]]);
});
test("no open hole left: not listed; holes only shown for an old bet are skipped", () => {
  assert.deepEqual(shown(card({ Ace: HOLES, Bo: [] })), [["Bo", 2]]);
  assert.deepEqual(shown(card({ Ace: [] }).map((h) => (h.hole === 2 ? { ...h, held: true as const } : h))), [["Ace", 3]]);
  assert.deepEqual(shown([]), []);
});
test("the chart page: every hole for every player", () => {
  const all = holesByPlayer(card({ Ace: [], Bo: [2, 3], Cy: HOLES }));
  assert.deepEqual(all.map((p) => p.id), ["Ace", "Bo", "Cy"]);
  assert.ok(all.every((p) => p.holes.map((x) => x.hole.hole).join() === HOLES.join()), "closed holes too");
});
test("Fairway, Green and Score are separate bets, each with its own next hole", () => {
  const holes = card({ Ace: [], Bo: [2, 3] }).map((h) => ({ ...h, par: [3, 7, 12, 16].includes(h.hole) ? 3 : 4 }));
  assert.deepEqual(shown(holesFor(holes, "Fairway")), [["Ace", 2], ["Bo", 9]]);
  assert.deepEqual(shown(holesFor(holes, "Green")), [["Ace", 3], ["Bo", 7]]);
  assert.deepEqual(shown(holesFor(holes, "Score")), [["Ace", 2], ["Bo", 7]]);
});
test("the card: the hole most players are on first, best chance first", () => {
  const chance: Record<string, number> = { Ace: 0.4, Bo: 0.7, Cy: 0.6, Di: 0.9 };
  const groups = nextByHole(nextHoles(card({ Ace: [2, 3], Bo: [2, 3], Cy: [2, 3], Di: [] })), (x) => chance[x.row.id]);
  assert.deepEqual(groups.map((g) => [g.hole.hole, g.players.map((x) => x.row.id)]), [[7, ["Bo", "Cy", "Ace"]], [2, ["Di"]]]);
  assert.deepEqual(nextByHole([], () => 0), []);
});
