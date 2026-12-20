import assert from "node:assert/strict";
import { test } from "node:test";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import type { GpsScoringCourse } from "@/lib/platform/golfGps/courseMap/gpsScoringCourse";
import { courseAfterFetch, courseFromSaved, courseIsStale, draftsFromSaved, gpsRequestPlan, mergeHoles, rememberNotReady, queueSave, readDraftsFrom, readRoundShotsFrom, shotsFromSaved, withDraft, withoutDraft, type PendingSave } from "./gpsScoringStore.ts";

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

const savedCourse: GpsScoringCourse = { ref: "gca:1", name: "Pine Hills", version: "v1", holes: [] };
const newCourse: GpsScoringCourse = { ...savedCourse, version: "v2" };

test("courseAfterFetch: 200 with the same version uses it and doesn't save", () => {
  assert.deepEqual(courseAfterFetch(savedCourse, { status: 200, course: { ...savedCourse } }), { use: savedCourse, save: false, off: false });
});

test("courseAfterFetch: 200 with a new version replaces the saved one and saves it", () => {
  assert.deepEqual(courseAfterFetch(savedCourse, { status: 200, course: newCourse }), { use: newCourse, save: true, off: false });
  assert.deepEqual(courseAfterFetch(null, { status: 200, course: newCourse }), { use: newCourse, save: true, off: false });
});

test("courseAfterFetch: 401 and 409 switch off, even with a saved course", () => {
  for (const status of [401, 409]) {
    assert.deepEqual(courseAfterFetch(savedCourse, { status, course: null }), { use: null, save: false, off: true });
    assert.deepEqual(courseAfterFetch(null, { status, course: null }), { use: null, save: false, off: true });
  }
});

test("courseAfterFetch: 404, 500 and no connection keep the saved course", () => {
  for (const status of [404, 500, 503, 0]) {
    assert.deepEqual(courseAfterFetch(savedCourse, { status, course: null }), { use: savedCourse, save: false, off: false });
  }
});

test("courseAfterFetch: 404, 500 and no connection with nothing saved are off", () => {
  for (const status of [404, 500, 0]) {
    assert.deepEqual(courseAfterFetch(null, { status, course: null }), { use: null, save: false, off: true });
  }
});

test("readRoundShotsFrom: a failed read is null, not empty", async () => {
  const broken = { getItem: async () => { throw new Error("disk"); } };
  assert.equal(await readRoundShotsFrom(broken, "r1"), null);
});

test("readRoundShotsFrom: nothing saved is empty; saved shots read back under the round's key", async () => {
  const keys: string[] = [];
  const empty = { getItem: async (key: string) => { keys.push(key); return null; } };
  assert.deepEqual(await readRoundShotsFrom(empty, "r1"), { holes: [], pending: [] });
  assert.deepEqual(keys, ["balata-gps-shots:r1"]);
  const full = { getItem: async () => JSON.stringify({ holes: [hole(2)], pending: [save(2)] }) };
  const read = await readRoundShotsFrom(full, "r1");
  assert.deepEqual(read?.holes.map((h) => h.hole), [2]);
  assert.deepEqual(read?.pending.map((p) => p.hole), [2]);
});

test("drafts read back by hole; broken ones and ones filed under the wrong hole are dropped", () => {
  const text = JSON.stringify({ 3: hole(3, 2), 4: { hole: 4, junk: true }, 5: hole(6) });
  const drafts = draftsFromSaved(text);
  assert.deepEqual(Object.keys(drafts), ["3"]);
  assert.equal(drafts[3].shots.length, 2);
});

test("nothing or junk saved reads as no drafts", () => {
  assert.deepEqual(draftsFromSaved(null), {});
  assert.deepEqual(draftsFromSaved("not json"), {});
  assert.deepEqual(draftsFromSaved(JSON.stringify([hole(1)])), {});
});

test("withDraft sets or replaces a hole's draft; withoutDraft removes it; neither changes its input", () => {
  const start = { 2: hole(2) };
  const added = withDraft(start, hole(3, 2));
  assert.deepEqual(Object.keys(added), ["2", "3"]);
  const replaced = withDraft(added, hole(3, 4));
  assert.equal(replaced[3].shots.length, 4);
  const removed = withoutDraft(replaced, 2);
  assert.deepEqual(Object.keys(removed), ["3"]);
  assert.deepEqual(Object.keys(start), ["2"]);
  assert.equal(added[3].shots.length, 2);
});

test("readDraftsFrom: a failed read is no drafts; saved drafts read back under the round's key", async () => {
  const broken = { getItem: async () => { throw new Error("disk"); } };
  assert.deepEqual(await readDraftsFrom(broken, "r1"), {});
  const keys: string[] = [];
  const full = { getItem: async (key: string) => { keys.push(key); return JSON.stringify({ 7: hole(7) }); } };
  assert.deepEqual(Object.keys(await readDraftsFrom(full, "r1")), ["7"]);
  assert.deepEqual(keys, ["balata-gps-drafts:r1"]);
});

test("gpsRequestPlan: a saved course asks for the course and the round's markers and shots at once", () => {
  assert.deepEqual(gpsRequestPlan({ hasSavedCourse: true, knownNotReady: false }), { fetchCourse: true, fetchRoundNow: true });
});

test("gpsRequestPlan: no saved course asks only for the course (round data waits for a ready answer)", () => {
  assert.deepEqual(gpsRequestPlan({ hasSavedCourse: false, knownNotReady: false }), { fetchCourse: true, fetchRoundNow: false });
});

test("gpsRequestPlan: a course already answered not-ready this session asks for nothing", () => {
  assert.deepEqual(gpsRequestPlan({ hasSavedCourse: false, knownNotReady: true }), { fetchCourse: false, fetchRoundNow: false });
  assert.deepEqual(gpsRequestPlan({ hasSavedCourse: true, knownNotReady: true }), { fetchCourse: false, fetchRoundNow: false });
});

test("rememberNotReady: 409 always; 404 only with nothing saved on the phone", () => {
  assert.equal(rememberNotReady(409, false), true);
  assert.equal(rememberNotReady(409, true), true);
  assert.equal(rememberNotReady(404, false), true, "a course the library doesn't know");
  assert.equal(rememberNotReady(404, true), false, "a saved course keeps being used and asked about");
});

test("rememberNotReady: a good answer, signed out, a server error or no connection are never remembered", () => {
  for (const status of [200, 401, 500, 0]) {
    assert.equal(rememberNotReady(status, false), false, String(status));
    assert.equal(rememberNotReady(status, true), false, String(status));
  }
});
