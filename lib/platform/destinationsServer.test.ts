import { test } from "node:test";
import assert from "node:assert/strict";
import { destinationPageWith, tripDestinationWith, type DestinationsDb } from "./destinationsLookup.ts";

const ROW = { slug: "pinehurst", name: "Pinehurst, NC", short: "Pinehurst", lat: 35.1955, lng: -79.4695, radius_miles: 25,
  photo_path: "pinehurst.webp", photo_credit: "Photo: Jane Doe, CC BY 2.0", photo_source_url: "https://commons.wikimedia.org/x" };
const COURSES = [
  { rank: 2, name: "Pine Needles", blurb: "Ross classic.", course_ref: null },
  { rank: 1, name: "Pinehurst No. 2", blurb: "The big one.", course_ref: "gca:1" },
];
const fakeDb = (over: Partial<DestinationsDb> = {}): DestinationsDb => ({
  tripSpot: async () => ({ lat: 35.174, lng: -79.392 }), // Southern Pines
  circles: async () => [ROW],
  bySlug: async (slug) => (slug === "pinehurst" ? ROW : null),
  courses: async () => COURSES,
  cover: async () => null,
  ...over,
});
const BASE = "https://db.example";

test("a trip in Southern Pines gets the Pinehurst snapshot, courses in rank order", async () => {
  const d = await tripDestinationWith(fakeDb(), "trip-1", BASE);
  assert.equal(d?.slug, "pinehurst");
  assert.deepEqual(d?.courses, ["Pinehurst No. 2", "Pine Needles"]);
  assert.equal(d?.photoUrl, "https://db.example/storage/v1/object/public/destination-photos/pinehurst.webp");
  assert.equal(d?.credit, "Photo: Jane Doe, CC BY 2.0");
});

test("no map spot, or nowhere near, = no snapshot", async () => {
  assert.equal(await tripDestinationWith(fakeDb({ tripSpot: async () => null }), "t", BASE), null);
  assert.equal(await tripDestinationWith(fakeDb({ tripSpot: async () => ({ lat: 40, lng: -100 }) }), "t", BASE), null);
});

test("tables not created yet (owner hasn't run the SQL) = no snapshot, never an error", async () => {
  const missing = Object.assign(new Error("relation does not exist"), { code: "42P01" });
  assert.equal(await tripDestinationWith(fakeDb({ circles: async () => { throw missing; } }), "t", BASE), null);
  assert.equal(await destinationPageWith(fakeDb({ bySlug: async () => { throw missing; } }), "pinehurst", BASE), null);
});

test("no photo saved = no snapshot (a place shows only with a photo, Locations library 2026-12-17)", async () => {
  assert.equal(await tripDestinationWith(fakeDb({ circles: async () => [{ ...ROW, photo_path: null }] }), "t", BASE), null);
});

test("Destination page: full list with blurbs and course links; unknown slug = null", async () => {
  const page = await destinationPageWith(fakeDb(), "pinehurst", BASE);
  assert.deepEqual(page?.list.map((r) => [r.rank, r.courseRef]), [[1, "gca:1"], [2, null]]);
  assert.equal(page?.sourceUrl, "https://commons.wikimedia.org/x");
  assert.equal(await destinationPageWith(fakeDb(), "nowhere", BASE), null);
});

test("the library's cover photo wins over the old photo; no photo at all = no snapshot", async () => {
  const cover = { path: "pinehurst/abc.webp", credit: "Photo: Balata", source_url: null };
  const d = await tripDestinationWith(fakeDb({ cover: async () => cover }), "t", BASE);
  assert.equal(d?.photoUrl, "https://db.example/storage/v1/object/public/destination-photos/pinehurst/abc.webp");
  assert.equal(d?.credit, "Photo: Balata");
  const none = fakeDb({ circles: async () => [{ ...ROW, photo_path: null, photo_credit: null }] });
  assert.equal(await tripDestinationWith(none, "t", BASE), null);
});
