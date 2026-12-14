import test from "node:test";
import assert from "node:assert/strict";
import { scorePressMatch } from "./pressMatch";

test("a press replaces the first point with the stroke margin on a win", () => {
  const r = scorePressMatch([{ a: [4], b: [6], press: true }, { a: [4], b: [5], press: false }], 9);
  assert.deepEqual([r.a, r.b], [3, 0]);
});
test("a tied next hole makes the pressed hole worth zero", () => {
  const r = scorePressMatch([{ a: [4], b: [6], press: true }, { a: [4], b: [4], press: false }], 9);
  assert.deepEqual([r.a, r.b], [0, 0]);
});
test("the opponent claims both holes and can press their own win", () => {
  const r = scorePressMatch([{ a: [4], b: [6], press: true }, { a: [7], b: [4], press: true }, { a: [5], b: [4], press: false }], 9);
  assert.deepEqual([r.a, r.b], [0, 5]);
});
test("pairs win by best ball and press against the losing side's worst", () => {
  const r = scorePressMatch([{ a: [3, 5], b: [4, 7], press: true }, { a: [4, 5], b: [5, 6], press: false }], 9);
  assert.deepEqual([r.a, r.b, r.holes[0].margin], [5, 0, 4]);
});
test("unfilled presses stay pending and tied holes cannot be pressed", () => {
  assert.equal(scorePressMatch([{ a: [4], b: [6], press: true }], 9).pending, true);
  assert.throws(() => scorePressMatch([{ a: [4], b: [4], press: true }], 9));
});

test("the final hole cannot be pressed", () => {
  assert.throws(() => scorePressMatch([{ a: [4], b: [6], press: true }], 1));
  assert.equal(scorePressMatch([{ a: [4], b: [6], press: false }], 1).a, 1);
});

test("a large lead does not end the match early", () => {
  const r = scorePressMatch([{ a: [1], b: [10], press: true }, { a: [1], b: [10], press: false }], 3);
  assert.equal(r.a, 10);
  assert.equal(r.complete, false);
  assert.equal(scorePressMatch([{ a: [4], b: [5], press: false }], 1).complete, true);
});
