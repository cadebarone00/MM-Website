import assert from "node:assert/strict";
import { test } from "node:test";
import { handoffFailure, penaltyState } from "./tripHandoff.ts";

type M = Parameters<typeof penaltyState>[0][number];
const m = (id: string, profileId: string | null, invitationStatus: string, role = "member"): M =>
  ({ id, profileId, displayName: `Player ${id}`, email: null, role, invitationStatus } as M);

test("a joined player blocks Delete and can be handed the trip", () => {
  const got = penaltyState([m("1", "me", "accepted", "organizer"), m("2", "sam", "accepted")], "me");
  assert.deepEqual(got, { canDelete: false, eligible: [{ memberId: "2", name: "Player 2" }] });
});

test("name-only players, unanswered and declined invites don't block Delete", () => {
  const got = penaltyState([m("1", "me", "accepted", "organizer"), m("2", null, "accepted"), m("3", "jo", "pending"), m("4", "al", "declined")], "me");
  assert.deepEqual(got, { canDelete: true, eligible: [] });
});

test("database errors read plainly", () => {
  assert.deepEqual(handoffFailure({ code: "42501", message: "Only the trip's organizer can hand it off." }), { status: 403, error: "Only the trip's organizer can hand it off." });
  assert.deepEqual(handoffFailure({ code: "22023", message: "Pick a player who has joined the trip." }), { status: 400, error: "Pick a player who has joined the trip." });
  assert.deepEqual(handoffFailure({ code: "55000", message: "This request is no longer open." }), { status: 409, error: "This request is no longer open." });
  assert.deepEqual(handoffFailure({ code: "PGRST202", message: "x" }), { status: 503, error: "Handing off trips isn't switched on yet." });
  assert.deepEqual(handoffFailure({ code: "42883", message: "x" }), { status: 503, error: "Handing off trips isn't switched on yet." });
  assert.deepEqual(handoffFailure({ code: "XX000", message: "boom" }), { status: 500, error: "That didn't save. Try again." });
});

// Review 2026-12-24: a deleted account stays on the trip as "Former member" (account_deletion.sql); it must not block Delete
// for good or be offered the trip.
test("a former member (deleted account) neither blocks Delete nor can be handed the trip", () => {
  const former = { ...m("2", "gone", "accepted"), displayName: "Former member" };
  assert.deepEqual(penaltyState([m("1", "me", "accepted", "organizer"), former], "me"), { canDelete: true, eligible: [] });
});
