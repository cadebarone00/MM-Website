import { test } from "node:test";
import assert from "node:assert/strict";
import { BLOCKED_MESSAGE, blockedWordsProblem, filterHit, usernameWordsProblem } from "./wordFilter.ts";

test("trash talk and normal swearing get through (owner choice A)", () => {
  for (const ok of [
    "You suck at putting lol", "what the fuck was that shot", "holy shit nice birdie", "that's some bullshit", "you're a bitch for that putt",
    "Damn, pressed again", "He's from Niger", "Grape juice at the turn", "Scunthorpe golf club", "cocked wrists at the top",
    "I'll kill it off the tee", "my drive killed it", "therapist says relax", "Skins: $5 a hole", "Spicy wings after", "Cooney shot a 79",
    "", "the 1st hole", "Pakistan trip next year",
  ]) assert.equal(filterHit(ok), null, ok);
});

test("slurs are blocked, also stretched, spelled out or with look-alike numbers", () => {
  for (const bad of ["you're a faggot", "N1GGER", "niiiigger", "f a g g o t", "f.a.g.g.o.t", "what a retard", "R3TARD", "tranny lol"]) {
    assert.equal(filterHit(bad), "hate", bad);
  }
});

test("threats and self-harm baiting are blocked", () => {
  for (const bad of ["kys", "just kill yourself", "Go kill urself", "I hope you die", "i'll kill you", "hang yourself"]) assert.equal(filterHit(bad), "threat", bad);
});

test("sexual content is blocked", () => {
  for (const bad of ["send nudes", "rape", "watch porn", "suck my dick", "pedo"]) assert.equal(filterHit(bad), "sexual", bad);
});

test("plain-words message", () => {
  assert.equal(blockedWordsProblem("nice shot"), null);
  assert.equal(blockedWordsProblem("kys"), BLOCKED_MESSAGE);
});

test("usernames: the worst words are blocked anywhere inside, look-alikes too", () => {
  assert.match(usernameWordsProblem("xXfaggotXx")!, /username/);
  assert.match(usernameWordsProblem("n1gg3r_golf")!, /username/);
  assert.match(usernameWordsProblem("golf_retard")!, /./);
  for (const ok of ["nigerian_golfer", "cade.barone", "scunthorpe_gc", "therapist99", "spicygolf"]) assert.equal(usernameWordsProblem(ok), null, ok);
});
