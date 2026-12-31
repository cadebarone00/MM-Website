import assert from "node:assert/strict";
import test from "node:test";
import { COURSES, courseFromArgs } from "./courses";
import { shapesFromExport, type HqExport } from "./exportShapes";

const shape = (id: string, kind: string, holes = [1]) => ({ id, kind, holes, drawnBy: "someone", drawnAt: "2026-12-18", geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] } });
const hq = (...features: ReturnType<typeof shape>[]): HqExport => ({ course: { id: "x", holes: [{ number: 1, features }] } });

test("an HQ export becomes shapes with no user ids, dates or hand-placed trees", () => {
  const out = shapesFromExport(hq(shape("a", "tee"), shape("b", "green"), shape("c", "hole_line"), shape("d", "tree"), shape("a", "tee")));
  assert.deepEqual(out.features.map((f) => f.properties), [{ kind: "tee", holes: [1] }, { kind: "green", holes: [1] }, { kind: "hole_line", holes: [1] }]);
  assert.doesNotMatch(JSON.stringify(out), /drawn|someone|2026/);
});

test("a hole with something missing stops, and says which", () => {
  assert.throws(() => shapesFromExport(hq(shape("a", "tee"), shape("c", "hole_line"))), /Hole 1 has no green/);
});

test("the course comes from --course, Pete Dye when left out, and a wrong name stops", () => {
  assert.equal(courseFromArgs(["4", "9"]).course.name, "pete-dye");
  assert.deepEqual(courseFromArgs(["--course=arnold-palmer", "4"]), { course: COURSES[1], rest: ["4"] });
  assert.throws(() => courseFromArgs(["--course=nope"]), /No course named/);
});
