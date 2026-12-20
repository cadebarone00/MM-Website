/**
 * The website replay's math (design .superpowers/sdd/gps-replay/design.md, "Replay on the computer"). Pure: no three.js,
 * no React. Works in the 3D scene's coordinates (components/dev/scenery/scene.ts): x = east, z = south, y = up, in meters.
 */
export type Flat = { x: number; z: number };
export type World = { x: number; y: number; z: number };
/** Ground height under (x, z). */
export type Ground = (x: number, z: number) => number;
export type CameraView = { position: World; target: World };
type FlightPoint = { along: number; side: number; up: number };

/** How far above the ground the ball sits (so it never sinks into it). */
export const BALL_LIFT = 0.05;

/** Unit direction from a to b on the ground, and the distance. A zero-length shot points north. */
function heading(a: Flat, b: Flat): { dx: number; dz: number; length: number } {
  const x = b.x - a.x, z = b.z - a.z, length = Math.hypot(x, z);
  return length > 1e-9 ? { dx: x / length, dz: z / length, length } : { dx: 0, dz: -1, length: 0 };
}

/**
 * One shot's flight (flightPath points, meters from its start) laid on the hole between its real start and end.
 * `along / lengthMeters` = how far down the straight line; `side` < 0 moves the ball to the LEFT of the line, seen from
 * behind the ball looking at the target (left of (dx, dz) is (dz, -dx): flying north, left is west). Height = the ground
 * between the two ends plus `up`, never below the ground under the ball. A roll follows the ground at every point.
 */
export function worldPath(start: Flat, end: Flat, flight: FlightPoint[], heightAt: Ground, roll: boolean): World[] {
  const { dx, dz } = heading(start, end);
  const leftX = dz, leftZ = -dx;
  const flightLength = flight.length ? flight[flight.length - 1].along : 0;
  const h0 = heightAt(start.x, start.z), h1 = heightAt(end.x, end.z);
  return flight.map((p) => {
    const f = flightLength > 0 ? p.along / flightLength : 0;
    const x = start.x + (end.x - start.x) * f + leftX * -p.side;
    const z = start.z + (end.z - start.z) * f + leftZ * -p.side;
    const floor = heightAt(x, z) + BALL_LIFT;
    if (roll) return { x, y: floor, z };
    return { x, y: Math.max(floor, h0 + (h1 - h0) * f + p.up), z };
  });
}

/** How long a shot takes to play, in seconds at 1x: flights grow with length, putts take 1.5 s to 3 s. */
export function shotSeconds(lengthMeters: number, roll: boolean): number {
  const length = Number.isFinite(lengthMeters) && lengthMeters > 0 ? lengthMeters : 0;
  if (roll) return Math.min(3, 1.5 + length / 10);
  return 1.2 + length / 60;
}

/** 9 m behind the shot's start on its line, 3.5 m up, looking at where it finished. */
export function behindTheBall(start: Flat, end: Flat, heightAt: Ground): CameraView {
  const { dx, dz } = heading(start, end);
  const x = start.x - dx * 9, z = start.z - dz * 9;
  return {
    position: { x, y: Math.max(heightAt(x, z), heightAt(start.x, start.z)) + 3.5, z },
    target: { x: end.x, y: heightAt(end.x, end.z), z: end.z },
  };
}

/**
 * Straight down over the middle of the hole's line, high enough for the whole hole (plus 25 m) to fit a view of
 * `fovDegrees` (vertical) and `aspect` (width / height). A tiny step back toward the tee keeps the tee at the bottom of
 * the screen and the green at the top (exactly straight down, the screen could face any way).
 */
export function overheadView(line: Flat[], heightAt: Ground, fovDegrees: number, aspect: number): CameraView {
  const first = line[0] ?? { x: 0, z: 0 }, last = line[line.length - 1] ?? first;
  const { dx, dz } = heading(first, last);
  // Extents along the hole (dx, dz) and across it, measured from the tee.
  let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity;
  for (const p of line.length ? line : [first]) {
    const rx = p.x - first.x, rz = p.z - first.z, a = rx * dx + rz * dz, c = rx * dz - rz * dx;
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); c0 = Math.min(c0, c); c1 = Math.max(c1, c);
  }
  const am = (a0 + a1) / 2, cm = (c0 + c1) / 2;
  const mid = { x: first.x + dx * am + dz * cm, z: first.z + dz * am - dx * cm };
  const half = Math.tan((fovDegrees * Math.PI) / 360);
  const height = Math.max(((a1 - a0) / 2 + 25) / half, ((c1 - c0) / 2 + 25) / (half * Math.max(0.2, aspect)));
  const ground = heightAt(mid.x, mid.z);
  return {
    position: { x: mid.x - dx * height * 0.001, y: ground + height, z: mid.z - dz * height * 0.001 },
    target: { x: mid.x, y: ground, z: mid.z },
  };
}

/** Square to the shot's line on the player's right, 0.9 x its length away (at least 25 m), 12 m up, looking at its middle. */
export function sideView(start: Flat, end: Flat, heightAt: Ground): CameraView {
  const { dx, dz, length } = heading(start, end);
  const away = Math.max(25, length * 0.9);
  const mx = (start.x + end.x) / 2, mz = (start.z + end.z) / 2;
  const x = mx - dz * away, z = mz + dx * away; // right of (dx, dz) is (-dz, dx)
  const ground = heightAt(mx, mz);
  return { position: { x, y: Math.max(heightAt(x, z), ground) + 12, z }, target: { x: mx, y: ground, z: mz } };
}

/** 22 m short of the flag along the hole's line coming into the green, 7 m up, looking at the flag. */
export function greenView(line: Flat[], pin: Flat, heightAt: Ground): CameraView {
  // The line ends near the green's middle, so aim from the last point well short of the flag.
  const from = [...line].reverse().find((p) => Math.hypot(p.x - pin.x, p.z - pin.z) > 30) ?? line[0] ?? { x: pin.x, z: pin.z + 1 };
  const { dx, dz } = heading(from, pin);
  const x = pin.x - dx * 22, z = pin.z - dz * 22;
  const ground = heightAt(pin.x, pin.z);
  return { position: { x, y: Math.max(heightAt(x, z), ground) + 7, z }, target: { x: pin.x, y: ground, z: pin.z } };
}

const mix = (a: World, b: World, t: number): World => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
/** Part way (t = 0..1, eased in and out) from one camera view to another. */
export function easeView(from: CameraView, to: CameraView, t: number): CameraView {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  return { position: mix(from.position, to.position, e), target: mix(from.target, to.target, e) };
}
