import assert from "node:assert/strict";
import test from "node:test";
import { defaultMarkerSpots, markerCourseLocation, markerFromRow, markerTooFar, markersForHole, parseMarkerInput, type HoleMarker, type MarkerKind, type MarkerRow } from "./markers";
import { distanceMeters } from "../distance";
import { HOLE, GREEN, at, rect } from "./fixtures";

test("accepts a real marker", () => assert.deepEqual(parseMarkerInput({ hole: 2, kind: "pin", lat: 33.8, lng: -116.4 }), { hole: 2, kind: "pin", point: { lat: 33.8, lng: -116.4 } }));
test("refuses bad markers", () => {
  for (const raw of [null, {}, { hole: 0, kind: "pin", lat: 1, lng: 1 }, { hole: 19, kind: "pin", lat: 1, lng: 1 }, { hole: 2.5, kind: "pin", lat: 1, lng: 1 },
    { hole: 2, kind: "flag", lat: 1, lng: 1 }, { hole: 2, kind: "pin", lat: NaN, lng: 1 }, { hole: 2, kind: "pin", lat: 91, lng: 1 },
    { hole: 2, kind: "pin", lat: 1, lng: 181 }, { hole: 2, kind: "pin", lat: 0, lng: 0 }, { hole: 2, kind: "pin", lat: "33.8", lng: -116.4 }])
    assert.equal(parseMarkerInput(raw), null);
});
test("too far from the course", () => {
  const course = { lat: 33.8, lng: -116.4 };
  assert.equal(markerTooFar({ lat: 33.81, lng: -116.41 }, course), false);
  assert.equal(markerTooFar({ lat: -116.4, lng: 33.8 }, course), true); // lat and lng swapped
  assert.equal(markerTooFar({ lat: 40, lng: -74 }, course), true);
  assert.equal(markerTooFar({ lat: 40, lng: -74 }, null), false);
});
test("a player's own marker beats the shared one, per kind", () => {
  const m = (id: string, hole: number, kind: MarkerKind, shared: boolean): HoleMarker => ({ id, hole, kind, shared, point: { lat: 1, lng: 1 }, setBy: { profileId: "p", name: "Cam" }, setAt: "2027-01-06T16:00:00Z", revision: 1 });
  const got = markersForHole([m("a", 2, "pin", true), m("b", 2, "pin", false), m("c", 2, "tee", true), m("d", 3, "tee", true)], 2);
  assert.equal(got.pin?.id, "b"); assert.equal(got.tee?.id, "c");
  assert.deepEqual(markersForHole([], 2), { tee: null, pin: null });
});
test("default spots are the middle of the tee box and the green", () => {
  const spots = defaultMarkerSpots(HOLE);
  assert.ok(spots.pin && distanceMeters(spots.pin, at(350, 0)) < 1);
  assert.ok(spots.tee && distanceMeters(spots.tee, at(5, 5)) < 15);
  assert.deepEqual(defaultMarkerSpots([]), { tee: null, pin: null });
});
test("the course location for the distance check: the view's own, else hole 1's green middle, else its tee middle, else none", () => {
  const pinned = { lat: 35.1, lng: -79.4 };
  assert.deepEqual(markerCourseLocation({ location: pinned, holes: [{ features: HOLE }] }), pinned);
  const green = markerCourseLocation({ location: null, holes: [{ features: HOLE }, { features: [] }] });
  assert.ok(green && distanceMeters(green, at(350, 0)) < 1);
  const tee = markerCourseLocation({ location: null, holes: [{ features: [rect("tee", -10, 10, -10, 10)] }] });
  assert.ok(tee && distanceMeters(tee, at(0, 0)) < 15);
  assert.equal(markerCourseLocation({ location: null, holes: [{ features: [] }, { features: [GREEN] }] }), null);
  assert.equal(markerCourseLocation({ location: null, holes: [] }), null);
});
test("a saved row becomes a marker; a missing or empty name reads Someone", () => {
  const row: MarkerRow = { id: "m1", hole: 4, kind: "pin", lat: 33.8, lng: -116.4, owner_profile_id: null, set_by: "p1", set_by_name: "Alex", set_at: "2027-01-06T16:00:00Z", revision: 2 };
  assert.deepEqual(markerFromRow(row), { id: "m1", hole: 4, kind: "pin", point: { lat: 33.8, lng: -116.4 }, shared: true, setBy: { profileId: "p1", name: "Alex" }, setAt: "2027-01-06T16:00:00Z", revision: 2 });
  assert.equal(markerFromRow({ ...row, owner_profile_id: "p1" }).shared, false);
  for (const name of [null, "", "   "]) assert.equal(markerFromRow({ ...row, set_by_name: name }).setBy.name, "Someone");
});
