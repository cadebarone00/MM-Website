import { test } from "node:test";
import assert from "node:assert/strict";
import { finishedWords, pushEventKey, withArticle } from "./friendRoundMoments.ts";

test("pushEventKey: one key per event", () => {
  assert.equal(pushEventKey("start"), "start");
  assert.equal(pushEventKey("finish"), "finish");
});

test("finishedWords values: total strokes and score to par", () => {
  assert.deepEqual(finishedWords([4, 5, 3], [4, 4, 4]), { Score: "12", "A Score": "a 12", ToPar: "E" });
  assert.deepEqual(finishedWords([5, 5], [4, 4]), { Score: "10", "A Score": "a 10", ToPar: "+2" });
});

test("withArticle: a 76, an 82, an 18, an 8", () => {
  for (const [n, want] of [[76, "a 76"], [72, "a 72"], [100, "a 100"], [82, "an 82"], [80, "an 80"], [89, "an 89"], [18, "an 18"], [11, "an 11"], [8, "an 8"], [38, "a 38"]] as const) assert.equal(withArticle(n), want);
});
