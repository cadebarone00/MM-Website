import { test } from "node:test";
import assert from "node:assert/strict";
import { commentCountLabel, matchCommentSummary, playerCommentSummary, shortCount } from "./matchComments.ts";

const c = (authorId: string, at: string) => ({ authorId, name: authorId.toUpperCase(), photoUrl: null, at });

test("a player's round: newest commenter first, each once, every comment counted", () => {
  const s = playerCommentSummary(true, [c("a", "2026-12-16T10:00:00Z"), c("b", "2026-12-16T11:00:00Z"), c("a", "2026-12-16T12:00:00Z")]);
  assert.equal(s.count, 3);
  assert.deepEqual(s.people.map((p) => p.id), ["a", "b"]);
});

test("comments off = nothing shown, even if some were saved", () => {
  assert.deepEqual(playerCommentSummary(false, [c("a", "2026-12-16T10:00:00Z")]), { on: false, count: 0, people: [] });
});

test("a match adds its players' rounds and shows each commenter once", () => {
  const left = playerCommentSummary(true, [c("a", "2026-12-16T10:00:00Z")]);
  const right = playerCommentSummary(true, [c("a", "2026-12-16T09:00:00Z"), c("b", "2026-12-16T08:00:00Z")]);
  const m = matchCommentSummary([left, right]);
  assert.equal(m.on, true);
  assert.equal(m.count, 3);
  assert.deepEqual(m.people.map((p) => p.id), ["a", "b"]);
});

test("a match is off only when every known round is off; unknown players don't turn it off", () => {
  const off = playerCommentSummary(false, []);
  assert.equal(matchCommentSummary([off, off]).on, false);
  assert.equal(matchCommentSummary([off, playerCommentSummary(true, [])]).on, true);
  assert.equal(matchCommentSummary([null, undefined]).on, true);
  assert.equal(matchCommentSummary([off, null]).on, false);
});

test("labels", () => {
  assert.equal(commentCountLabel(0), "NO COMMENTS YET");
  assert.equal(commentCountLabel(1), "1 COMMENT");
  assert.equal(commentCountLabel(12), "12 COMMENTS");
  assert.equal(commentCountLabel(1100), "1.1K COMMENTS");
  assert.equal(shortCount(2000), "2K");
  assert.equal(shortCount(999), "999");
});
