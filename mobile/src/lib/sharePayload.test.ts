import { test } from "node:test";
import assert from "node:assert/strict";
import { sharePayload } from "./sharePayload.ts";

test("iPhone gets the link on its own so the preview card shows", () => {
  assert.deepEqual(sharePayload("ios", { url: "https://x.com/j/1", text: "Join Trip on Balata" }), { url: "https://x.com/j/1", message: "Join Trip on Balata" });
});

test("Android gets the link at the end of the message", () => {
  assert.deepEqual(sharePayload("android", { url: "https://x.com/j/1", text: "Join Trip on Balata" }), { message: "Join Trip on Balata\nhttps://x.com/j/1" });
});

test("no link = just the text", () => {
  assert.deepEqual(sharePayload("ios", { url: null, text: "Code ABC" }), { message: "Code ABC" });
});
