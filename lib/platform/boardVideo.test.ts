import { test } from "node:test";
import assert from "node:assert/strict";
import { BOARD_VIDEOS, boardVideoForMods, boardVideoReply } from "./boardVideo.ts";

test("a Maroon Masters member gets the hype video", () => {
  assert.equal(boardVideoForMods(["maroon-masters"])?.id, "mm-2024-hype");
  assert.equal(boardVideoForMods([null, "maroon-masters"])?.lockSeconds, 120);
});

test("no trips or trips without a Mod = normal board", () => {
  assert.equal(boardVideoForMods([]), null);
  assert.equal(boardVideoForMods([null, null]), null);
  assert.equal(boardVideoForMods(["maroon-masters"], {}), null);
});

test("reply needs both a video and a link; seen key is per account + video", () => {
  const video = BOARD_VIDEOS["maroon-masters"]!;
  assert.equal(boardVideoReply(null, "https://x", "p1"), null);
  assert.equal(boardVideoReply(video, null, "p1"), null);
  assert.deepEqual(boardVideoReply(video, "https://x", "p1"), { id: "mm-2024-hype", title: "MM 2024 Hype", url: "https://x", lockSeconds: 120, seenKey: "p1:mm-2024-hype" });
});
