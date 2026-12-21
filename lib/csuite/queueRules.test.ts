import { test } from "node:test";
import assert from "node:assert/strict";
import { applyQueueAction } from "./queueRules.ts";

// The approval queue (design section 7): approve, send back with a note, edit then approve, and "I've got it".

const waiting = { status: "waiting" as const, claimedBy: null };

test("approving a waiting draft approves it", () => {
  const r = applyQueueAction(waiting, { type: "approve", actor: "cade" });
  assert.equal(r.ok && r.next.status, "approved");
  assert.equal(r.ok && r.event.action, "approved");
});

test("an approved draft can't change again", () => {
  assert.equal(applyQueueAction({ status: "approved", claimedBy: null }, { type: "approve", actor: "cade" }).ok, false);
});

test("sending back needs a note", () => {
  assert.equal(applyQueueAction(waiting, { type: "send_back", actor: "cam", note: "  " }).ok, false);
  const r = applyQueueAction(waiting, { type: "send_back", actor: "cam", note: "Make it shorter." });
  assert.equal(r.ok && r.next.status, "sent_back");
  assert.equal(r.ok && r.event.note, "Make it shorter.");
});

test("I've got it: Cam can take over an item Cade claimed, and it's recorded", () => {
  const r = applyQueueAction({ status: "waiting", claimedBy: "cade" }, { type: "claim", actor: "cam" });
  assert.equal(r.ok && r.next.claimedBy, "cam");
  assert.equal(r.ok && r.event.action, "claimed");
});

test("editing needs words and keeps the draft waiting with the new words", () => {
  assert.equal(applyQueueAction(waiting, { type: "edit", actor: "cade", body: "" }).ok, false);
  const r = applyQueueAction(waiting, { type: "edit", actor: "cade", body: "New words." });
  assert.equal(r.ok && r.next.status, "waiting");
  assert.equal(r.ok && r.next.body, "New words.");
  assert.equal(r.ok && r.event.action, "edited");
});
