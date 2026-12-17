import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTIVITY_LIMIT, inviteActivity, mergeActivity, roundActivity, type ActivityItem } from "./myActivity.ts";
import type { ProfileHistoryRound } from "../platform/playerRoundsRows.ts";

const round = (extra: Partial<ProfileHistoryRound> = {}): ProfileHistoryRound => ({
  id: "r1", source: "personal", datePlayed: "2026-11-30", course: { ref: null, name: "Canyon Ridge", place: "" }, tee: null, holesPlayed: 18,
  format: "Stroke Play", holes: [], total: 88, countsForHandicap: false, notCountedReason: null, differential: null, enteredBy: "player", status: "submitted", ...extra,
});

test("round card: course, then score · to par (total only without holes)", () => {
  const holes = [{ number: 1, par: 4, strokes: 6 }, { number: 2, par: 3, strokes: 2 }] as ProfileHistoryRound["holes"];
  const a = roundActivity(round({ holes, total: 8 }));
  assert.deepEqual([a.title, a.label, a.at], ["Canyon Ridge", "8 · +1", "2026-11-30T12:00:00Z"]);
  assert.equal(roundActivity(round()).label, "88");
});

test("merge: newest first, no blank names or bad dates, 50 at most", () => {
  const friend = (id: string, at: string, title = "Cade"): ActivityItem => ({ kind: "friend", id, at, title, label: "New Friend", username: null });
  const out = mergeActivity([[friend("a", "2026-11-01T00:00:00Z"), friend("b", "2026-12-01T00:00:00Z")], [friend("c", "nope"), friend("d", "2026-11-15T00:00:00Z", " ")], [roundActivity(round())]]);
  assert.deepEqual(out.map((i) => i.id), ["b", "round:r1", "a"]);
  assert.equal(mergeActivity([Array.from({ length: 70 }, (_, i) => friend(`f${i}`, "2026-11-01T00:00:00Z"))]).length, ACTIVITY_LIMIT);
});

test("a waiting friend invite is an Activity row that opens the Join page", () => {
  const item = inviteActivity({ kind: "tourney", inviteId: "abc", name: "Spring Member-Guest", inviterName: "Cam Latto", createdAt: "2026-12-16T15:00:00Z" });
  assert.deepEqual(item, { kind: "invite", id: "invite:tourney:abc", at: "2026-12-16T15:00:00Z", title: "Spring Member-Guest",
    label: "Tourney Invite from Cam Latto", eventKind: "tourney", inviteId: "abc" });
  assert.equal(mergeActivity([[item]]).length, 1);
});
