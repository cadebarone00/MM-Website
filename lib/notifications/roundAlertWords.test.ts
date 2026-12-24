import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILT_IN_HIGHLIGHTS } from "../highlights/builtIn.ts";
import { highlightWords, HIGHLIGHT_RULE } from "./roundAlertWords.ts";

const config = BUILT_IN_HIGHLIGHTS!;
const first = () => 0;

test("big plays and the PR finish use the trip Highlights wording, blanks filled", () => {
  const eagle = highlightWords(config, "eagle", { Player: "Cam", Hole: "12" }, first);
  assert.ok(eagle && !/\{/.test(eagle.title + eagle.body));
  assert.match(eagle!.body, /Cam/);
  assert.ok(highlightWords(config, "holeInOne", { Player: "Cam", Hole: "8" }, first)!.body.includes("8"));
  assert.ok(highlightWords(config, "albatross", { Player: "Cam", Hole: "5" }, first));
  assert.doesNotMatch(highlightWords(config, "followedRoundPr", { Player: "Cam" }, first)!.body, /\bhis\b|\bher\b/);
});

test("streaks pick their tier: 3, 4 … and the highest tier for longer runs", () => {
  const three = highlightWords(config, "birdieStreak", { Player: "Cam", Streak: "3" }, first);
  assert.match(three!.body, /3|Three|three/);
  assert.ok(highlightWords(config, "birdieStreak", { Player: "Cam", Streak: "14" }, first));
  assert.equal(highlightWords(config, "birdieStreak", { Player: "Cam", Streak: "2" }, first), null);
});

test("only approved wording; an unknown kind or a missing rule gives null", () => {
  assert.equal(highlightWords(config, "turn", { Player: "Cam" }, first), null);
  assert.equal(highlightWords({ ...config, rules: [] }, "eagle", { Player: "Cam", Hole: "1" }, first), null);
  assert.deepEqual(Object.keys(HIGHLIGHT_RULE).sort(), ["albatross", "birdieStreak", "eagle", "followedRoundPr", "holeInOne"]);
});
