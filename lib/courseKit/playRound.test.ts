import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceMeters } from "../platform/golfGps/distance";
import { shotStart, strokesFromShots } from "../platform/golfGps/shots/model";
import { clubFor, roundMoment, sampleRound, scoreName, shotInfo, toParThrough, type RoundHole } from "./playRound";

const METERS = (Math.PI * 6371008.8) / 180;
/** Eighteen straight holes running north, side by side: par 4s of 380 m, with a par 3 (150 m) and a par 5 (490 m) in each six. */
const course: RoundHole[] = Array.from({ length: 18 }, (_, i) => {
  const par = i % 6 === 2 ? 3 : i % 6 === 4 ? 5 : 4, length = par === 3 ? 150 : par === 5 ? 490 : 380, lng = -116.4 + i * 0.002;
  return { number: i + 1, par, line: [[lng, 33.8], [lng, 33.8 + length / METERS]] };
});

test("score names and clubs", () => {
  assert.deepEqual([scoreName(2, 4), scoreName(3, 4), scoreName(4, 4), scoreName(5, 4), scoreName(6, 4), scoreName(7, 4), scoreName(8, 4), scoreName(1, 3)], ["Eagle", "Birdie", "Par", "Bogey", "Double bogey", "Triple bogey", "+4", "Hole in one"]);
  assert.deepEqual([clubFor(260), clubFor(155), clubFor(100), clubFor(30)], ["Driver", "7 Iron", "GW", "LW"]);
});

test("the sample round: 18 holes, every one holed out, five over par, the same every time", () => {
  const round = sampleRound(course);
  assert.equal(round.length, 18); assert.deepEqual(round, sampleRound(course));
  const pars = course.map((h) => h.par);
  assert.equal(toParThrough(round, pars, 17, true), 5);
  assert.equal(toParThrough(round, pars, 0, false), 0);
  for (const [i, hole] of round.entries()) {
    const last = hole.shots[hole.shots.length - 1];
    assert.ok(last.holed && last.end && distanceMeters(last.end, hole.pin) < 0.01 && hole.ending === "holed", `hole ${hole.hole} is holed out at the pin`);
    assert.ok(hole.shots.every((s) => s.end && s.lie), "every shot has a spot");
    assert.ok(strokesFromShots(hole.shots) >= pars[i] - 1 && strokesFromShots(hole.shots) <= pars[i] + 2);
    // The tee shot of a par 4 or 5 is a real drive down the hole; the last shot is always a putt.
    if (pars[i] >= 4) { const drive = distanceMeters(hole.tee, hole.shots[0].end!); assert.ok(drive > 180 && drive < 260 && hole.shots[0].club === "Driver", `drive of ${drive}`); }
    assert.equal(shotStart(hole, hole.shots.length - 1).lie, "green");
    assert.ok(distanceMeters(shotStart(hole, hole.shots.length - 1).point, hole.pin) < 12, "the last putt starts near the hole");
  }
  assert.deepEqual(sampleRound([{ number: 1, par: 4, line: [[-116.4, 33.8]] }]), []);
});

test("what the page and the leaderboards say about a shot", () => {
  const round = sampleRound(course), pars = course.map((h) => h.par), first = round[0];
  const tee = shotInfo(first, 0)!;
  assert.deepEqual([tee.shot, tee.strokes, tee.putt, tee.club, tee.unit, tee.holed], [1, 1, false, "Driver", "yd", false]);
  assert.deepEqual(roundMoment(first, 4, 0, "before"), ["Hole 1, par 4", `Tee shot, ${tee.distance} yards`]);
  const lastIndex = first.shots.length - 1, putt = shotInfo(first, lastIndex)!;
  assert.ok(putt.putt && putt.club === "Putter" && putt.unit === "ft" && putt.holed);
  assert.deepEqual(roundMoment(first, 4, lastIndex, "before"), ["For par", `${putt.distance} ${putt.distance === 1 ? "foot" : "feet"}`]);
  assert.deepEqual(roundMoment(first, 4, lastIndex, "after"), ["Hole 1", "Par"]);
  // Hole 4 is a birdie in the sample: its last putt is for birdie.
  assert.equal(roundMoment(round[3], pars[3], round[3].shots.length - 1, "before")[0], "For birdie");
  assert.equal(shotInfo(first, 99), null);
});
