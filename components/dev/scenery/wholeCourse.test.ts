import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { boxesTouch, pictureQueue, type WholeCourseFile } from "./wholeCourse";

test("pictures load nearest-first from where the camera looks", () => {
  const p = (key: string, cx: number, cy: number) => ({ key, box: { cx, cy, side: 400 } });
  const order = pictureQueue([p("square-3", 800, 0), p("square-1", 0, 0), p("square-2", 400, 0)], [390, 10]).map((x) => x.key);
  assert.deepEqual(order, ["square-2", "square-1", "square-3"]);
  assert.deepEqual(pictureQueue([], [0, 0]), []);
});
test("boxesTouch: overlapping and edge-sharing squares touch, far ones do not", () => {
  assert.equal(boxesTouch({ cx: 0, cy: 0, side: 400 }, { cx: 390, cy: 0, side: 400 }), true);
  assert.equal(boxesTouch({ cx: 0, cy: 0, side: 400 }, { cx: 401, cy: 0, side: 400 }), false);
});
test("the built Pete Dye file names only pictures that exist on disk", () => {
  const file = JSON.parse(readFileSync("public/course-3d/pete-dye/course.json", "utf8")) as WholeCourseFile;
  assert.equal(Object.keys(file.pictures).length, 17);
  for (const p of [file.photo, ...Object.values(file.pictures).flatMap((x) => [x.small, x.full])]) assert.ok(existsSync(`public${p}`), p);
  assert.equal(file.scenery.terrain.heights.length, file.scenery.terrain.columns * file.scenery.terrain.rows);
});
