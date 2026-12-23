import { test } from "node:test";
import assert from "node:assert/strict";
import { FAVORITES_MAX, readFavorites, toggleFavorite } from "./courseFavoritesList.ts";

const course = (id: string) => ({ id, ref: id, name: `Course ${id}`, city: "Palm Desert", state: "CA", par: 72 });

test("toggleFavorite adds a new course to the front", () => {
  assert.deepEqual(toggleFavorite([course("a")], course("b")).map((c) => c.id), ["b", "a"]);
});

test("toggleFavorite takes out a course that is already a favorite", () => {
  assert.deepEqual(toggleFavorite([course("a"), course("b")], course("a")).map((c) => c.id), ["b"]);
});

test("toggleFavorite keeps at most FAVORITES_MAX", () => {
  const full = Array.from({ length: FAVORITES_MAX }, (_, i) => course(String(i)));
  const next = toggleFavorite(full, course("new"));
  assert.equal(next.length, FAVORITES_MAX);
  assert.equal(next[0].id, "new");
});

test("readFavorites: bad or missing data is an empty list", () => {
  assert.deepEqual(readFavorites(null), []);
  assert.deepEqual(readFavorites("not json"), []);
  assert.deepEqual(readFavorites("{}"), []);
});

test("readFavorites drops broken entries", () => {
  assert.deepEqual(readFavorites(JSON.stringify([course("a"), { id: 1 }, null])).map((c) => c.id), ["a"]);
});
