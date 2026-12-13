import { test } from "node:test";
import { strict as assert } from "node:assert";
import { validatePlayCompetitions } from "../../../lib/platform/playCompetitions.ts";

const individual = { side: "individual", format: "own_ball", scoring: "stroke" };
const partners = { side: "partners", format: "own_ball", scoring: "match" };
const shared = { side: "partners", format: "scramble", scoring: "stroke" };

test("allows up to three competitions using the same playing format", () => {
  assert.equal(validatePlayCompetitions([]), true);
  assert.equal(validatePlayCompetitions([individual, partners, individual]), true);
  assert.equal(validatePlayCompetitions([individual, partners, individual, partners]), false);
  assert.equal(validatePlayCompetitions([individual, shared]), false);
  assert.equal(validatePlayCompetitions([shared, { ...shared, format: "chapman" }]), false);
  assert.equal(validatePlayCompetitions([shared, { ...shared, scoring: "match" }]), true);
});

test("rejects malformed and unsupported individual format combinations", () => {
  assert.equal(validatePlayCompetitions(null), false);
  assert.equal(validatePlayCompetitions([{ ...individual, format: "scramble" }]), false);
  assert.equal(validatePlayCompetitions([{ ...individual, scoring: "other" }]), false);
});
