import { test } from "node:test";
import assert from "node:assert/strict";
import { appealFromBody, appealHeading } from "./roundAppeals.ts";

test("appeal body: every hole 1–20 for a hole-by-hole round, else a total 18–200", () => {
  assert.deepEqual(appealFromBody({ total: 84 }, null), { total: 84, holes: null });
  assert.equal(appealFromBody({ total: 17 }, null), null);
  assert.equal(appealFromBody({ total: 84.5 }, null), null);
  const holes = Array.from({ length: 18 }, () => 5);
  assert.deepEqual(appealFromBody({ holes }, 18), { total: null, holes });
  assert.equal(appealFromBody({ holes: holes.slice(0, 17) }, 18), null, "every hole");
  assert.equal(appealFromBody({ holes: [...holes.slice(0, 17), 0] }, 18), null, "1 to 20");
  assert.equal(appealFromBody({ holes: holes.slice(0, 9) }, 18), null, "must match the round");
  assert.equal(appealFromBody(null, 18), null);
});

test("appeal heading: round, course, date", () => {
  assert.equal(appealHeading({ roundNumber: 2, course: "Pine Ridge GC", date: "2024-05-16" }), "Round 2 · Pine Ridge GC · May 16, 2024");
});

test("a scorekeeper's round has no round number in its heading", () => {
  assert.equal(appealHeading({ roundNumber: 1, course: "Pine Ridge Golf Club", date: "2026-12-30", scored: true }), "Pine Ridge GC, Dec 30, 2026");
});
