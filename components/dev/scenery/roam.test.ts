import assert from "node:assert/strict";
import test from "node:test";
import { BEHIND_TEE, EYE_SIDE, eyeShare, keepNear, LOOK_SIDE, PAST_GREEN, pointsAhead, roamLine, type Spot } from "./roam";

const hole: Spot[] = [[0, 0], [0, 200], [150, 320]]; // a dogleg right
const line = roamLine(hole);
const away = (at: Spot) => Math.min(...line.slice(1).flatMap((b, i) => Array.from({ length: 401 }, (_, j) => {
  const a = line[i]; return Math.hypot(a[0] + ((b[0] - a[0]) * j) / 400 - at[0], a[1] + ((b[1] - a[1]) * j) / 400 - at[1]);
})));

test("the line runs on behind the tee and past the green", () => {
  assert.ok(Math.abs(Math.hypot(...line[0]) - BEHIND_TEE) < 1e-9);
  const end = line[line.length - 1];
  assert.ok(Math.abs(Math.hypot(end[0] - 150, end[1] - 320) - PAST_GREEN) < 1e-9);
});

test("a spot on the hole is left alone", () => assert.deepEqual(keepNear(line, [40, 100], LOOK_SIDE), [40, 100]));

test("no direction leaves the hole", () => {
  for (let a = 0; a < 360; a += 5) for (const far of [100, 400, 5000]) {
    const at: Spot = [Math.cos((a * Math.PI) / 180) * far, 150 + Math.sin((a * Math.PI) / 180) * far];
    const look = keepNear(line, at, LOOK_SIDE);
    assert.ok(away(look) <= LOOK_SIDE + 0.6, `look ${a} ${far}`);
    const share = eyeShare(line, look, at);
    assert.ok(share >= 0 && share <= 1);
    assert.ok(away([look[0] + (at[0] - look[0]) * share, look[1] + (at[1] - look[1]) * share]) <= EYE_SIDE + 0.6, `eye ${a} ${far}`);
  }
});

test("an eye over the hole keeps its distance", () => assert.equal(eyeShare(line, [0, 80], [0, -40]), 1));

test("the line plays the bends still ahead, then the green", () => {
  const [, bend, green] = hole;
  assert.deepEqual(pointsAhead(hole, hole[0]), [bend, green]);          // on the tee
  assert.deepEqual(pointsAhead(hole, [10, 120]), [bend, green]);        // short of the bend
  assert.deepEqual(pointsAhead(hole, [0, 190]), [green]);               // at the bend
  assert.deepEqual(pointsAhead(hole, [80, 264]), [green]);              // past the bend
  assert.deepEqual(pointsAhead([hole[0], green], hole[0]), [green]);    // a straight hole
  assert.deepEqual(pointsAhead(hole, green), [green]);                  // on the green
});
