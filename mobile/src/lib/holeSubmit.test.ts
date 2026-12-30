import { test } from "node:test";
import assert from "node:assert/strict";
import { puttsStop, holeButton, holeStatsOf, holeToSubmit, holesToFinish, skippedHoles, withHoleStats } from "./holeSubmit.ts";

const blank = <T,>() => Array.from({ length: 18 }, () => null as T | null);
const noStats = () => ({ putts: blank<number>(), fairways: blank<"center">(), greens: blank<"center">(), penalties: blank<{ fairway: boolean; green: boolean }>() });

test("an untouched hole submits par for me and the player I mark", () => {
  const people = [{ key: "me", strokes: blank<number>() }, { key: "them", strokes: blank<number>() }];
  const out = holeToSubmit(people, 2, 4, undefined, noStats());
  assert.deepEqual(out.strokes, { me: 4, them: 4 });
  assert.deepEqual(out.changed, ["me", "them"]);
  assert.equal(out.statsChanged, false);
});

test("my change wins over the saved score, and an unchanged saved score is not sent again", () => {
  const mine = blank<number>(); mine[2] = 5;
  const theirs = blank<number>(); theirs[2] = 3;
  const out = holeToSubmit([{ key: "me", strokes: mine }, { key: "them", strokes: theirs }], 2, 4, { strokes: { me: 6 } }, noStats());
  assert.deepEqual(out.strokes, { me: 6, them: 3 });
  assert.deepEqual(out.changed, ["me"]);
});

test("a saved score that is put back to itself changes nothing", () => {
  const mine = blank<number>(); mine[0] = 4;
  assert.deepEqual(holeToSubmit([{ key: "me", strokes: mine }], 0, 4, { strokes: { me: 4 } }, noStats()).changed, []);
});

test("drafted stats land on that hole only", () => {
  const stats = noStats(); stats.putts[1] = 2;
  const out = holeToSubmit([{ key: "me", strokes: blank<number>() }], 4, 3, { stats: { putts: 1, fairway: null, green: "center", penalties: { fairway: false, green: true } } }, stats);
  assert.equal(out.statsChanged, true);
  assert.equal(out.stats.putts[4], 1);
  assert.equal(out.stats.putts[1], 2);
  assert.equal(out.stats.greens[4], "center");
  assert.deepEqual(out.stats.penalties[4], { fairway: false, green: true });
  assert.equal(stats.putts[4], null, "the saved stats are not changed in place");
  assert.deepEqual(holeStatsOf(out.stats, 4), { putts: 1, fairway: null, green: "center", penalties: { fairway: false, green: true } });
  assert.equal(withHoleStats(out.stats, 4, { putts: null, fairway: null, green: null, penalties: null }).putts[4], null);
});

test("Round Summary only on the last hole of play", () => {
  const from1 = Array.from({ length: 18 }, (_, h) => h);
  const from10 = [...from1.slice(9), ...from1.slice(0, 9)];
  assert.equal(holeButton(from1, 16), "Submit Hole");
  assert.equal(holeButton(from1, 17), "Round Summary");
  assert.equal(holeButton(from10, 17), "Submit Hole");
  assert.equal(holeButton(from10, 8), "Round Summary");
  assert.equal(holeButton(from1.slice(0, 9), 8), "Round Summary");
});

test("only holes I went past are flagged, never holes I haven't reached", () => {
  const from1 = Array.from({ length: 18 }, (_, h) => h);
  const has = (list: number[]) => (h: number) => list.includes(h);
  // Holes 1-3 and 5 are in (indexes 0, 1, 2, 4): hole 4 (index 3) was skipped; 6 and on are still to come.
  assert.deepEqual(skippedHoles(from1, has([0, 1, 2, 4]), has([0, 1, 2, 4])), [3]);
  // Only up to hole 4 is in: nothing is flagged, hole 6 least of all.
  assert.deepEqual(skippedHoles(from1, has([0, 1, 2, 3]), has([0, 1, 2, 3])), []);
  // A scored hole with a stat missing counts once a later hole is in; the hole I'm on (the furthest) does not.
  assert.deepEqual(skippedHoles(from1, has([0, 1, 2]), has([0, 2])), [1]);
  assert.deepEqual(skippedHoles(from1, has([0, 1, 2]), has([0, 1])), []);
  // Nothing in yet.
  assert.deepEqual(skippedHoles(from1, has([]), has([])), []);
  // A 10th-tee start: "past" follows the playing order (10-18 then 1-9), not the hole numbers.
  const from10 = [...from1.slice(9), ...from1.slice(0, 9)];
  assert.deepEqual(skippedHoles(from10, has([9, 11]), has([9, 11])), [10]);
  assert.deepEqual(skippedHoles(from10, has([9, 0]), has([9, 0])), [10, 11, 12, 13, 14, 15, 16, 17]);
});

test("the summary lists the hole I'm on and the ones behind me, never the ones ahead", () => {
  const from1 = Array.from({ length: 18 }, (_, h) => h);
  const has = (list: number[]) => (h: number) => list.includes(h);
  // On hole 5 (index 4) with hole 4 skipped and 5 not done yet: both are listed, 6 and on are not.
  assert.deepEqual(holesToFinish(from1, has([0, 1, 2]), has([0, 1, 2]), 4), [3, 4]);
  // On the last hole with everything in: nothing.
  assert.deepEqual(holesToFinish(from1, has(from1), has(from1), 17), []);
  // Looking back at hole 2 after scoring through 6: still everything up to 6.
  assert.deepEqual(holesToFinish(from1, has([0, 1, 2, 3, 5]), has([0, 1, 2, 3, 5]), 1), [4]);
});

test("puttsStop: putts equal to or above the score stop the hole (owner 2026-12-30)", () => {
  assert.equal(puttsStop(4, 2), null);
  assert.equal(puttsStop(4, null), null);
  assert.equal(puttsStop(1, 0), null); // hole in one
  assert.equal(puttsStop(2, 2), "Score & Putts are not possible");
  assert.equal(puttsStop(3, 4), "Score & Putts are not possible");
  // A green ticked hit that the score and putts rule out (par 4, score 5, 2 putts); a ticked miss is always allowed.
  assert.equal(puttsStop(5, 2, 4, "center"), "Green & Putts are not possible");
  assert.equal(puttsStop(4, 2, 4, "center"), null);
  assert.equal(puttsStop(4, 2, 4, "left"), null);
  assert.equal(puttsStop(5, 2, null, "center"), null); // par not real or greens not tracked: nothing to check
});
