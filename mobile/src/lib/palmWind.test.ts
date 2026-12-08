import { test } from "node:test";
import assert from "node:assert/strict";
import { flutterAt, FROND_SPRING, frondTarget, gustAt, makeGusts, stepSway, treeTraits, windTarget, windinessFromMph, type Sway } from "./palmWind.ts";

const left = treeTraits(0.1, 0.8, 0);
const right = treeTraits(0.9, 0.8, 5);

function simulate(tree: ReturnType<typeof treeTraits>, windiness: number, side: number, seconds: number) {
  const gusts = makeGusts(windiness, seconds);
  let s: Sway = { bend: 0, speed: 0 };
  const bends: number[] = [];
  for (let t = 0; t < seconds; t += 1 / 30) {
    s = stepSway(s, windTarget(t, tree, windiness, side, gusts), 1 / 30, tree.freq);
    bends.push(s.bend);
  }
  return bends;
}

test("calm: trees barely breathe; no gusts", () => {
  assert.equal(makeGusts(0.02, 60).length, 0);
  const bends = simulate(left, 0.02, 1, 20);
  assert.ok(Math.max(...bends.map(Math.abs)) < 0.2);
});

test("windy: trees lean with the wind (right wind → bent right on average) and much further than calm", () => {
  const windy = simulate(left, 0.7, 1, 30).slice(60);
  const average = windy.reduce((a, b) => a + b, 0) / windy.length;
  assert.ok(average > 0.2, `average ${average}`);
  const leftWind = simulate(left, 0.7, -1, 30).slice(60);
  assert.ok(leftWind.reduce((a, b) => a + b, 0) / leftWind.length < -0.2);
});

test("gusts roll across: a right-blowing gust reaches the left tree before the right tree", () => {
  const gusts = [{ start: 1, strength: 1, rise: 0.4, fade: 1.5 }];
  assert.ok(gustAt(1.3, 0.1, 1, gusts) > 0);
  assert.equal(gustAt(1.3, 0.9, 1, gusts), 0);
  assert.ok(gustAt(3, 0.9, 1, gusts) > 0);
});

test("no two trees do the same thing at the same moment (own pockets of air, own spring)", () => {
  const a = simulate(left, 0.5, 1, 15);
  const b = simulate(right, 0.5, 1, 15);
  const sameish = a.filter((v, i) => Math.abs(v - b[i]) < 0.01).length;
  assert.ok(sameish < a.length * 0.2, `${sameish} of ${a.length} frames matched`);
});

test("springy: after a sudden push a tree overshoots, then settles", () => {
  let s: Sway = { bend: 0, speed: 0 };
  let peak = 0;
  for (let i = 0; i < 300; i++) {
    s = stepSway(s, 1, 1 / 60, 0.6);
    peak = Math.max(peak, s.bend);
  }
  assert.ok(peak > 1.05, `overshoot ${peak}`);
  assert.ok(Math.abs(s.bend - 1) < 0.05, `settled at ${s.bend}`);
});

test("windiness from mph", () => {
  assert.equal(windinessFromMph(0), 0);
  assert.equal(windinessFromMph(20), 0.5);
  assert.equal(windinessFromMph(80), 1);
});

test("fronds are lighter than the trunk: they shake faster and catch a gust sooner", () => {
  const tree = treeTraits(0.3, 0.9, 2);
  const gusts = [{ start: 2, strength: 1, rise: 0.4, fade: 1.6 }];
  let trunk: Sway = { bend: 0, speed: 0 };
  let frond: Sway = { bend: 0, speed: 0 };
  const trunkTrace: number[] = [];
  const frondTrace: number[] = [];
  for (let t = 0; t < 10; t += 1 / 60) {
    trunk = stepSway(trunk, windTarget(t, tree, 0.5, 1, gusts), 1 / 60, tree.freq);
    frond = stepSway(frond, frondTarget(t, tree, 0.5, 1, gusts), 1 / 60, tree.freq * FROND_SPRING.freqTimes, FROND_SPRING.damping);
    trunkTrace.push(trunk.bend);
    frondTrace.push(frond.bend);
  }
  const wiggles = (trace: number[]) => trace.slice(1).filter((v, i) => Math.sign(v - trace[i]) !== Math.sign(trace[i] - (trace[i - 1] ?? trace[i]))).length;
  assert.ok(wiggles(frondTrace) > wiggles(trunkTrace) * 1.5, `frond turns ${wiggles(frondTrace)} vs trunk ${wiggles(trunkTrace)}`);
  // Time to first reach half of its biggest push after the gust starts: fronds first.
  const firstHalf = (trace: number[]) => { const peak = Math.max(...trace.slice(120, 300)); return trace.findIndex((v, i) => i > 120 && v >= peak / 2); };
  assert.ok(firstHalf(frondTrace) < firstHalf(trunkTrace), `frond ${firstHalf(frondTrace)} vs trunk ${firstHalf(trunkTrace)}`);
});

test("fronds: calm air only a faint stir; flutter grows with wind", () => {
  const tree = treeTraits(0.5, 0.5, 1);
  assert.ok(Math.abs(frondTarget(3, tree, 0, 1, [])) < 0.06);
  const calm = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(flutterAt(i / 30, tree, 0.02, 0))));
  const windy = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(flutterAt(i / 30, tree, 0.8, 0.5))));
  assert.ok(windy > calm * 3);
});
