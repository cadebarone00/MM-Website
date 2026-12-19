import test from "node:test";
import assert from "node:assert/strict";
import { readSetupSaveReply, setupDatabaseRefusal } from "./setupSaveReply";

test("an out-of-date revision is a conflict", () => assert.deepEqual(setupDatabaseRefusal("40001", "Trip setup changed."), { status: 409, body: { error: "Trip setup changed.", code: "conflict" } }));
test("not allowed is forbidden", () => assert.deepEqual(setupDatabaseRefusal("42501", "No."), { status: 403, body: { error: "No.", code: "forbidden" } }));
test("a bad value keeps its message, no code", () => assert.deepEqual(setupDatabaseRefusal("22023", "Bad."), { status: 400, body: { error: "Bad." } }));
test("anything else hides the database message", () => assert.deepEqual(setupDatabaseRefusal("XX000", "secret"), { status: 400, body: { error: "Couldn't save trip settings." } }));
test("a missing code hides the database message", () => assert.deepEqual(setupDatabaseRefusal(undefined, "secret"), { status: 400, body: { error: "Couldn't save trip settings." } }));

test("reading replies", () => {
  assert.deepEqual(readSetupSaveReply(200, { ok: true, revision: 8 }), { kind: "saved", revision: 8 });
  assert.equal(readSetupSaveReply(409, { error: "x", code: "conflict" }).kind, "conflict");
  assert.equal(readSetupSaveReply(409, { error: "Teams are locked.", code: "locked" }).kind, "locked");
  assert.equal(readSetupSaveReply(409, { error: "old server" }).kind, "refused"); // a 409 with no code is shown as a refusal, never as a conflict
  assert.deepEqual(readSetupSaveReply(401, { error: "Trip not found." }), { kind: "signed-out", message: "Sign in again to save." });
  assert.equal(readSetupSaveReply(403, { error: "Only the organizer or a co-organizer can change trip setup." }).kind, "refused");
  assert.equal(readSetupSaveReply(0, null).kind, "failed");
  assert.equal(readSetupSaveReply(200, { ok: true }).kind, "failed"); // saved without a revision can't be trusted
});
