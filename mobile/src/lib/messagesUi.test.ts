/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { chatTime } from "./messagesUi.ts";

test("chat times: today shows the time, this week the day, older the date", () => {
  const now = new Date(2026, 11, 3, 15, 0); // Thu 3 Dec 2026, 3:00 PM
  assert.equal(chatTime(new Date(2026, 11, 3, 9, 5).toISOString(), now), "9:05 AM");
  assert.equal(chatTime(new Date(2026, 11, 1, 20, 0).toISOString(), now), "Tue");
  assert.equal(chatTime(new Date(2026, 10, 20, 20, 0).toISOString(), now), "Nov 20");
  assert.equal(chatTime("not a date", now), "");
});
