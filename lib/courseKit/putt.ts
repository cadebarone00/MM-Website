import type { XY } from "./model";
import type { HeightAt } from "./terrain";

/**
 * A holed putt, worked out from the green's real shape. We already know the ball went in, so the question is not
 * "does it go in" but "what line and pace from here finish in the cup" — and the roll from that answer is what is shown.
 *
 * The ball rolls (no sliding): gravity pulls it down the slope at 5/7 g, and the grass slows it at a steady rate.
 * All positions are kit meters (x east, z south); `surface` gives the height of the green at a spot.
 */

/** How hard gravity pulls a rolling ball along a slope, in m/s² per unit of slope: 5/7 of g. */
const SLOPE_PULL = 5 / 7 * 9.81;
/**
 * How fast the grass slows the ball, in m/s². From the stimpmeter test: a ball released at 1.83 m/s rolls 10 ft on a
 * green that "runs at 10", a normal good green.
 */
export const GREEN_DRAG = 1.83 * 1.83 / (2 * 10 * .3048);
/** A well-paced putt would finish this far past the hole if the hole were not there. */
export const HOLING_OVERRUN_M = .35;
/** The slope is read across this distance each side of the ball: the survey has one height per meter. */
const SLOPE_REACH_M = .6;
const STEP_S = 1 / 120, MAX_ROLL_S = 25, STILL_M_S = .02;
/** Nobody strokes a putt softer than this. On a slope too steep for the grass to hold a ball, no pace stops at the hole; the gentlest real stroke is used. */
const SOFTEST_STROKE_M_S = .5;

export type PuttPoint = { x: number; z: number; t: number };
export type Putt = {
  /** Where the ball is at each moment, from its start to the middle of the cup. */
  path: PuttPoint[];
  /** The stroke: direction and pace as the ball leaves the putter, m/s. */
  velocity: XY;
  /** How fast the ball is going as it reaches the cup, m/s. */
  arrivalSpeed: number;
  duration: number;
};

type Sample = PuttPoint & { speed: number; rolled: number };

/** Lets the ball go and follows it until it stops. No cup: this is the bare green. */
function roll(surface: HeightAt, start: XY, vx: number, vz: number): Sample[] {
  let x = start.x, z = start.z, t = 0, rolled = 0;
  const out: Sample[] = [{ x, z, t, speed: Math.hypot(vx, vz), rolled }];
  while (t < MAX_ROLL_S) {
    const slopeX = (surface(x + SLOPE_REACH_M, z) - surface(x - SLOPE_REACH_M, z)) / (2 * SLOPE_REACH_M), slopeZ = (surface(x, z + SLOPE_REACH_M) - surface(x, z - SLOPE_REACH_M)) / (2 * SLOPE_REACH_M);
    const speed = Math.hypot(vx, vz), pullX = -SLOPE_PULL * slopeX, pullZ = -SLOPE_PULL * slopeZ;
    // At rest, the grass holds the ball unless the slope is steeper than it can hold.
    if (speed < STILL_M_S && Math.hypot(pullX, pullZ) <= GREEN_DRAG) break;
    const dragX = speed > 1e-6 ? -GREEN_DRAG * vx / speed : 0, dragZ = speed > 1e-6 ? -GREEN_DRAG * vz / speed : 0;
    let nextX = vx + (pullX + dragX) * STEP_S, nextZ = vz + (pullZ + dragZ) * STEP_S;
    // Drag can stop the ball but never push it backwards.
    if (speed > 1e-6 && nextX * vx + nextZ * vz < 0 && Math.hypot(pullX, pullZ) <= GREEN_DRAG) { nextX = 0; nextZ = 0; }
    vx = nextX; vz = nextZ;
    const dx = vx * STEP_S, dz = vz * STEP_S;
    x += dx; z += dz; t += STEP_S; rolled += Math.hypot(dx, dz);
    out.push({ x, z, t, speed: Math.hypot(vx, vz), rolled });
    if (vx === 0 && vz === 0) break;
  }
  return out;
}

