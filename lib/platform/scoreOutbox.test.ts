import { test } from "node:test";
import assert from "node:assert/strict";
import { outboxDefer, outboxDone, outboxFailure, outboxTrouble, outboxFromSaved, outboxNext, outboxPut, type OutboxEntry } from "./scoreOutbox.ts";

const entry = (key: string, value: unknown, seq: number): OutboxEntry => ({ key, value, body: { action: "strokes", strokes: value }, seq });

test("a newer change to the same score replaces the waiting one and keeps its place in line", () => {
  let box = outboxPut([], entry("p:me:0", 4, 1));
  box = outboxPut(box, entry("p:me:1", 5, 2));
  box = outboxPut(box, entry("p:me:0", 6, 3));
  assert.deepEqual(box.map((e) => [e.key, e.value, e.seq]), [["p:me:0", 6, 3], ["p:me:1", 5, 2]]);
  assert.equal(outboxNext(box)?.key, "p:me:0");
  assert.equal(outboxNext([]), undefined);
});

test("a change made while the older one was being sent is not lost", () => {
  let box = outboxPut([], entry("p:me:0", 4, 1));
  // 4 is on its way; I change the hole to 5 before the answer comes back.
  box = outboxPut(box, entry("p:me:0", 5, 2));
  // The answer for the first send arrives: only that exact change leaves.
  box = outboxDone(box, "p:me:0", 1);
  assert.deepEqual(box.map((e) => e.value), [5]);
  assert.deepEqual(outboxDone(box, "p:me:0", 2), []);
});

test("no answer keeps the change; a real no from the server drops it", () => {
  for (const code of [null, undefined, "failed", "signed_out", "not_installed", "aborted", "anything-new"]) assert.equal(outboxFailure(code), "keep", String(code));
  for (const code of ["refused", "bad_request", "not_in_round", "not_found"]) assert.equal(outboxFailure(code), "drop", code);
});

test("saved entries are read back safely, in order, with fresh numbers", () => {
  const saved = [{ key: "p:me:0", value: 4, body: { action: "strokes" } }, null, { key: "", value: 1, body: {} }, { key: "p:me:0", value: 9, body: {} },
    { key: "pick:3", value: { wolf: 1 }, body: { action: "pick" } }, { key: "g:x:1", value: 5 }];
  assert.deepEqual(outboxFromSaved(saved, 10), [
    { key: "p:me:0", value: 4, body: { action: "strokes" }, seq: 10 },
    { key: "pick:3", value: { wolf: 1 }, body: { action: "pick" }, seq: 11 },
  ]);
  assert.deepEqual(outboxFromSaved("nope", 1), []);
  assert.deepEqual(outboxFromSaved(null, 1), []);
});

test("a change the server can't take right now goes to the back of the line, so the others still send", () => {
  const box = [entry("p:me:0", 4, 1), entry("p:me:1", 5, 2), entry("p:me:2", 3, 3)];
  assert.deepEqual(outboxDefer(box, "p:me:0", 1).map((e) => e.key), ["p:me:1", "p:me:2", "p:me:0"]);
  // A newer change to that score took its place meanwhile: nothing moves.
  assert.deepEqual(outboxDefer(box, "p:me:0", 9).map((e) => e.key), ["p:me:0", "p:me:1", "p:me:2"]);
  assert.deepEqual(outboxDefer(box, "nope", 1), box);
});

test("why a kept change is waiting: no signal, signed out, or the server is having trouble", () => {
  assert.equal(outboxFailure(null), "keep");
  assert.equal(outboxTrouble(null), "offline");
  assert.equal(outboxTrouble("aborted"), "offline");
  assert.equal(outboxTrouble("signed_out"), "signed-out");
  assert.equal(outboxTrouble("failed"), "server");
  assert.equal(outboxTrouble("not_installed"), "server");
});
