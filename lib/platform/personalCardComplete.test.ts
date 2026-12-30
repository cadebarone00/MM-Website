import { test } from "node:test";
import assert from "node:assert/strict";
import { personalCardComplete } from "./personalCardComplete.ts";
import type { PersonalRoundSetup } from "./personalRound.ts";
import type { ScoredCard } from "./playerRounds.ts";

const setup = { holes: "18", stats: true, course: { par: Array(18).fill(4) } } as PersonalRoundSetup;
const card: ScoredCard = { strokes: Array(18).fill(4), putts: Array(18).fill(2), fairways: Array(18).fill("center"), greens: Array(18).fill("center") };
test("Play submissions require complete played scores and enabled stats", () => {
  assert.equal(personalCardComplete(setup, card), true);
  assert.equal(personalCardComplete(setup, { ...card, putts: card.putts.map((v, i) => i === 0 ? 5 : v) }), false);
  assert.equal(personalCardComplete(setup, { ...card, strokes: card.strokes.slice(0, 17) }), false);
  assert.equal(personalCardComplete(setup, { ...card, putts: card.putts.slice(0, 17) }), false);
  assert.equal(personalCardComplete(setup, { ...card, greens: card.greens.map((v, i) => i === 3 ? null : v) }), false);
  assert.equal(personalCardComplete({ ...setup, holes: "front" }, { ...card, strokes: card.strokes.slice(0, 9), putts: card.putts.slice(0, 9), fairways: card.fairways.slice(0, 9), greens: card.greens.slice(0, 9) }), true);
  assert.equal(personalCardComplete({ ...setup, stats: false }, { ...card, putts: [], fairways: [], greens: [] }), true);
  const par3 = { ...setup, course: { ...setup.course, par: setup.course.par.map((v, i) => i === 0 ? 3 : v) } };
  assert.equal(personalCardComplete(par3, { ...card, strokes: card.strokes.map((v, i) => i === 0 ? 3 : v), fairways: card.fairways.map((v, i) => i === 0 ? null : v) }), true);
  // Impossible holes (owner 2026-12-30): putts equal to the score; a green ticked hit on a bogey with two putts.
  assert.equal(personalCardComplete(setup, { ...card, putts: card.putts.map((v, i) => i === 0 ? 4 : v) }), false);
  assert.equal(personalCardComplete(setup, { ...card, strokes: card.strokes.map((v, i) => i === 0 ? 5 : v) }), false);
  assert.equal(personalCardComplete(setup, { ...card, strokes: card.strokes.map((v, i) => i === 0 ? 5 : v), greens: card.greens.map((v, i) => i === 0 ? "left" : v) }), true);
});

test("a 9-hole course (owner 2026-12-09: The Cradle) scores holes 1–9 only", () => {
  const nine = { holes: "front", stats: false, course: { par: Array(9).fill(3) } } as PersonalRoundSetup;
  const strokes = Array(9).fill(3);
  assert.equal(personalCardComplete(nine, { strokes, putts: [], fairways: [], greens: [] }), true);
  assert.equal(personalCardComplete({ ...nine, holes: "18" }, { strokes: Array(18).fill(3), putts: [], fairways: [], greens: [] }), false);
  assert.equal(personalCardComplete({ ...nine, holes: "back" }, { strokes: Array(18).fill(3), putts: [], fairways: [], greens: [] }), false);
});
