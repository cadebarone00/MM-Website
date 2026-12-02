import { test } from "node:test";
import assert from "node:assert/strict";
import { actionFromBody, boxFrom, messageFromBody, previewText, reportFromBody, uptoFromBody } from "./directMessages.ts";

const ID = "6f1c2a4e-1b2c-4d5e-8f90-123456789abc";

test("messageFromBody trims and allows 1 to 2,000 characters", () => {
  assert.equal(messageFromBody({ body: "  hi  " }), "hi");
  assert.equal(messageFromBody({ body: "x".repeat(2000) })?.length, 2000);
  assert.equal(messageFromBody({ body: "" }), null);
  assert.equal(messageFromBody({ body: "   " }), null);
  assert.equal(messageFromBody({ body: "x".repeat(2001) }), null);
  assert.equal(messageFromBody({ body: 12 }), null);
  assert.equal(messageFromBody(null), null);
});

test("boxFrom knows inbox and request", () => {
  assert.deepEqual([boxFrom("inbox"), boxFrom("request"), boxFrom("x"), boxFrom(null)], ["inbox", "request", null, null]);
});

test("actionFromBody accepts the five actions only", () => {
  for (const action of ["read", "accept", "delete", "block", "unblock"]) assert.equal(actionFromBody({ action }), action);
  assert.equal(actionFromBody({ action: "report" }), null);
  assert.equal(actionFromBody({}), null);
});

test("reportFromBody needs a message id; reason is optional, up to 500 characters", () => {
  assert.deepEqual(reportFromBody({ messageId: ID }), { messageId: ID, reason: null });
  assert.deepEqual(reportFromBody({ messageId: ID, reason: "  spam " }), { messageId: ID, reason: "spam" });
  assert.equal(reportFromBody({ messageId: ID, reason: "x".repeat(501) }), null);
  assert.equal(reportFromBody({ messageId: "nope" }), null);
});

test("previewText keeps a push short", () => {
  assert.equal(previewText("short"), "short");
  assert.equal(previewText("x".repeat(200)).length, 120);
  assert.ok(previewText("x".repeat(200)).endsWith("…"));
});

test("uptoFromBody: the newest message time the app showed, or null", () => {
  assert.equal(uptoFromBody({ action: "read", upto: "2026-12-01T20:00:00.123456+00:00" }), "2026-12-01T20:00:00.123456+00:00");
  assert.equal(uptoFromBody({ action: "read" }), null);
  assert.equal(uptoFromBody({ action: "read", upto: "yesterday-ish" }), null);
  assert.equal(uptoFromBody({ action: "read", upto: 5 }), null);
});
