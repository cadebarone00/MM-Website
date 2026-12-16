/**
 * Test players (project_specs.md "Test players for trips", owner 2026-12-15): a made-up hole for a test player, the way
 * their handicap would play it (the same handicap shape Predict uses), plus stats that agree with the score.
 */
import { handicapProfile, OUTCOMES } from "../../lib/platform/predictModel";
import type { ShotResult } from "../../lib/platform/playerRounds";

export type TestHole = { hole: number; strokes: number; putts: number; fairway: ShotResult | null; green: ShotResult };

const MISSES: ShotResult[] = ["left", "right", "up", "down"];

/** One hole's score and stats for a player of `handicap` on a hole of `par`. `rand` = 0…1 numbers (Math.random). */
export function makeHole(hole: number, par: number, handicap: number, rand: () => number = Math.random): TestHole {
  const shape = handicapProfile(handicap, Math.min(5, Math.max(3, par)) as 3 | 4 | 5);
  let u = rand(), k = 0;
  while (k < shape.length - 1 && u > shape[k]) { u -= shape[k]; k++; }
  let strokes = par + OUTCOMES[k];
  if (k === OUTCOMES.length - 1) while (rand() < 0.4) strokes++; // quad or worse now and then
  strokes = Math.max(1, Math.min(15, strokes));
  // Stats that fit the score: under par = a green hit and one or two putts; over = usually a missed green.
  const regulation = par - 2;
  const hitGreen = strokes <= par ? rand() < 0.85 : rand() < 0.25;
  let putts = hitGreen ? Math.max(1, Math.min(3, strokes - regulation)) : Math.max(0, Math.min(3, strokes - regulation - 1));
  if (strokes === 1) putts = 0;
  const pick = (list: ShotResult[]) => list[Math.floor(rand() * list.length)];
  const fairway: ShotResult | null = par === 3 ? null : rand() < Math.max(0.25, 0.65 - handicap / 60) ? "center" : pick(["left", "right"]);
  return { hole, strokes, putts, fairway, green: hitGreen ? "center" : pick(MISSES) };
}