/** Where a roll passes nearest the cup: how far wide it is (signed, left or right of its own line), and how far it runs on past. */
function judge(samples: Sample[], cup: XY) {
  let nearest = 0, best = Infinity;
  for (let i = 0; i < samples.length; i++) { const d = Math.hypot(samples[i].x - cup.x, samples[i].z - cup.z); if (d < best) { best = d; nearest = i; } }
  const at = samples[nearest], last = samples[samples.length - 1];
  let j = nearest; while (j > 0 && Math.hypot(samples[j].x - at.x, samples[j].z - at.z) < .02) j--;
  const before = samples[j], length = Math.hypot(at.x - before.x, at.z - before.z) || 1, dirX = (at.x - before.x) / length, dirZ = (at.z - before.z) / length;
  const toCupX = cup.x - at.x, toCupZ = cup.z - at.z;
  const short = nearest >= samples.length - 2;
  return { nearest, wide: dirX * toCupZ - dirZ * toCupX, overrun: short ? -(dirX * toCupX + dirZ * toCupZ) : last.rolled - at.rolled };
}

/**
 * The stroke that holes the putt from `start`, and the roll it makes. Searches the aim until the ball passes over the
 * cup, and the pace until it would finish just past it, each correcting the other until both hold.
 */
export function solvePutt(surface: HeightAt, start: XY, cup: XY): Putt {
  const distance = Math.hypot(cup.x - start.x, cup.z - start.z);
  if (distance < .12) return { path: [{ ...start, t: 0 }, { ...cup, t: .4 }], velocity: { x: 0, z: 0 }, arrivalSpeed: 0, duration: .4 };
  let aim = Math.atan2(cup.z - start.z, cup.x - start.x), pace = Math.sqrt(2 * GREEN_DRAG * (distance + HOLING_OVERRUN_M));
  const tryIt = (angle: number, speed: number) => { const samples = roll(surface, start, Math.cos(angle) * speed, Math.sin(angle) * speed); return { samples, ...judge(samples, cup) }; };
  let result = tryIt(aim, pace);
  for (let round = 0; round < 16; round++) {
    // Aim: the secant method on how far wide the ball passes.
    let a0 = aim, r0 = result, a1 = aim + .03, r1 = tryIt(a1, pace);
    for (let k = 0; k < 10 && Math.abs(r1.wide) > .003; k++) {
      const change = r1.wide - r0.wide;
      const next = Math.abs(change) < 1e-9 ? a1 + .01 : a1 - r1.wide * (a1 - a0) / change;
      a0 = a1; r0 = r1; a1 = Math.max(a1 - .35, Math.min(a1 + .35, next)); r1 = tryIt(a1, pace);
    }
    aim = a1; result = r1;
    if (Math.abs(result.wide) <= .003 && Math.abs(result.overrun - HOLING_OVERRUN_M) < .03) break;
    // Pace: each meter of extra roll costs GREEN_DRAG of speed squared, give or take the slope.
    const next = Math.max(SOFTEST_STROKE_M_S, Math.sqrt(Math.max(0, pace * pace + 2 * GREEN_DRAG * (HOLING_OVERRUN_M - result.overrun) * .9)));
    if (next === pace && Math.abs(result.wide) <= .003) break;   // already as soft as a stroke gets, and on line
    pace = next; result = tryIt(aim, pace);
  }
  // The roll is shown as far as the cup, and ends in the middle of it.
  const shown = result.samples.slice(0, result.nearest + 1), at = shown[shown.length - 1];
  // Whatever sliver the search left between the roll and the cup is eased out along the roll, so the line never kinks at the end.
  const offX = cup.x - at.x, offZ = cup.z - at.z, whole = at.rolled || 1;
  const path: PuttPoint[] = shown.filter((_, i) => i % 2 === 0 || i === shown.length - 1).map(({ x, z, t, rolled }) => { const share = (rolled / whole) ** 2; return { x: x + offX * share, z: z + offZ * share, t }; });
  const dropTime = at.t + .05;
  path.push({ x: cup.x, z: cup.z, t: dropTime });
  return { path, velocity: { x: Math.cos(aim) * pace, z: Math.sin(aim) * pace }, arrivalSpeed: at.speed, duration: dropTime };
}
