/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { curtainReducer, isRepeatTripVisit, IDLE, MAX_WAIT_MS, type CurtainEvent, type CurtainState } from "./tripCurtain.ts";
import { curtainEdition, curtainTitle } from "./tripCurtain.ts";

const run = (state: CurtainState, ...events: CurtainEvent[]) => events.reduce(curtainReducer, state);
const NAME = "The Maroon Masters";
const wordsOf = (s: CurtainState) => (s.phase === "idle" ? undefined : s.words);

test("entry happy path", () => {
  let s = run(IDLE, { type: "closeIn" }, { type: "closedDone" }, { type: "ready", name: NAME, edition: "2027" });
  assert.equal(s.phase, "opening");
  assert.deepEqual(wordsOf(s), { top: "Welcome to", title: NAME, sub: "2027" }); // owner 2026-12-29: Welcome to / name / edition
  s = curtainReducer(s, { type: "openedDone" });
  assert.equal(s.phase, "holding");
  s = curtainReducer(s, { type: "holdDone" });
  assert.equal(s.phase, "fading");
  assert.equal(curtainReducer(s, { type: "fadeDone" }), IDLE);
});

test("ready before curtains finish closing", () => {
  const s = run(IDLE, { type: "closeIn" }, { type: "ready", name: NAME }, { type: "closedDone" });
  assert.equal(s.phase, "opening");
  assert.deepEqual(wordsOf(s), { top: "Welcome to", title: NAME, sub: null }); // no edition known: no line under the name
});

test("cancel opens without words", () => {
  const s = run(IDLE, { type: "closeIn" }, { type: "closedDone" }, { type: "cancel" });
  assert.equal(s.phase, "opening");
  assert.equal(wordsOf(s), null);
  assert.equal(curtainReducer(s, { type: "openedDone" }), IDLE);
});

test("ready while idle is ignored", () => {
  assert.equal(curtainReducer(IDLE, { type: "ready", name: NAME }), IDLE);
});

test("closeIn while running is ignored", () => {
  const s = run(IDLE, { type: "closeIn" });
  assert.equal(curtainReducer(s, { type: "closeIn" }), s);
});

test("coverOut overrides any phase", () => {
  const holding = run(IDLE, { type: "closeIn" }, { type: "closedDone" }, { type: "ready", name: NAME }, { type: "openedDone" });
  assert.equal(holding.phase, "holding");
  let s = curtainReducer(holding, { type: "coverOut" });
  assert.deepEqual(s, { phase: "closed", dir: "out", words: { top: "Welcome back", title: null }, go: false });
  s = curtainReducer(s, { type: "release" });
  assert.equal(s.phase, "opening");
  s = curtainReducer(s, { type: "openedDone" });
  assert.equal(s.phase, "holding");
});

test("waits at most MAX_WAIT_MS", () => {
  assert.equal(MAX_WAIT_MS, 8000);
  const waiting = run(IDLE, { type: "closeIn" }, { type: "closedDone" });
  assert.equal(waiting.phase, "closed");
  assert.equal(curtainReducer(waiting, { type: "cancel" }).phase, "opening");
});

test("a second copy of the same trip on the stack is a repeat visit (no curtain inside the trip)", () => {
  const trip = (id: string) => ({ name: "trips/[id]", params: { id } });
  assert.equal(isRepeatTripVisit([{ name: "(tabs)" }, trip("a"), trip("a")], "a"), true);
  assert.equal(isRepeatTripVisit([{ name: "(tabs)" }, trip("a")], "a"), false);
  assert.equal(isRepeatTripVisit([{ name: "(tabs)" }, trip("b"), trip("a")], "a"), false);
  assert.equal(isRepeatTripVisit(undefined, "a"), false);
});

test("curtain edition: the year on the name, else the start year", () => {
  assert.equal(curtainEdition("The Maroon Masters", "2027-01-06"), "2027");
  assert.equal(curtainEdition("The Maroon Masters 2026", "2027-01-06"), "2026");
  assert.equal(curtainEdition("Bandon Boys", null), null);
});

test("curtain title: the trip name, no year", () => {
  assert.equal(curtainTitle("The Maroon Masters", "2027-01-06"), "The Maroon Masters"); // the year goes on its own line below
  assert.equal(curtainTitle("The Maroon Masters 2027", "2027-01-06"), "The Maroon Masters");
  assert.equal(curtainTitle("Bandon Boys", null), "Bandon Boys");
});
