import type { Flat, World } from "./teeBallGraph";

/**
 * Where Balata Live watches a shot from (owner 2026-12-30): only from places a person could really be, standing on dry
 * ground or in a grandstand. A full shot has two views (owner 2026-12-31): from behind the player until just before the top
 * of its flight, then a cut to where it comes down: beside the fairway, or a grandstand or behind the green. Its chips and
 * putts are watched from that SAME spot. Pure math in the 3D
 * course's own coordinates (x = east, z = south, y = up, meters).
 */

/** Someone standing. */
export const EYE_M = 1.7;
/** A camera operator on a small TV tower (owner 2026-12-31: a touch higher and further back). */
export const TOWER_M = 4.6;
export type Round = { x: number; z: number; /** Meters. */ radius: number; /** The solid part starts and ends this high above sea level of the scene. */ from: number; to: number };
export interface CourseObstacles {
  /** Tree crowns and grandstands. */
  rounds: Round[];
  buildings: { outline: Flat[]; top: number }[];
  /** Water and sand: nobody stands in them. */
  wet: Flat[][];
  /** Water alone: a ball that comes down here is gone. */
  water?: Flat[][];
  greens: Flat[][];
}
export interface TvShot { start: Flat; end: Flat; pin: Flat; /** The ball's way through the air (or along the green). */ path: World[]; /** "long" = a tee shot or layup, "green" = a shot that finishes at the green, "putt" = a putt or chip. */ kind: "long" | "green" | "putt" }
export interface TvSpot { /** What sort of spot it is: the ones used longest ago go first. */ key: string; eye: World; /** Beside the player, so the first look is down the hole and not at the grass. */ near: boolean; /** Where it cuts to as the ball nears the top of its flight. */ then?: TvSpot }

export function insidePolygon(p: Flat, ring: Flat[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}
const crosses = (a: Flat, b: Flat, c: Flat, d: Flat) => {
  const side = (p: Flat, q: Flat, r: Flat) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};

/** Could a person stand here? Not in water or sand, a building, a tree or a grandstand; `offGreen`: nor on a green. */
export function standable(p: Flat, o: CourseObstacles, offGreen: boolean): boolean {
  return !o.wet.some((ring) => insidePolygon(p, ring)) && !(offGreen && o.greens.some((ring) => insidePolygon(p, ring)))
    && !o.buildings.some((b) => insidePolygon(p, b.outline)) && !o.rounds.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < r.radius + 1);
}

/** Can someone at `eye` see `at`, past the trees, buildings, grandstands and the ground itself? */
export function canSee(eye: World, at: World, o: CourseObstacles, heightAt: (x: number, z: number) => number): boolean {
  const dx = at.x - eye.x, dz = at.z - eye.z, flat = dx * dx + dz * dz || 1, length = Math.sqrt(flat);
  for (const r of o.rounds) {
    const t = Math.max(0, Math.min(1, ((r.x - eye.x) * dx + (r.z - eye.z) * dz) / flat));
    // The spot itself may be at the foot of a tree or beside a stand.
    if (t <= 0 || t * length < 1 || (1 - t) * length < r.radius + 1) continue;
    if (Math.hypot(eye.x + dx * t - r.x, eye.z + dz * t - r.z) >= r.radius) continue;
    const y = eye.y + (at.y - eye.y) * t;
    if (y > r.from && y < r.to) return false;
  }
  for (const b of o.buildings) if (Math.min(eye.y, at.y) < b.top && b.outline.some((c, i) => crosses(eye, at, c, b.outline[(i + 1) % b.outline.length]))) return false;
  for (let i = 1; i < 12; i++) { const t = i / 12; if (heightAt(eye.x + dx * t, eye.z + dz * t) > eye.y + (at.y - eye.y) * t + 0.3) return false; }
  return true;
}

/** A full shot finishing this close to the hole counts as a shot to the green. */
const AT_GREEN_M = 45, SHORT_M = 35, SEAT_M = 80;
export const shotKind = (length: number, roll: boolean, endToPin: number): TvShot["kind"] => (roll || length <= SHORT_M ? "putt" : endToPin <= AT_GREEN_M ? "green" : "long");

/** Shorter than this and there is no time for two views. */
const TWO_VIEWS_M = 70;
/** The point at the top of a flight. */
export const topOf = (path: World[]) => path.reduce((best, p, i) => (p.y > path[best].y ? i : best), 0);

