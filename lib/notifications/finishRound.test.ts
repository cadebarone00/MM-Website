import { test } from "node:test";
import assert from "node:assert/strict";
import { dueFinishReminders, type FinishGroup } from "./finishRound.ts";

const now = new Date("2027-01-06T20:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
const group = (round: number, ...submitted: (number | null)[]): FinishGroup => ({ round, players: submitted.map((m) => ({ submittedAt: m === null ? null : ago(m) })) });
const never = () => false;

test("every card in for 30 minutes and not finished: reminded", () => {
  assert.deepEqual(dueFinishReminders([group(1, 50, 31), group(1, 45)], never, now), [1]);
});

test("not yet 30 minutes since the LAST card: no reminder", () => {
  assert.deepEqual(dueFinishReminders([group(1, 50, 29)], never, now), []);
});

test("a card still out: no reminder", () => {
  assert.deepEqual(dueFinishReminders([group(1, 50, null)], never, now), []);
});

test("already finished by the organizer: no reminder", () => {
  assert.deepEqual(dueFinishReminders([group(1, 50, 40)], (round) => round === 1, now), []);
});

test("hours later the moment has gone: no reminder", () => {
  assert.deepEqual(dueFinishReminders([group(1, 400, 380)], never, now), []);
});

test("two rounds today: each is judged on its own", () => {
  assert.deepEqual(dueFinishReminders([group(1, 300, 200), group(2, 10, null)], never, now), [1]);
});
