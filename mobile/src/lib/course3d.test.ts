import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { course3dFolder, course3dPath, viewer3dMessage } from "./course3d.ts";

const PETE_DYE = "maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834";

test("Pete Dye has 3D holes in the website's real list; other courses don't", () => {
  const list = JSON.parse(readFileSync(join(import.meta.dirname, "../../../public/course-3d/courses.json"), "utf8"));
  assert.equal(course3dFolder(list, PETE_DYE), "pete-dye");
  for (const ref of ["maroon:ef49613b-6315-403c-8eee-70cf1b4bea9e", "h613kxkx", "", "constructor"]) assert.equal(course3dFolder(list, ref), null, ref);
});

test("a broken list or folder name never opens anything", () => {
  for (const list of [null, "x", [], {}, { a: 1 }, { a: "../admin" }, { a: "x?y" }]) assert.equal(course3dFolder(list, "maroon:a"), null);
  assert.equal(course3dPath("pete-dye"), "/course-3d/viewer.html?course=pete-dye&hole=1");
});

test("only the viewer's own messages count", () => {
  assert.deepEqual(viewer3dMessage('{"state":"ready","hole":3}'), { state: "ready", hole: 3 });
  for (const text of ["", "hi", "null", "{}", '{"state":"other","hole":1}', '{"state":"ready"}']) assert.equal(viewer3dMessage(text), null, text);
});
