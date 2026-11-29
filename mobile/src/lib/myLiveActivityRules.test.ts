/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MyLiveRound } from "@/lib/notifications/myLiveRound";
import { islandStep } from "./myLiveActivityRules.ts";

const round = (key: string) => ({ key, activity: {}, nowLocal: "2027-04-23T08:00" }) as unknown as MyLiveRound;

test("starts a round's Live Activity, then updates the same one", () => {
  assert.equal(islandStep(null, round("t1:2"), null), "start");
  assert.equal(islandStep({ key: "t1:2", id: "a" }, round("t1:2"), null), "update");
});

test("a different round replaces the one showing", () => {
  assert.equal(islandStep({ key: "t1:2", id: "a" }, round("t1:3"), null), "start");
});

test("nothing to show: ends the one showing, else does nothing", () => {
  assert.equal(islandStep({ key: "t1:2", id: "a" }, null, null), "end");
  assert.equal(islandStep(null, null, null), "nothing");
});

test("a round the player swiped away isn't started again; the next round is", () => {
  assert.equal(islandStep(null, round("t1:2"), "t1:2"), "nothing");
  assert.equal(islandStep(null, round("t1:3"), "t1:2"), "start");
});
