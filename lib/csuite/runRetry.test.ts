import { test } from "node:test";
import assert from "node:assert/strict";
import { canRetake } from "./runRetry.ts";

// Final review #2: a failed or stuck morning step must not lose the whole day. A failed step, or one stuck "running"
// for over 10 minutes, can be taken over by the next timer call. The email stops retrying at 9:00 AM Central.

const at = (hhmm: string) => new Date(`2026-12-22T${hhmm}:00-06:00`);

test("a finished step is never redone", () => {
  assert.equal(canRetake("facts", { status: "done", startedAt: at("06:30").toISOString() }, at("06:50")), false);
});

test("a failed step is retried by the next timer call", () => {
  assert.equal(canRetake("facts", { status: "failed", startedAt: at("06:30").toISOString() }, at("06:35")), true);
});

test("a step still running for under 10 minutes is left alone; over 10 minutes it is taken over", () => {
  assert.equal(canRetake("facts", { status: "running", startedAt: at("06:30").toISOString() }, at("06:39")), false);
  assert.equal(canRetake("facts", { status: "running", startedAt: at("06:30").toISOString() }, at("06:41")), true);
});

test("the email stops retrying at 9:00 AM Central so nobody gets a 2 PM morning report", () => {
  assert.equal(canRetake("email", { status: "failed", startedAt: at("07:00").toISOString() }, at("08:55")), true);
  assert.equal(canRetake("email", { status: "failed", startedAt: at("07:00").toISOString() }, at("09:00")), false);
});
