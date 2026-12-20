import assert from "node:assert/strict";
import test from "node:test";
import { gpsScoringReadiness, type HoleView } from "./courseView";
import type { CourseMapFeature, MapFeatureKind, Position } from "./features";

// Small hand-built holes: hole n sits 0.01 degrees east of hole n-1. Tee box at its south end, green at its north end.
const square = (lng: number, lat: number, size = 0.0002): Position[] =>
  [[lng, lat], [lng + size, lat], [lng + size, lat + size], [lng, lat + size], [lng, lat]];
const west = (n: number) => -121.9 + n * 0.01;
const shape = (n: number, kind: MapFeatureKind): CourseMapFeature => {
  const id = `${kind}:${n}`;
  if (kind === "hole_line") return { id, kind, source: "auto", holes: [n], geometry: { type: "LineString", coordinates: [[west(n), 36.5], [west(n), 36.504]] } };
  if (kind === "green") return { id, kind, source: "balata", holes: [n], geometry: { type: "Polygon", coordinates: [square(west(n), 36.504)] } };
  if (kind === "fairway") return { id, kind, source: "balata", holes: [n], geometry: { type: "Polygon", coordinates: [square(west(n), 36.502, 0.001)] } };
  return { id, kind, source: "balata", holes: [n], geometry: { type: "Polygon", coordinates: [square(west(n), 36.5)] } };
};
const ALL: MapFeatureKind[] = ["tee", "green", "hole_line", "fairway"];
const hole = (number: number, par: number, kinds: MapFeatureKind[] = ALL, extra: CourseMapFeature[] = []): HoleView =>
  ({ number, par, tees: [], features: [...kinds.map((kind) => shape(number, kind)), ...extra], checklist: [], gpsReady: kinds.includes("tee") && kinds.includes("green") });
/** Par 4s, with every third hole a par 3. */
const parOf = (n: number) => (n % 3 === 0 ? 3 : 4);
const course = (change: (n: number) => HoleView | null = () => null, extra: CourseMapFeature[] = []) =>
  ({ holes: Array.from({ length: 18 }, (_, i) => change(i + 1) ?? hole(i + 1, parOf(i + 1), ALL, extra)) });
const boundary = (id: string, from: number, to: number): CourseMapFeature => ({
  id, kind: "course_boundary", source: "balata", holes: [],
  geometry: { type: "Polygon", coordinates: [[[west(from) - 0.001, 36.49], [west(to) + 0.001, 36.49], [west(to) + 0.001, 36.51], [west(from) - 0.001, 36.51], [west(from) - 0.001, 36.49]]] },
});
const BOUNDARY_PROBLEM = "The course boundary doesn't cover every hole. Finish it or remove it.";

test("a fully drawn course can be turned on", () => {
  // Par 3s have no fairway: still fine.
  const view = course((n) => (parOf(n) === 3 ? hole(n, 3, ["tee", "green", "hole_line"]) : null));
  assert.deepEqual(gpsScoringReadiness(view), { canTurnOn: true, problems: [], boundaryProblem: null });
});

test("a par 4 with no fairway is a problem; a par 3 with no fairway is not", () => {
  const view = course((n) => (n === 4 ? hole(4, 4, ["tee", "green", "hole_line"]) : n === 3 ? hole(3, 3, ["tee", "green", "hole_line"]) : null));
  assert.deepEqual(gpsScoringReadiness(view), { canTurnOn: false, problems: [{ hole: 4, missing: ["fairway"] }], boundaryProblem: null });
});

test("missing tee and green are listed together", () => {
  const view = course((n) => (n === 7 ? hole(7, 4, ["hole_line", "fairway"]) : null));
  assert.deepEqual(gpsScoringReadiness(view), { canTurnOn: false, problems: [{ hole: 7, missing: ["tee", "green"] }], boundaryProblem: null });
});

test("no boundary at all is fine", () => {
  assert.equal(gpsScoringReadiness(course()).boundaryProblem, null);
  assert.equal(gpsScoringReadiness(course()).canTurnOn, true);
});

test("a boundary that covers every hole is fine", () => {
  const result = gpsScoringReadiness(course(() => null, [boundary("all", 1, 18)]));
  assert.deepEqual(result, { canTurnOn: true, problems: [], boundaryProblem: null });
  // Two boundaries that together cover every hole are fine too.
  assert.equal(gpsScoringReadiness(course(() => null, [boundary("front", 1, 9), boundary("back", 10, 18)])).canTurnOn, true);
});

test("a boundary that leaves a hole outside blocks it", () => {
  const result = gpsScoringReadiness(course(() => null, [boundary("front", 1, 9)]));
  assert.deepEqual(result, { canTurnOn: false, problems: [], boundaryProblem: BOUNDARY_PROBLEM });
});