/** Behind the player for the first part of a full shot; null = something is in the way, or the shot is too short. */
export function hitSpot({ start, end, path }: TvShot, o: CourseObstacles, heightAt: (x: number, z: number) => number): TvSpot | null {
  const dx = end.x - start.x, dz = end.z - start.z, length = Math.hypot(dx, dz) || 1, u = { x: dx / length, z: dz / length };
  if (length < TWO_VIEWS_M) return null;
  const rising = path.slice(1, topOf(path) + 1), step = Math.max(1, Math.floor(rising.length / 8)), points = rising.filter((_, i) => i % step === 0);
  for (const m of [14, 12, 16, 10, 8]) for (const side of [1.8, -1.8]) {
    const p = { x: start.x - u.x * m - u.z * side, z: start.z - u.z * m + u.x * side }, eye = { x: p.x, y: heightAt(p.x, p.z) + TOWER_M, z: p.z };
    if (standable(p, o, true) && points.every((q) => canSee(eye, { ...q, y: q.y + 0.3 }, o, heightAt))) return { key: "player", eye, near: true };
  }
  return null;
}

/**
 * The spots a shot's finish could be watched from, the usual two (or fewer). `seats` = eyes in the grandstands. A spot must see
 * where the ball finishes and most of its way down (a chip or putt: most of its way), and around the green the hole too.
 */
export function tvSpots(shot: TvShot, seats: World[], o: CourseObstacles, heightAt: (x: number, z: number) => number): TvSpot[] {
  const { start, end, pin, path } = shot, long = shot.kind === "long", to = long ? end : pin;
  const dx = to.x - start.x, dz = to.z - start.z, length = Math.hypot(dx, dz) || 1, u = { x: dx / length, z: dz / length }, n = { x: -u.z, z: u.x };
  const from = (p: Flat, along: number, side: number): Flat => ({ x: p.x + u.x * along + n.x * side, z: p.z + u.z * along + n.z * side });
  const down = shot.kind === "putt" ? path : path.slice(topOf(path)), step = Math.max(1, Math.floor(down.length / 10)), points = down.filter((_, i) => i % step === 0), last = path[path.length - 1];
  const sees = (eye: World) => canSee(eye, { ...last, y: last.y + 0.3 }, o, heightAt) && (long || canSee(eye, { x: pin.x, y: heightAt(pin.x, pin.z) + 0.3, z: pin.z }, o, heightAt))
    && points.filter((p) => canSee(eye, { ...p, y: p.y + 0.3 }, o, heightAt)).length >= points.length * 0.75;
  /** The first of these places that works; a camera on its tower there. */
  const stand = (key: string, places: Flat[], near = false): TvSpot[] => {
    for (const p of places) {
      if (!standable(p, o, true)) continue;
      const eye = { x: p.x, y: heightAt(p.x, p.z) + TOWER_M, z: p.z };
      if (sees(eye)) return [{ key, eye, near }];
    }
    return [];
  };
  const player = () => stand("player", [6, 7.5, 9, 11].flatMap((m) => [1.4, -1.4].map((side) => from(start, -m, side))), true);
  if (long) return [...stand("landing", [30, 36, 25, 42].flatMap((m) => [10, 25, -8].flatMap((along) => [from(end, along, m), from(end, along, -m)])))];
  const away = (eye: World) => Math.hypot(eye.x - pin.x, eye.z - pin.z), seat = seats.filter((eye) => away(eye) < SEAT_M && sees(eye)).sort((a, b) => away(a) - away(b))[0];
  const usual: TvSpot[] = [...(seat ? [{ key: "grandstand", eye: seat, near: false }] : []), ...stand("green", [24, 28, 32, 38, 20, 16].flatMap((m) => [0, 6, -6, 12, -12].map((side) => from(pin, m, side))))];
  if (usual.length) return usual;
  const beside = stand("green", [24, 28, 33, 20, 16].flatMap((m) => [0, -8].flatMap((along) => [from(pin, along, m), from(pin, along, -m)])));
  return beside.length || shot.kind !== "putt" ? beside : player();
}

/** Takes turns: of the spots that work, the sort used longest ago for this kind of shot. `used` remembers and is written to. Null = nowhere works. */
export function pickSpot(spots: TvSpot[], kind: TvShot["kind"], used: Map<string, number>): TvSpot | null {
  const group = kind === "long" ? "long" : "green", when = (s: TvSpot) => used.get(`${group}:${s.key}`) ?? 0;
  const best = [...spots].sort((a, b) => when(a) - when(b))[0];
  if (!best) return null;
  used.set(`${group}:${best.key}`, Math.max(0, ...used.values()) + 1);
  return best;
}
