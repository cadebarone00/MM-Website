import { test } from "node:test";
import assert from "node:assert/strict";
import { actionAllowed, followLabel, parseSocialAction, phaseFor } from "./roundSocial.ts";

test("phase: live only for the current round still live", () => {
  assert.equal(phaseFor({ status: "live" }, true), "live");
  assert.equal(phaseFor({ status: "final" }, true), "after");
  assert.equal(phaseFor({ status: "live" }, false), "after");
  assert.equal(phaseFor(null, false), "after");
});

test("actions: no follows after submit, owner can't like or follow, anyone can remove themselves", () => {
  assert.equal(actionAllowed("follow", { phase: "after", mine: false }), false);
  assert.equal(actionAllowed("follow", { phase: "live", mine: false }), true);
  assert.equal(actionAllowed("unfollow", { phase: "after", mine: false }), true);
  assert.equal(actionAllowed("like", { phase: "after", mine: false }), true);
  assert.equal(actionAllowed("like", { phase: "live", mine: true }), false);
  assert.equal(actionAllowed("follow", { phase: "live", mine: true }), false);
});

test("labels match the owner's layout", () => {
  assert.equal(followLabel({ phase: "live", mine: true, following: false }), "Followers");
  assert.equal(followLabel({ phase: "after", mine: true, following: false }), "Followed");
  assert.equal(followLabel({ phase: "after", mine: false, following: true }), "Followed");
  assert.equal(followLabel({ phase: "live", mine: false, following: false }), "Follow Round");
  assert.equal(followLabel({ phase: "live", mine: false, following: true }), "Following");
});

test("parseSocialAction", () => {
  assert.equal(parseSocialAction("like"), "like");
  assert.equal(parseSocialAction("unfollow"), "unfollow");
  assert.equal(parseSocialAction("delete"), null);
  assert.equal(parseSocialAction(3), null);
});
