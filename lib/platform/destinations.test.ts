import { test } from "node:test";
import assert from "node:assert/strict";
import { destinationFromJson, destinationPageFromJson, milesBetween, pickDestination } from "./destinations.ts";

const PINEHURST = { slug: "pinehurst", lat: 35.1955, lng: -79.4695, radiusMiles: 25 };
const SOUTHERN_PINES = { lat: 35.174, lng: -79.392 };

test("miles between Pinehurst and Southern Pines is about 4.6", () => {
  const miles = milesBetween(PINEHURST, SOUTHERN_PINES);
  assert.ok(Math.abs(miles - 4.6) < 0.3, String(miles));
});

test("a trip in Southern Pines gets Pinehurst; far away or no spot gets nothing", () => {
  assert.equal(pickDestination([PINEHURST], SOUTHERN_PINES)?.slug, "pinehurst");
  assert.equal(pickDestination([PINEHURST], { lat: 36.06, lng: -79.79 }), null); // Greensboro, ~60 mi
  assert.equal(pickDestination([PINEHURST], null), null);
  assert.equal(pickDestination([], SOUTHERN_PINES), null);
});

test("inside two circles: the closer center wins; a tie goes to the smaller circle", () => {
  const near = { slug: "near", lat: 35.18, lng: -79.4, radiusMiles: 30 };
  assert.equal(pickDestination([PINEHURST, near], SOUTHERN_PINES)?.slug, "near");
  const big = { slug: "big", lat: 35.0, lng: -79.0, radiusMiles: 50 };
  const small = { slug: "small", lat: 35.0, lng: -79.0, radiusMiles: 20 };
  assert.equal(pickDestination([big, small], { lat: 35.0, lng: -79.0 })?.slug, "small");
});

test("a spot exactly on the edge counts as inside", () => {
  const miles = milesBetween(PINEHURST, SOUTHERN_PINES);
  assert.equal(pickDestination([{ ...PINEHURST, radiusMiles: miles }], SOUTHERN_PINES)?.slug, "pinehurst");
});

const VALID = { slug: "pinehurst", name: "Pinehurst, NC", short: "Pinehurst", photoUrl: "https://x/p.webp", credit: "Photo: Jane Doe, CC BY 4.0", courses: ["Pinehurst No. 2"] };

test("reading the snapshot: old server (missing) = null, empty photo = no photo, junk courses dropped", () => {
  assert.equal(destinationFromJson(undefined), null);
  assert.equal(destinationFromJson(null), null);
  assert.equal(destinationFromJson({ ...VALID, credit: "" }), null);
  assert.equal(destinationFromJson({ ...VALID, photoUrl: "" })?.photoUrl, null);
  assert.deepEqual(destinationFromJson({ ...VALID, courses: ["A", 3, "B"] })?.courses, ["A", "B"]);
  assert.deepEqual(destinationFromJson(VALID), VALID);
});

test("reading the Destination page: list in rank order, junk rows dropped", () => {
  const page = destinationPageFromJson({ ...VALID, sourceUrl: "", list: [
    { rank: 2, name: "Pine Needles", blurb: "Classic Ross.", courseRef: null },
    { rank: 1, name: "Pinehurst No. 2", blurb: "The big one.", courseRef: "gca:123" },
    { rank: "x", name: "Bad" },
  ] });
  assert.equal(page?.sourceUrl, null);
  assert.deepEqual(page?.list.map((r) => r.rank), [1, 2]);
  assert.equal(page?.list[0].courseRef, "gca:123");
  assert.equal(destinationPageFromJson({ slug: "x" }), null);
});
