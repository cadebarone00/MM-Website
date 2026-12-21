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

// Final review #3: approving or editing what you saw. If the item changed since you opened it, you're told to refresh.
test("an item that changed since you loaded it is refused with a refresh message", async () => {
  const { staleReason } = await import("./queueRules.ts");
  assert.equal(staleReason("2026-12-22T13:00:00.000Z", "2026-12-22T13:00:00.000Z"), null);
  assert.match(staleReason("2026-12-22T13:05:00.000Z", "2026-12-22T13:00:00.000Z") ?? "", /Refresh/);
  assert.match(staleReason("2026-12-22T13:05:00.000Z", undefined) ?? "", /Refresh/);
});
