import assert from "node:assert/strict";
import { test } from "node:test";
import { replays, tvStat, type TvHole } from "./tvStats.ts";
import { PIN, TEE, at } from "./golfGps/shots/fixtures.ts";
import type { SharedShot } from "./golfGps/shots/share.ts";

const putt = (from: number): SharedShot[] => [{ end: at(from, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }];
const PIN_YARDS = 350;
/** Par 4: a drive, an approach `left` yards short of the pin, then `putts` putts. */
const four = (name: string, hole: number, drive: number, left: number, putts = 1): TvHole => ({ player: `p-${name}`, name, hole, par: 4, tee: TEE, pin: PIN,
  shots: [{ end: at(drive, 0), lie: "fairway", club: "Driver" }, { end: at(PIN_YARDS - left, 0), lie: "green" }, ...Array.from({ length: putts - 1 }, (): SharedShot => ({ end: at(PIN_YARDS - 1, 0), lie: "green" })), { end: PIN, lie: "green", holed: true }] });
const three = (name: string, hole: number, left: number): TvHole => ({ player: `p-${name}`, name, hole, par: 3, tee: TEE, pin: PIN, shots: putt(PIN_YARDS - left) });
const people = ["Ann Lee", "Bo Diaz", "Cy Ray"];
const round = [...people.map((n, i) => four(n, 1, 240 + i * 10, 5, 2)), ...people.map((n, i) => four(n, 2, 230 + i, 9, 4)), ...people.map((n, i) => three(n, 3, 3 + i))];
const all = (holes: TvHole[], scenes = true) => Array.from({ length: 40 }, (_, n) => tvStat(holes, n, scenes)).filter((s) => !!s);
const stat = (title: string, holes = round) => all(holes).find((s) => s.title === title);

test("every stat has its own title, and they take turns", () => {
  const titles = all(round).map((s) => s.title);
  assert.deepEqual(titles.slice(0, 5), ["Hardest Hole", "Longest Drives", "Closest to the Pin", "Longest Putt", "Most Birdies"]);
  for (const title of ["Fairways Hit", "Greens Hit", "Fewest Putts"]) assert.ok(titles.includes(title), title);
  assert.ok(all(round).every((s) => s.title && s.sub && s.rows.length));
});
test("hardest hole: the worst average, with everyone's shots in waves and their own colours", () => {
  const s = stat("Hardest Hole")!;
  assert.equal(s.sub, "Hole 2, Par 4, Average 6.0");
  assert.equal(s.scene!.flights.length, 18);
  assert.equal(new Set(s.scene!.flights.map((f) => f.color)).size, 3);
  assert.deepEqual([...new Set(s.scene!.flights.map((f) => f.wave))], [0, 1, 2, 3, 4, 5]);
});
test("longest drives, closest to the pin and the longest putt", () => {
  assert.deepEqual(stat("Longest Drives")!.rows.map((r) => [r.name, r.value]), [["Cy Ray", "260 Yards"], ["Bo Diaz", "250 Yards"], ["Ann Lee", "240 Yards"]]);
  assert.deepEqual(stat("Closest to the Pin")!.rows.map((r) => r.name), people);
  assert.equal(stat("Longest Putt")!.rows[0].name, "Cy Ray");
});
test("too little played: nothing yet; no 3D: only the numbers, or the round's own boards", () => {
  assert.equal(tvStat([], 0, true), null);
  assert.equal(tvStat([round[0]], 0, true), null);
  assert.ok(all(round, false).every((s) => !s.scene));
  assert.equal(tvStat([], 3, false, [{ key: "x", title: "Fairways", sub: "Round 1", rows: [{ name: "A", value: "1" }] }])!.title, "Fairways");
});
test("replays: birdies first, each once; a few are not shown again, a good number are", () => {
  const birdie = four("Ann Lee", 5, 250, 5), first = replays([...round, birdie], new Set(), 1);
  assert.deepEqual([first.picks[0].at.hole, first.picks[0].index], [3, 1], "a 2 on the par 3, first in the list");
  const used = new Set<string>();
  for (let i = 0; i < 60; i++) { const { picks, again } = replays([birdie], used, 3); if (!picks.length) break; assert.equal(again, false); picks.forEach((p) => { assert.ok(!used.has(p.key)); used.add(p.key); }); }
  assert.deepEqual(replays([birdie], used, 3).picks, []);
  const many = round.concat(round.map((h) => ({ ...h, hole: h.hole + 5 }))), every = new Set(many.flatMap((h) => h.shots.map((_, i) => `${h.player}:${h.hole}:${i}`)));
  assert.equal(replays(many, every, 3).again, true);
});
