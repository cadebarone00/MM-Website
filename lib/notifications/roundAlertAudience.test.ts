import { test } from "node:test";
import assert from "node:assert/strict";
import { finishKind, roundAlertAudience } from "./roundAlertAudience.ts";

const G = "golfer";
const opts = (over: Partial<Parameters<typeof roundAlertAudience>[1]> = {}) => ({ golfer: G, blocked: new Set<string>(), golferPrivate: false, friendSet: new Set(["f1", "both"]), ...over });

test("one copy per person, golfer and blocked people removed", () => {
  const to = roundAlertAudience({ followers: ["both", "x", G], friends: ["both", "f1"], mates: ["both", "m1", "bad"] }, opts({ blocked: new Set(["bad"]) }), "everyone");
  assert.deepEqual([...to].sort(), ["both", "f1", "m1", "x"]);
});

test("a Private golfer: only friends hear about it, followers and mates included (they may have gone Private mid-round)", () => {
  const to = roundAlertAudience({ followers: ["x", "f1"], friends: ["f1"], mates: ["m1", "f1"] }, opts({ golferPrivate: true }), "everyone");
  assert.deepEqual([...to].sort(), ["f1"]);
  assert.deepEqual(roundAlertAudience({ followers: ["x", "both"], friends: [], mates: [] }, opts({ golferPrivate: true }), "followers"), ["both"]);
});

test("followers-only alerts go to followers only", () => {
  assert.deepEqual(roundAlertAudience({ followers: ["x", "bad"], friends: ["f1"], mates: ["m1"] }, opts({ blocked: new Set(["bad"]) }), "followers"), ["x"]);
});

test("finish: 59, a new PR, or the normal one", () => {
  assert.equal(finishKind(59, { best: 70, eighteens: 9 }), "followedRound59");
  assert.equal(finishKind(69, { best: 70, eighteens: 9 }), "followedRoundPr");
  assert.equal(finishKind(69, { best: 70, eighteens: 3 }), "followedRoundFinished");
  assert.equal(finishKind(74, null), "followedRoundFinished");
});
