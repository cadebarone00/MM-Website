import { test } from "node:test";
import { strict as assert } from "node:assert";
import { openAppPath } from "./openAppLink.ts";

test("the Open Balata link lands on Play", () => {
  assert.equal(openAppPath("https://www.balatagolfapp.com/website/open"), "/");
  assert.equal(openAppPath("https://balatagolfapp.com/website/open/"), "/");
  assert.equal(openAppPath("/website/open?utm=email"), "/");
});

test("other links are left alone", () => {
  assert.equal(openAppPath("https://www.balatagolfapp.com/website"), null);
  assert.equal(openAppPath("https://evil.example.com/website/open"), null);
  assert.equal(openAppPath("/golf-trips/join/abc"), null);
});
