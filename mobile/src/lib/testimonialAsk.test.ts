import { test } from "node:test";
import { strict as assert } from "node:assert";
import { MILESTONE_IDS } from "@/lib/testimonials/testimonialAsk";
import { MILESTONES, milestoneCopy, testimonialProblem } from "./testimonialAsk.ts";

test("every milestone has words for the push", () => {
  assert.equal(MILESTONES.length, 5);
  for (const m of MILESTONES) for (const text of [m.headline, m.gold, m.trigger, milestoneCopy(m.id).pushTitle, milestoneCopy(m.id).pushBody]) assert.ok(text.length > 0);
  assert.equal(new Set(MILESTONES.map((m) => m.id)).size, MILESTONES.length);
  assert.equal(milestoneCopy("firstTrip").label, "First trip");
});

test("the form needs a real quote, a name and the permission tick", () => {
  const ok = { quote: "Balata made our trip so easy.", name: "Cade Barone", anonymous: false, permission: true };
  assert.equal(testimonialProblem(ok), null);
  assert.match(testimonialProblem({ ...ok, quote: "short" })!, /at least/);
  assert.match(testimonialProblem({ ...ok, quote: "x".repeat(501) })!, /under/);
  assert.match(testimonialProblem({ ...ok, name: " " })!, /name/);
  assert.equal(testimonialProblem({ ...ok, name: " ", anonymous: true }), null);
  assert.match(testimonialProblem({ ...ok, permission: false })!, /Tick/);
});

test("the app and the server agree on the milestone ids", () => {
  assert.deepEqual(MILESTONES.map((m) => m.id).sort(), [...MILESTONE_IDS].sort());
});
