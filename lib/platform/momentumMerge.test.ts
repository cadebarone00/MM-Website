import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeSharedBall, type FeedRow } from "./momentumMerge.ts";

const row = (over: Partial<FeedRow>): FeedRow => ({ id: Math.random().toString(), kind: "milestone", title: "", detail: "", round_number: 2,
  created_at: "2027-01-05T18:00:00.000Z", cause: null, subject_name: null, result_label: null, source_key: null, ...over });

test("a shared ball's two partner lines become one line named for the pair", () => {
  const rows = [
    row({ cause: "hole_in_one", subject_name: "Sam", source_key: "ace:g1:sam:7" }),
    row({ cause: "hole_in_one", subject_name: "Cade", source_key: "ace:g1:cade:7", created_at: "2027-01-05T18:00:00.200Z" }),
    row({ kind: "score", title: "Sam posted a score", detail: "Round 2 · Hole 7 · 1 strokes (player-entered)", source_key: "hole:e2:1" }),
    row({ kind: "score", title: "Cade posted a score", detail: "Round 2 · Hole 7 · 1 strokes (player-entered)", source_key: "hole:e1:1" }),
  ];
  const merged = mergeSharedBall(rows, new Set([2]));
  assert.equal(merged.length, 2);
  assert.equal(merged[0].subject_name, "Sam & Cade");
  assert.equal(merged[1].title, "Sam & Cade posted a score");
});

test("own-ball rounds, other holes and lines far apart are never joined", () => {
  const two = [row({ cause: "hole_in_one", subject_name: "Sam", source_key: "ace:g1:sam:7" }), row({ cause: "hole_in_one", subject_name: "Cade", source_key: "ace:g1:cade:7" })];
  assert.equal(mergeSharedBall(two, new Set([1])).length, 2, "round 2 was own ball");
  assert.equal(mergeSharedBall([two[0], { ...two[1], source_key: "ace:g1:cade:8" }], new Set([2])).length, 2, "another hole");
  assert.equal(mergeSharedBall([two[0], { ...two[1], created_at: "2027-01-05T18:05:00.000Z" }], new Set([2])).length, 2, "minutes apart");
  assert.equal(mergeSharedBall([two[0], { ...two[1], source_key: "ace:g2:cade:7" }], new Set([2])).length, 2, "another group");
});
