import { test } from "node:test";
import assert from "node:assert/strict";
import { commentMoment, commentsAtStop, graphPoints, holeMarkers, lineSegments, momentTag, scrubStops, stopLabel, type GraphHole, type Stop } from "./roundCommentMoments.ts";

const h = (hole: number, par: number, strokes: number | null): GraphHole => ({ hole, par, strokes });
/** 18 par-4 holes, 1–18, the first `n` scored 4. */
const front = (n: number) => Array.from({ length: 18 }, (_, i) => h(i + 1, 4, i < n ? 4 : null));

test("starting the round is hole 1", () => assert.deepEqual(commentMoment({ holes: front(0), status: "live" }), { phase: "round", hole: 1 }));
test("hole 3 entered, then a comment, is hole 4", () => assert.deepEqual(commentMoment({ holes: front(3), status: "live" }), { phase: "round", hole: 4 }));
test("a round starting on 10 tags 10 first, and 1 after 18", () => {
  const order = [10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const holes = (n: number) => order.map((hole, i) => h(hole, 4, i < n ? 4 : null));
  assert.equal(commentMoment({ holes: holes(0), status: "live" }).hole, 10);
  assert.equal(commentMoment({ holes: holes(9), status: "live" }).hole, 1);
});
test("a picked-up hole does not freeze the tag", () => {
  const holes = front(7); holes[4] = h(5, 4, null);
  assert.deepEqual(commentMoment({ holes, status: "live" }), { phase: "round", hole: 8 });
});
test("last hole scored, final, or saved = post", () => {
  assert.equal(commentMoment({ holes: front(18), status: "live" }).phase, "post");
  assert.equal(commentMoment({ holes: front(5), status: "final" }).phase, "post");
  assert.deepEqual(commentMoment(null), { phase: "post", hole: null });
});
test("tags", () => {
  assert.equal(momentTag({ phase: "pre" }), "PRE"); assert.equal(momentTag({ phase: "round", hole: 4 }), "H4");
  assert.equal(momentTag({ phase: "post" }), "POST"); assert.equal(momentTag({}), null); assert.equal(momentTag({ phase: null }), null);
});
test("points run the score to par and skip unscored holes", () => {
  const holes = [h(1, 4, 3), h(2, 4, null), h(3, 4, 6), h(4, 3, 3)];
  assert.deepEqual(graphPoints(holes), [{ index: 0, hole: 1, toPar: -1 }, { index: 2, hole: 3, toPar: 1 }, { index: 3, hole: 4, toPar: 1 }]);
});
test("the line changes color where it crosses even", () => {
  const segs = lineSegments(graphPoints([h(1, 4, 3), h(2, 4, 6), h(3, 4, 4), h(4, 4, 3), h(5, 4, 4)])); // -1, +1, +1, E, E
  assert.deepEqual(segs.map((s) => s.tone), ["under", "under", "over", "over", "over", "even"]);
  assert.deepEqual([segs[1].x2, segs[1].y2], [0.5, 0]); // crossing between index 0 (-1) and 1 (+1)
});
test("stops: holes played plus the one being played; post only when final or commented", () => {
  assert.deepEqual(scrubStops(front(3), [], false).map((s) => s.kind === "hole" ? s.hole : s.kind), [1, 2, 3, 4]);
  assert.deepEqual(scrubStops(front(18), [], true).at(-1), { kind: "post" });
  assert.equal(scrubStops(front(18), [{ phase: "post" }], false).at(-1)?.kind, "post");
  assert.equal(scrubStops(front(3), [{ phase: "pre" }], false)[0].kind, "pre");
  assert.equal(scrubStops(front(0), [], false).length, 1);
});
test("dragging to a hole shows everything through it; old comments never", () => {
  const cs = [{ id: "p", phase: "pre" as const }, { id: "old" }, { id: "a", phase: "round" as const, hole: 3 }, { id: "b", phase: "round" as const, hole: 7 }, { id: "z", phase: "post" as const }];
  const holes = front(18); const ids = (s: Stop) => commentsAtStop(cs, s, holes).map((c) => c.id);
  assert.deepEqual(ids({ kind: "pre" }), ["p"]);
  assert.deepEqual(ids({ kind: "hole", hole: 3, index: 2 }), ["p", "a"]);
  assert.deepEqual(ids({ kind: "hole", hole: 7, index: 6 }), ["p", "a", "b"]);
  assert.deepEqual(ids({ kind: "post" }), ["p", "a", "b", "z"]);
});
test("play order decides 'through', not the hole number", () => {
  const order = [10, 11, 12, 1, 2].map((n) => h(n, 4, 4));
  const cs = [{ id: "ten", phase: "round" as const, hole: 10 }, { id: "one", phase: "round" as const, hole: 1 }];
  assert.deepEqual(commentsAtStop(cs, { kind: "hole", hole: 12, index: 2 }, order).map((c) => c.id), ["ten"]);
});
test("markers: one per commented hole, newest commenter, count", () => {
  const cs = [{ id: "a", phase: "round" as const, hole: 3 }, { id: "b", phase: "round" as const, hole: 3 }, { id: "o" }];
  const m = holeMarkers(cs, front(5));
  assert.equal(m.length, 1); assert.equal(m[0].index, 2); assert.equal(m[0].count, 2); assert.equal(m[0].newest.id, "b");
});
test("labels", () => {
  assert.equal(stopLabel({ kind: "hole", hole: 7, index: 6 }), "Hole 7"); assert.equal(stopLabel({ kind: "pre" }), "Pre-round"); assert.equal(stopLabel({ kind: "post" }), "Post-round");
});
