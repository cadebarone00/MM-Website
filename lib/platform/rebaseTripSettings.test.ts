import { test } from "node:test";
import assert from "node:assert/strict";
import { rebaseTripSetting } from "./rebaseTripSettings.ts";

test("immediate round save preserves unrelated staged entries and new saved entries", () => {
  assert.deepEqual(rebaseTripSetting({ a: 2, b: 1 }, { a: 1, b: 1 }, { a: 1, b: 3, c: 4 }), { a: 2, b: 3, c: 4 });
});
test("staged deletions and initially absent maps survive an immediate save", () => {
  assert.deepEqual(rebaseTripSetting({}, { a: 1 }, { a: 1, b: 2 }), { b: 2 });
  assert.deepEqual(rebaseTripSetting({ a: 1 }, undefined, { b: 2 }), { a: 1, b: 2 });
});
