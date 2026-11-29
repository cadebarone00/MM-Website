/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { canSeeBuildingBlocks, setDeveloper } from "./devAccess.ts";

test("Building blocks: dev build always, store build only for the developer login", () => {
  assert.equal(canSeeBuildingBlocks(undefined, true), true);
  assert.equal(canSeeBuildingBlocks("cam", false), false);
  setDeveloper("cam", true);
  assert.equal(canSeeBuildingBlocks("cam", false), true);
  // Someone else signs in on the same phone: they don't inherit it.
  assert.equal(canSeeBuildingBlocks("rob", false), false);
  setDeveloper("rob", false);
  assert.equal(canSeeBuildingBlocks("rob", false), false);
  assert.equal(canSeeBuildingBlocks("cam", false), false);
  assert.equal(canSeeBuildingBlocks(undefined, false), false);
});
