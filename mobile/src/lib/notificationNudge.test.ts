/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { afterChoice, afterTurnedOff, readNudge, shouldNudge } from "./notificationNudge.ts";

const now = Date.UTC(2026, 10, 28, 12);
const DAY = 86_400_000;

test("asks the first time notifications aren't on, never when they're on or the device can't", () => {
  assert.equal(shouldNudge("off", null, now), true);
  assert.equal(shouldNudge("denied", null, now), true, "off in iPhone Settings: the screen sends them there");
  assert.equal(shouldNudge("on", null, now), false);
  assert.equal(shouldNudge("unsupported", null, now), false);
  assert.equal(shouldNudge("not_set_up", null, now), false);
});

test("Not now = 7 days later; No thanks = never again", () => {
  const later = afterChoice("later", now);
  assert.equal(shouldNudge("off", later, now + 6 * DAY), false);
  assert.equal(shouldNudge("off", later, now + 7 * DAY), true);
  const never = afterChoice("never", now);
  assert.equal(shouldNudge("off", never, now + 365 * DAY), false);
});

test("turning them off asks again in 7 days, unless they said never", () => {
  assert.equal(shouldNudge("off", afterTurnedOff(null, now), now + 7 * DAY), true);
  assert.equal(shouldNudge("off", afterTurnedOff(null, now), now + DAY), false);
  assert.deepEqual(afterTurnedOff({ nextAt: null, never: true }, now), { nextAt: null, never: true });
});

test("what the phone saved reads back safely", () => {
  assert.deepEqual(readNudge(JSON.stringify({ nextAt: 5, never: false })), { nextAt: 5, never: false });
  assert.equal(readNudge("not json"), null);
  assert.equal(readNudge(null), null);
});
