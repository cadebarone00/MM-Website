import { test } from "node:test";
import assert from "node:assert/strict";
import { mapsUrl } from "./mapsUrl.ts";

test("iPhone opens Apple Maps with the place searched", () => {
  assert.equal(mapsUrl("Scottsdale, AZ", "ios"), "https://maps.apple.com/?q=Scottsdale%2C%20AZ");
});

test("Android opens the maps picker", () => {
  assert.equal(mapsUrl(" Pebble Beach ", "android"), "geo:0,0?q=Pebble%20Beach");
});
