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

test("mergeMessages keeps every message: older pages, the previous window and the latest poll", async () => {
  const { mergeMessages } = await import("./messagesUi.ts");
  const m = (n: number) => ({ id: `m${n}`, fromMe: false, text: `${n}`, invite: null, createdAt: new Date(Date.UTC(2026, 11, 1, 0, 0, n)).toISOString() });
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => m(a + i));
  // Showing 21–120 (older page 21–70 + window 71–120); the next poll's window is 72–121.
  const merged = mergeMessages(range(21, 120), range(72, 121));
  assert.deepEqual(merged.map((x) => x.text), range(21, 121).map((x) => x.text));
  // A changed message (an invite card's status) takes the latest copy.
  const updated = { ...m(121), text: "edited" };
  assert.equal(mergeMessages(merged, [updated]).at(-1)!.text, "edited");
});
