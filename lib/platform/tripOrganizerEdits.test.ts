import { test } from "node:test";
import assert from "node:assert/strict";
import { organizerEditsFromJson, organizerHoleEditFromBody } from "./tripOrganizerEdits.ts";

const g = "00000000-0000-4000-8000-000000000001", p = "00000000-0000-4000-8000-000000000002";

test("an organizer's hole change is checked before it reaches the database", () => {
  const ok = organizerHoleEditFromBody({ groupId: g, golferProfileId: p, hole: 4, strokes: 5, putts: 2, fairway: "center", green: null, penaltyFairway: true });
  assert.deepEqual(ok, { ok: true, edit: { groupId: g, golferProfileId: p, hole: 4, strokes: 5, putts: 2, fairway: "center", green: null, penaltyFairway: true, penaltyGreen: false } });
  assert.equal(organizerHoleEditFromBody({ groupId: "x", golferProfileId: p, hole: 4 }).ok, false);
  assert.equal(organizerHoleEditFromBody({ groupId: g, golferProfileId: p, hole: 0 }).ok, false);
  assert.equal(organizerHoleEditFromBody({ groupId: g, golferProfileId: p, hole: 3, strokes: 21 }).ok, false);
  assert.equal(organizerHoleEditFromBody({ groupId: g, golferProfileId: p, hole: 3, putts: -1 }).ok, false);
  assert.equal(organizerHoleEditFromBody({ groupId: g, golferProfileId: p, hole: 3, fairway: "middle" }).ok, false);
});

test("the change list keeps only well-formed edits", () => {
  const list = organizerEditsFromJson([{ golferProfileId: p, hole: 2, editedAt: "2027-04-23T10:00:00Z", editedBy: "Cade", before: null, after: { strokes: 4 } }, { hole: 40 }, null]);
  assert.equal(list.length, 1);
  assert.deepEqual(organizerEditsFromJson(null), []);
});
