import { test } from "node:test";
import { strict as assert } from "node:assert";
import { chooseFriendActivity, drillStatus } from "./liveDrills.ts";
test("live drills outrank finished rounds, but completed rounds outrank completed drills", () => {
  assert.equal(chooseFriendActivity({ status: "final" }, { status: "live" }, true), "drill");
  assert.equal(chooseFriendActivity({ status: "final" }, { status: "final" }, true), "round");
  assert.equal(chooseFriendActivity(undefined, { status: "final" }, true), "round");
  assert.equal(chooseFriendActivity(undefined, { status: "final" }, false), "drill");
  assert.equal(chooseFriendActivity(undefined, undefined, false), "none");
  assert.equal(chooseFriendActivity({ status: "live" }, { status: "live" }, false), "round");
});
test("abandoned drill expires without becoming final", () => {
  assert.equal(drillStatus({ startedAt: "2026-12-14T08:00:00Z", finishedAt: null }, new Date("2026-12-14T12:00:00Z")), null);
});
