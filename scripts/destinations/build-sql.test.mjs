import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReview, buildSql } from "./build-sql.mjs";

const courses = (prefix) => Array.from({ length: 10 }, (_, i) => ({ rank: i + 1, name: `${prefix} ${i + 1}`, blurb: "Good golf.", courseRef: null }));
const place = (slug, extra = {}) => ({ slug, name: `${slug} Town`, short: slug, region: "NC", lat: 35, lng: -79, radiusMiles: 25,
  photo: { path: `${slug}.webp`, credit: "Photo: Jane Doe, CC BY 4.0", license: "CC BY 4.0", sourceUrl: "https://commons.wikimedia.org/x" }, courses: courses(slug), ...extra });

test("SQL has every place, is re-runnable and escapes apostrophes", () => {
  const sql = buildSql([place("pinehurst"), place("ohare", { name: "O'Hare" })]);
  assert.match(sql, /'pinehurst'/);
  assert.match(sql, /'O''Hare'/);
  // HQ owns places after the first run: re-running only adds places that are new, never overwrites or deletes.
  assert.match(sql, /on conflict \(slug\) do nothing/);
  assert.doesNotMatch(sql, /delete from/);
  assert.match(sql, /where not exists \(select 1 from public\.golf_destination_courses where destination = 'pinehurst'\)/);
  assert.match(buildReview([place("pinehurst")]), /Pinehurst|pinehurst/);
});

test("every place starts On; re-running never switches one back on or off (HQ owns that)", () => {
  const sql = buildSql([place("bandon", { photo: { path: null, credit: null, license: null, sourceUrl: null } })]);
  assert.match(sql, /'bandon'[^;]*true\)/);
  assert.doesNotMatch(sql, /active = excluded\.active/);
});

test("the builder refuses bad data", () => {
  assert.throws(() => buildSql([place("a"), place("a")]), /duplicate/i);
  assert.throws(() => buildSql([place("a", { courses: courses("a").slice(0, 2) })]), /3 to 10 courses/);
  assert.doesNotThrow(() => buildSql([place("a", { courses: courses("a").slice(0, 4) })]));
  assert.throws(() => buildSql([place("a", { courses: courses("a").map((c, i) => i === 0 ? { ...c, rank: 11 } : c) })]), /rank/);
  assert.throws(() => buildSql([place("a", { photo: { path: "a.webp", credit: "Photo: X", license: "CC BY-NC 2.0", sourceUrl: "x" } })]), /license/);
});
