import { test } from "node:test";
import assert from "node:assert/strict";
import { leagueSaveTracker } from "./leagueSaveTracker.ts";
test("unrelated successes cannot hide a failed score; retry clears only its own failure", () => {
  const tracker = leagueSaveTracker();
  const one = tracker.start("hole1"), two = tracker.start("hole2");
  assert.equal(tracker.blocked(), true);
  tracker.finish(one, "Hole 1 did not save");
  tracker.finish(two, null);
  assert.equal(tracker.message(), "Hole 1 did not save");
  assert.equal(tracker.blocked(), true);
  tracker.finish(tracker.start("hole1"), null);
  assert.equal(tracker.blocked(), false);
  assert.equal(tracker.message(), null);
});
