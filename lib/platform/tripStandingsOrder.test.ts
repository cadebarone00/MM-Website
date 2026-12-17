import test from "node:test";
import assert from "node:assert/strict";
import { standingsOrder } from "./tripStandingsOrder.ts";

const entry = (id: string, hole: number, strokes: number, by = id) => ({ scoredProfileId: id, enteredByProfileId: by, hole, strokes }) as never;

test("lowest to par first; unscored players last; other people's entries ignored", () => {
  const round = { roundId: "r", roundNumber: 1, pars: { pars: [4, 3] }, groups: [], entries: [entry("a", 1, 6), entry("b", 1, 4), entry("b", 2, 3), entry("c", 1, 1, "a")] } as never;
  assert.deepEqual(standingsOrder([round], ["a", "b", "c", "d"]), ["b", "a", "c", "d"]);
});
