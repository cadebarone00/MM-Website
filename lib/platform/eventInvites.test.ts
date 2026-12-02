import { test } from "node:test";
import assert from "node:assert/strict";
import { answerFromBody, inviteFromBody, isEventKind, settingFromBody } from "./eventInvites.ts";

const ID = "6f1c2a4e-1b2c-4d5e-8f90-123456789abc";
const FRIEND = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

test("isEventKind knows trip, tourney and league only", () => {
  assert.deepEqual(["trip", "tourney", "league", "party", "", null].map(isEventKind), [true, true, true, false, false, false]);
});

test("answerFromBody: accept is a boolean; handicap is -10 to 54 or empty", () => {
  assert.deepEqual(answerFromBody({ accept: true }), { accept: true, handicap: null });
  assert.deepEqual(answerFromBody({ accept: false, handicap: null }), { accept: false, handicap: null });
  assert.deepEqual(answerFromBody({ accept: true, handicap: 12.3 }), { accept: true, handicap: 12.3 });
  assert.deepEqual(answerFromBody({ accept: true, handicap: -10 }), { accept: true, handicap: -10 });
  assert.equal(answerFromBody({ accept: "yes" }), null);
  assert.equal(answerFromBody({ accept: true, handicap: 60 }), null);
  assert.equal(answerFromBody({ accept: true, handicap: "x" }), null);
  assert.equal(answerFromBody({ accept: true, handicap: Number.NaN }), null);
  assert.equal(answerFromBody(null), null);
});

test("inviteFromBody needs a known kind and two ids", () => {
  assert.deepEqual(inviteFromBody({ kind: "league", id: ID, friend: FRIEND }), { kind: "league", id: ID, friend: FRIEND });
  assert.equal(inviteFromBody({ kind: "party", id: ID, friend: FRIEND }), null);
  assert.equal(inviteFromBody({ kind: "trip", id: "nope", friend: FRIEND }), null);
  assert.equal(inviteFromBody({ kind: "trip", id: ID }), null);
});

test("settingFromBody needs a boolean on", () => {
  assert.deepEqual(settingFromBody({ kind: "tourney", id: ID, on: true }), { kind: "tourney", id: ID, on: true });
  assert.equal(settingFromBody({ kind: "tourney", id: ID, on: "true" }), null);
  assert.equal(settingFromBody({ kind: "tourney", id: ID }), null);
});
