import { test } from "node:test";
import assert from "node:assert/strict";
import { sheetHandleAction } from "./sheetHandle.ts";

test("sheet handle closes on tap, sufficient pull or downward flick", () => {
  assert.equal(sheetHandleAction(1, 2, 0, 600), "dismiss");
  assert.equal(sheetHandleAction(0, 145, 0, 600), "dismiss");
  assert.equal(sheetHandleAction(0, 20, 1, 600), "dismiss");
  assert.equal(sheetHandleAction(0, 30, 0, 600), "restore");
  assert.equal(sheetHandleAction(0, -25, -1, 600), "restore");
});
