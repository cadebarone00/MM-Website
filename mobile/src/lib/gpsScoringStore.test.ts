import assert from "node:assert/strict";
import { test } from "node:test";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { courseFromSaved, courseIsStale, mergeHoles, queueSave, shotsFromSaved, type PendingSave } from "./gpsScoringStore.ts";

const tee = { lat: 32.9, lng: -96.8 };
const pin = { lat: 32.901, lng: -96.801 };
const hole = (number: number, strokes = 1): HoleShots => ({
  hole: number, tee, pin, ending: "holed",
  shots: Array.from({ length: strokes }, (_, i) => ({ end: { lat: 32.9 + (i + 1) / 10000, lng: -96.8 }, lie: "fairway" as const })),
});
const save = (number: number, strokes = 1): PendingSave => ({ hole: number, shots: hole(number, strokes) });

test("queueSave adds a new hole at the end", () => {
  assert.deepEqual(queueSave([save(1)], save(2)).map((p) => p.hole), [1, 2]);
});

test("queueSave replaces the same hole with the newest, in its first-queued place", () => {
  const next = queueSave([save(3), save(1), save(5)], save(1, 4));
  assert.deepEqual(next.map((p) => p.hole), [3, 1, 5]);
  assert.equal(next[1].shots.shots.length, 4);
});

test("queueSave does not change the list it was given", () => {
  const before = [save(1)];
  queueSave(before, save(1, 3));
  assert.equal(before[0].shots.shots.length, 1);
});

test("mergeHoles: a pending hole beats the server", () => {
  const merged = mergeHoles([hole(1, 2)], [hole(1, 3)], [save(1, 5)]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].shots.length, 5);
});

test("mergeHoles: without a pending save, the server's hole beats the phone's", () => {
  const merged = mergeHoles([hole(1, 2)], [hole(1, 3)], []);
  assert.equal(merged[0].shots.length, 2);
});

test("mergeHoles keeps a hole only the phone has, in hole order", () => {
  const merged = mergeHoles([hole(3)], [hole(1, 2)], [save(2)]);
  assert.deepEqual(merged.map((h) => h.hole), [1, 2, 3]);
  assert.equal(merged[0].shots.length, 2);
});

test("courseIsStale: nothing saved is stale", () => {
  assert.equal(courseIsStale(null, { version: "a" }), true);
});

test("courseIsStale: same version is not stale, a different one is", () => {
  assert.equal(courseIsStale({ version: "a" }, { version: "a" }), false);
  assert.equal(courseIsStale({ version: "a" }, { version: "b" }), true);
});

test("a saved course reads back", () => {
  const course = { ref: "gca:1", name: "Pine Hills", version: "abc", holes: [{ number: 1, par: 4, features: [] }] };
  assert.deepEqual(courseFromSaved(JSON.stringify(course)), course);
});

test("a saved course that fails the shape check reads as null", () => {
  assert.equal(courseFromSaved(null), null);
  assert.equal(courseFromSaved("not json"), null);
  assert.equal(courseFromSaved(JSON.stringify("a string")), null);
  assert.equal(courseFromSaved(JSON.stringify(null)), null);
  assert.equal(courseFromSaved(JSON.stringify({ ref: "gca:1", name: "Pine Hills", version: "abc" })), null);
  assert.equal(courseFromSaved(JSON.stringify({ ref: "gca:1", name: "Pine Hills", version: "abc", holes: "no" })), null);
});

test("saved shots read back; broken holes and pending saves are dropped", () => {
  const text = JSON.stringify({ holes: [hole(1), { hole: 99 }], pending: [save(1), { hole: 2, shots: { nope: true } }] });
  const saved = shotsFromSaved(text);
  assert.deepEqual(saved.holes.map((h) => h.hole), [1]);
  assert.deepEqual(saved.pending.map((p) => p.hole), [1]);
});

test("nothing or junk saved reads as no shots", () => {
  assert.deepEqual(shotsFromSaved(null), { holes: [], pending: [] });
  assert.deepEqual(shotsFromSaved("{"), { holes: [], pending: [] });
  assert.deepEqual(shotsFromSaved(JSON.stringify([1, 2])), { holes: [], pending: [] });
});
