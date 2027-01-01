import assert from "node:assert/strict";
import { test } from "node:test";
import { nextPart, partDone, PART_SECONDS, startDirector, type TvPart } from "./tvDirector.ts";

/** Plays `minutes` of TV; `ready` can change with time. Shots take 10 (a putt) to 20 seconds (a drive) each. */
function broadcast(minutes: number, ready: (seconds: number) => { shots: boolean; stat: boolean }, seed = 1) {
  let d = startDirector(), at = 0, n = seed;
  const order: TvPart[] = [], total = { shots: 0, board: 0, stat: 0 };
  const random = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  while (at < minutes * 60) {
    const next = nextPart(d, ready(at));
    const seconds = next.part === "shots" ? Array.from({ length: next.limit }, () => 10 + random() * 10).reduce((a, b) => a + b, 0) : PART_SECONDS[next.part];
    d = partDone(next.director, next.part, seconds);
    order.push(next.part); total[next.part] += seconds; at += seconds;
  }
  return { order, share: (part: TvPart) => total[part] / at };
}

test("over ten minutes: 70% shots, 20% leaderboards, 10% stats, give or take 5", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const tv = broadcast(10, () => ({ shots: true, stat: true }), seed * 977);
    for (const [part, want] of [["shots", 0.7], ["board", 0.2], ["stat", 0.1]] as const) assert.ok(Math.abs(tv.share(part) - want) <= 0.05, `${part} ${tv.share(part)} (seed ${seed})`);
  }
});
test("it opens on a leaderboard, and boards and stats never come twice in a row", () => {
  const { order } = broadcast(20, () => ({ shots: true, stat: true }));
  assert.equal(order[0], "board");
  assert.ok(order.every((p, i) => p === "shots" || p !== order[i - 1]));
});
test("no 3D or no shots: leaderboards with a stat between, and shots start as soon as there are some without making up for lost time", () => {
  assert.deepEqual(broadcast(1.9, () => ({ shots: false, stat: true })).order, ["board", "board", "stat", "board", "board", "stat"]);
  assert.ok(broadcast(3, () => ({ shots: false, stat: false })).order.every((p) => p === "board"));
  const late = broadcast(40, (at) => ({ shots: at > 1200, stat: true })).order, first = late.indexOf("shots");
  let run = 0; for (let i = first; late[i] === "shots"; i++) run++;
  assert.ok(first > 0 && run <= 4, `${run} parts in a row`);
});
