/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { fullScreenHolder, releaseFullScreen, takeFullScreen } from "./fullScreenTurn.ts";

test("one full-screen message at a time", () => {
  assert.equal(takeFullScreen("announcement"), true);
  assert.equal(takeFullScreen("nudge"), false, "waits");
  assert.equal(takeFullScreen("announcement"), true, "the holder can keep it");
  releaseFullScreen("nudge");
  assert.equal(fullScreenHolder(), "announcement", "only the holder releases");
  releaseFullScreen("announcement");
  assert.equal(takeFullScreen("nudge"), true);
  releaseFullScreen("nudge");
});
