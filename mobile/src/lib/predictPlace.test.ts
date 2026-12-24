import { test } from "node:test";
import assert from "node:assert/strict";
import { placeText } from "./predictPlace.ts";

test("my place on the Predict leaderboard: 3, or T10 when tied", () => {
  const rows = [{ place: 1, me: false }, { place: 2, me: false }, { place: 3, me: true }, { place: 4, me: false }];
  assert.equal(placeText(rows), "3");
  assert.equal(placeText([{ place: 1, me: false }, { place: 10, me: true }, { place: 10, me: false }]), "T10");
  assert.equal(placeText([{ place: 1, me: false }]), null, "not on the board");
  assert.equal(placeText([]), null);
});
