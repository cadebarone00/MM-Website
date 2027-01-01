import { BALL_LIFT, shotSeconds, worldPath, type Flat, type Ground, type World } from "../../components/website/replay/replayPath.ts";
import { flightPath, guessApexFeet, type FlightInput } from "../platform/golfGps/shots/flight.ts";

/**
 * How a ball lands and rolls on Balata Live (owner 2026-12-31). The plotted spot is where the ball STOPPED, so it comes
 * down short of it, takes two shrinking bounces and rolls out, slowing down, to exactly that spot. A guess that looks
 * right, never a stat. Pure.
 */
export interface MovingShot { points: World[]; /** Seconds from the strike for each point. */ times: number[]; seconds: number; /** When it first touches the ground (a putt: 0). */ landsAt: number }

const G = 9.81;
/** Meters of run (bounces and roll) for a shot this long onto a fairway: chips run most of their share, wedges stop, drivers run out. */
const RUN: [number, number][] = [[0, 0], [12, 5], [35, 6], [70, 2.5], [120, 3.5], [165, 6], [210, 15], [260, 22], [320, 25]];
const LIE: Record<string, number> = { fairway: 1, green: 0.85, tee: 1, rough: 0.4 };

export function runOut(input: FlightInput, lie: string | null | undefined): number {
  if (input.roll) return 0;
  const d = input.lengthMeters, k = Math.max(1, RUN.findIndex(([at]) => at >= d) < 0 ? RUN.length - 1 : RUN.findIndex(([at]) => at >= d)), [d0, r0] = RUN[k - 1], [d1, r1] = RUN[k];
  const base = r0 + (r1 - r0) * Math.min(1, Math.max(0, (d - d0) / (d1 - d0)));
  // A low ball runs, a high one sits down.
  const usual = guessApexFeet(d), low = Math.min(1.7, Math.max(0.5, usual / Math.max(1, input.apexFeet ?? usual)));
  // Sand, water and anything unusual: it stays where it lands.
  return Math.min(d * 0.5, base * low * (lie ? LIE[lie] ?? 0 : 0.6));
}

/** `slower`: 1.3 = everything takes 30% longer. `water`: is this spot in water? A ball never bounces on it: one that ends there drops straight in, and one that ends just past it comes down past it. */
export function movingShot(shot: { start: Flat; end: Flat; input: FlightInput; lie?: string | null; holed?: boolean }, heightAt: Ground, slower = 1, water?: (p: Flat) => boolean): MovingShot {
  const { start, end, input } = shot, steps = input.roll ? 32 : 48, seconds = shotSeconds(input.lengthMeters, input.roll) * slower;
  const whole = worldPath(start, end, flightPath(input, steps), heightAt, input.roll);
  if (input.roll) {
    // A putt slows all the way; one that drops still has a little speed at the cup.
    const left = shot.holed ? 0.2 : 0, share = 1 - left * left;
    return { points: whole, times: whole.map((_, i) => ((1 - Math.sqrt(1 - (i / steps) * share)) / (1 - left)) * seconds), seconds, landsAt: 0 };
  }
  // It runs on the way it was going when it came down.
  const from = whole[steps - 2], away = Math.hypot(end.x - from.x, end.z - from.z) || 1, dir = { x: (end.x - from.x) / away, z: (end.z - from.z) / away };
  let run = runOut(input, shot.lie);
  if (water) for (let m = 0; m <= run; m += 0.5) if (water({ x: end.x - dir.x * m, z: end.z - dir.z * m })) { run = Math.max(0, m - 1); break; }
  if (run < 0.5) return { points: whole, times: whole.map((_, i) => (i / steps) * seconds), seconds, landsAt: seconds };
  const land = { x: end.x - dir.x * run, z: end.z - dir.z * run }, carry = Math.hypot(land.x - start.x, land.z - start.z);
  const points = worldPath(start, land, flightPath({ ...input, lengthMeters: carry }, steps), heightAt, false), times = points.map((_, i) => (i / steps) * seconds);
  let far = 0, clock = seconds;
  const add = (meters: number, up: number, at: number) => { const x = land.x + dir.x * meters, z = land.z + dir.z * meters; points.push({ x, y: heightAt(x, z) + BALL_LIFT + up, z }); times.push(at); };
  let speed = 0;
  for (const [part, height, n] of [[0.35, Math.min(1.5, run * 0.075), 10], [0.17, Math.min(0.35, run * 0.018), 6]] as const) {
    const long = run * part, time = 2 * Math.sqrt((2 * height) / G) * slower;
    for (let i = 1; i <= n; i++) add(far + long * (i / n), 4 * height * (i / n) * (1 - i / n), clock + time * (i / n));
    far += long; clock += time; speed = long / time;
  }
  // Rolling: friction takes its speed off evenly, so it covers half the ground a steady ball would.
  const rest = run - far, time = Math.min(4, Math.max(0.5, (2 * rest) / speed));
  for (let i = 1; i <= 20; i++) { const t = i / 20; add(far + rest * (1 - (1 - t) ** 2), 0, clock + time * t); }
  // Exactly the plotted spot.
  points[points.length - 1] = { x: end.x, y: heightAt(end.x, end.z) + BALL_LIFT, z: end.z };
  return { points, times, seconds: clock + time, landsAt: seconds };
}

/** Where the ball is `at` seconds in, and which stretch of the path it is on. */
export function shotAt({ points, times }: MovingShot, at: number): { index: number; position: World } {
  let lo = 0, hi = points.length - 2;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (times[mid] <= at) lo = mid; else hi = mid - 1; }
  const f = Math.min(1, Math.max(0, (at - times[lo]) / ((times[lo + 1] - times[lo]) || 1))), a = points[lo], b = points[lo + 1];
  return { index: lo, position: { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f } };
}
