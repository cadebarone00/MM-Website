import { test } from "node:test";
import assert from "node:assert/strict";
import { canEditStats, withEditedStats } from "./playerRoundStatEdits.ts";
import type { PlayerRoundHole } from "./playerRounds.ts";

const holes: PlayerRoundHole[] = [
  { number: 1, par: 4, strokes: 5, putts: null, fairway: null, green: null },
  { number: 2, par: 3, strokes: 3, putts: 2, fairway: null, green: "center", penalties: { fairway: false, green: true } },
];
const none = { putts: null, fairway: null, green: null, penalties: null };

test("only rounds with a hole-by-hole card can have stats edited", () => {
  assert.equal(canEditStats({ holes }), true);
  assert.equal(canEditStats({ holes: [] }), false);
  assert.throws(() => withEditedStats({ holes: [] }, []), /total only/);
});

test("adds stats and keeps every score, par and hole number exactly", () => {
  const out = withEditedStats({ holes }, [{ putts: 3, fairway: "left", green: "center", penalties: { fairway: true, green: false } }, none]);
  assert.deepEqual(out[0], { number: 1, par: 4, strokes: 5, putts: 3, fairway: "left", green: "center", penalties: { fairway: true, green: false } });
  // Clearing stats removes them (and the old penalty).
  assert.deepEqual(out[1], { number: 2, par: 3, strokes: 3, putts: null, fairway: null, green: null });
});

test("no fairway on a par 3", () => {
  const out = withEditedStats({ holes }, [none, { putts: 2, fairway: "center", green: "center", penalties: { fairway: true, green: false } }]);
  assert.equal(out[1].fairway, null);
  assert.equal(out[1].penalties, undefined);
});

test("bad stats are refused", () => {
  assert.throws(() => withEditedStats({ holes }, [none]), /every hole/);
  assert.throws(() => withEditedStats({ holes }, "x"), /every hole/);
  assert.throws(() => withEditedStats({ holes }, [{ ...none, putts: 6 }, none]), /Score & Putts are not possible/);
  assert.throws(() => withEditedStats({ holes }, [{ ...none, putts: holes[0].strokes }, none]), /Score & Putts are not possible/); // equal to the score: not possible either
  // A green ticked hit on a bogey 5 with two putts is not possible; ticked as missed it is fine (owner 2026-12-30).
  assert.throws(() => withEditedStats({ holes }, [{ ...none, putts: 2, green: "center" }, none]), /Hole 1: Green & Putts are not possible/);
  assert.equal(withEditedStats({ holes }, [{ ...none, putts: 2, green: "left" }, none])[0].green, "left");
  assert.throws(() => withEditedStats({ holes }, [{ ...none, putts: 1.5 }, none]), /0–10/);
  assert.throws(() => withEditedStats({ holes }, [{ ...none, putts: -1 }, none]), /0–10/);
  assert.throws(() => withEditedStats({ holes }, [{ ...none, green: "hit" }, none]), /fairway or green/);
  assert.throws(() => withEditedStats({ holes }, [{ ...none, penalties: { fairway: "yes", green: false } }, none]), /penalties/);
  assert.throws(() => withEditedStats({ holes }, [null, none]), /bad stats/);
});

test("strokes sent along are ignored: the saved score always wins", () => {
  const out = withEditedStats({ holes }, [{ ...none, strokes: 2 }, none]);
  assert.equal(out[0].strokes, 5);
});

test("a back-nine round lands on holes 10–18 of the scorecard and comes back in the same order", async () => {
  const { statsEditStart, statsEditBody } = await import("./playerRoundStatEdits.ts");
  const back: PlayerRoundHole[] = [{ number: 10, par: 5, strokes: 6, putts: 2, fairway: "right", green: null }, { number: 11, par: 3, strokes: 2, putts: 1, fairway: null, green: "center" }];
  const start = statsEditStart({ holes: back });
  assert.deepEqual(start.range, [9, 11]);
  assert.equal(start.par[9], 5);
  assert.equal(start.strokes[10], 2);
  assert.equal(start.stats.fairways[9], "right");
  start.stats.putts[9] = 3;
  assert.deepEqual(statsEditBody({ holes: back }, start.stats), [
    { putts: 3, fairway: "right", green: null, penalties: null },
    { putts: 1, fairway: null, green: "center", penalties: null },
  ]);
});
