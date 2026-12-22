import { test } from "node:test";
import assert from "node:assert/strict";
import { halfText, pointsLine, projectedSpread, spreadText } from "./predictHeadToHead.ts";

/** Every way 28 points can split in half points: [Team A, Team B]. */
const splits = Array.from({ length: 57 }, (_, i) => [i / 2, 28 - i / 2] as const);

test("a points line wins and loses on exactly the same splits as its spread line", () => {
  for (const spread of [-5.5, -3.5, -2.5, -0.5, 0.5, 1.5, 4.5]) {
    const { aOver, bOver } = pointsLine(28, spread);
    for (const [a, b] of splits) {
      const aCovers = a - b + spread > 0;
      assert.equal(a > aOver, aCovers, `A ${a}: over ${aOver} vs A ${spreadText(spread)}`);
      assert.equal(b > bOver, !aCovers, `B ${b}: over ${bOver} vs B ${spreadText(-spread)}`);
    }
  }
});

test("works on an odd total too", () => {
  for (const spread of [-2.5, -1.5, 0.5]) {
    const { aOver, bOver } = pointsLine(27, spread);
    for (let i = 0; i <= 54; i++) {
      const a = i / 2, b = 27 - a, aCovers = a - b + spread > 0;
      assert.equal(a > aOver, aCovers);
      assert.equal(b > bOver, !aCovers);
    }
  }
});

test("the example: 28 points, Team A -3.5 = Team A over 15½ = Team B over 12", () => {
  assert.deepEqual(pointsLine(28, -3.5), { aOver: 15.5, bOver: 12 });
});

test("half points read the golf way", () => {
  assert.equal(halfText(15.5), "15½");
  assert.equal(halfText(12), "12");
  assert.equal(halfText(0.5), "½");
  assert.equal(halfText(0), "0");
  assert.equal(spreadText(-3.5), "-3.5");
  assert.equal(spreadText(2.5), "+2.5");
});

test("the Points box starts on the line nearest the projected points", () => {
  // Projected 15.6 for Team A of 28: A over 15½ (spread -3.5) is closest.
  assert.equal(projectedSpread([-5.5, -4.5, -3.5, -2.5, -1.5], 28, 15.6, -1.5), -3.5);
  assert.equal(projectedSpread([-3.5, -2.5], 28, undefined, -2.5), -2.5, "no projection: the usual spread");
});
