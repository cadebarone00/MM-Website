import type { XY } from "./model";

/**
 * Tournament grandstands for the 3D course kit: the measurements only (no drawing), so the same numbers size the
 * model, level it on sloping ground and say how much room it needs. All in meters. Local +Z is the front, the side
 * that faces the green; +X runs along the stand.
 *
 *  - bleacher: open rows of seats above a branded front wall (the classic greenside stand)
 *  - pavilion: a few rows in front, then a covered upper deck with a white roof and a row of flags
 *  - suite:    a tall branded wall, an open terrace on top, and a glass-fronted box behind it
 *  - marquee:  a tall skirted base (the sponsor wall) with a few rows and a deck on top, all under a long white
 *              peaked tent roof on white posts (owner 2026-12-20, from the Dinah Shore 18th green photos);
 *              `peaks` swaps the one long ridge for a row of pointed tent peaks
 *  - twoDeck:  a two-level hospitality building (owner 2026-12-20, from a tour photo): on each level a glass-fronted
 *              dining room with a balcony of chairs in front, a flat roof with a sponsor band, a solid base with
 *              sponsor spots. `knuckle` adds a round connecting tower on its left end, so a second building can be
 *              joined to the first one's right end and turned on that tower
 *
 * Any of them can be longer or shorter, taller or lower, scaled as a whole, or bent around a green ("curveDeg").
 */
export type StandType = "bleacher" | "pavilion" | "suite" | "marquee" | "twoDeck";
export type StandBrand = "balata" | "maroonMasters" | "both";

export interface GrandstandSpec {
  type: StandType;
  /** Length along the front, before any bend. */
  widthM: number;
  /** Rows of seats (the front rows on a pavilion; unused on a suite). */
  rows: number;
  /** 0 is straight. More wraps the stand around whatever is in front of it. */
  curveDeg: number;
  brand: StandBrand;
  /** Color of the wall and skirt. Logos switch between cream and maroon to stay readable on it. */
  skirt: string;
  roof: boolean;
  flags: boolean;
  /** A flight of steps up to the front walkway, off the right-hand end. */
  stairs: boolean;
  /** Marquee only: a row of pointed tent peaks instead of one long ridge. */
  peaks: boolean;
  /** Two-deck only: a round connecting tower on the left end, for joining it to another building at an angle. */
  knuckle: boolean;
  /** 0 = empty seats, 1 = full. */
  crowd: number;
  /** Whole-model size knob. 1 is real size. */
  scale: number;
  /** Changes who sits where, nothing else. */
  seed: number;
}

export const STAND_MAROON = "#500001", STAND_CREAM = "#fffaf0", STAND_SANDSTONE = "#b9977a";
export const STAND_LIMITS = { widthM: [5, 70], rows: [2, 20], curveDeg: [0, 180], scale: [.5, 2] } as const;
/** Front walkway depth, seat row depth, seat row step up. */
export const STAND_WALK = 1.3, STAND_TREAD = .8, STAND_RISE = .38;
/** The tightest bend allowed: the front edge never curls tighter than this radius. */
const MIN_FRONT_RADIUS = 6;

const clamp = (v: number, [lo, hi]: readonly [number, number], fallback: number) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;

/** Fills in anything left out and keeps every number inside sensible limits. */
export function grandstandSpec(input: Partial<GrandstandSpec> = {}): GrandstandSpec {
  const type: StandType = input.type === "pavilion" || input.type === "suite" || input.type === "marquee" || input.type === "twoDeck" ? input.type : "bleacher";
  const widthM = clamp(input.widthM ?? (type === "twoDeck" ? 26 : 16), STAND_LIMITS.widthM, 16);
  const maxCurve = Math.min(STAND_LIMITS.curveDeg[1], widthM / MIN_FRONT_RADIUS * 180 / Math.PI);
  return {
    type, widthM,
    rows: Math.round(clamp(input.rows ?? (type === "pavilion" ? 4 : type === "marquee" ? 3 : 8), STAND_LIMITS.rows, 8)),
    curveDeg: clamp(input.curveDeg ?? 0, [0, maxCurve], 0),
    brand: input.brand === "balata" || input.brand === "maroonMasters" ? input.brand : "both",
    skirt: /^#[0-9a-f]{6}$/i.test(input.skirt ?? "") ? input.skirt! : type === "suite" ? STAND_CREAM : type === "twoDeck" ? STAND_SANDSTONE : STAND_MAROON,
    roof: input.roof ?? type !== "bleacher",
    flags: input.flags ?? type === "pavilion",
    stairs: input.stairs ?? (type !== "suite" && type !== "twoDeck"),
    peaks: type === "marquee" && input.peaks === true,
    knuckle: type === "twoDeck" && input.knuckle === true,
    crowd: clamp(input.crowd ?? .8, [0, 1], .8),
    scale: clamp(input.scale ?? 1, STAND_LIMITS.scale, 1),
    seed: Number.isFinite(input.seed) ? Math.trunc(input.seed!) : 7,
  };
}

/** The ready-made stands. Each is only a starting point: every number can still be changed. */
export const GRANDSTAND_PRESETS: { key: string; label: string; spec: GrandstandSpec }[] = [
  { key: "bleacher-small", label: "Small bleacher", spec: grandstandSpec({ type: "bleacher", widthM: 8, rows: 5 }) },
  { key: "bleacher-medium", label: "Medium bleacher", spec: grandstandSpec({ type: "bleacher", widthM: 16, rows: 8 }) },
  { key: "bleacher-large", label: "Large bleacher", spec: grandstandSpec({ type: "bleacher", widthM: 30, rows: 14, flags: true }) },
  { key: "horseshoe", label: "Greenside horseshoe", spec: grandstandSpec({ type: "bleacher", widthM: 46, rows: 10, curveDeg: 110, flags: true }) },
  { key: "pavilion", label: "Pavilion", spec: grandstandSpec({ type: "pavilion", widthM: 20, rows: 4 }) },
  { key: "pavilion-large", label: "Large pavilion", spec: grandstandSpec({ type: "pavilion", widthM: 34, rows: 6 }) },
  { key: "suite", label: "Suite", spec: grandstandSpec({ type: "suite", widthM: 18 }) },
  { key: "suite-corner", label: "Corner suite", spec: grandstandSpec({ type: "suite", widthM: 30, curveDeg: 70 }) },
  { key: "marquee", label: "Marquee stand", spec: grandstandSpec({ type: "marquee", widthM: 30, rows: 3 }) },
  { key: "marquee-long", label: "Long marquee stand", spec: grandstandSpec({ type: "marquee", widthM: 54, rows: 3 }) },
  { key: "marquee-peaks", label: "Peaked marquee tent", spec: grandstandSpec({ type: "marquee", widthM: 14, rows: 2, peaks: true, stairs: false }) },
  { key: "two-deck", label: "Two-deck hospitality", spec: grandstandSpec({ type: "twoDeck", widthM: 26 }) },
];

/** Every measurement the model is built from, heights counted up from the stand's own level floor. */
export function standDims(spec: GrandstandSpec) {
  const width = spec.widthM, rows = spec.type === "suite" || spec.type === "twoDeck" ? 0 : spec.rows;
  // Two-deck: how tall one level is, and how wide the connecting tower on its left end is (0 = none).
  const level = spec.type === "twoDeck" ? 3.4 : 0, knuckleW = spec.type === "twoDeck" && spec.knuckle ? 7 : 0;
  const wallH = spec.type === "suite" ? 3 : spec.type === "twoDeck" ? 2.6 : spec.type === "marquee" ? 2.8 : spec.type === "pavilion" ? 1.6 : Math.max(1.3, Math.min(2.2, 1.2 + rows * .07));
  // Behind the seat rows: nothing on a bleacher but its back wall, the covered deck on a pavilion, the box on a suite.
  const walk = spec.type === "suite" ? 3.6 : spec.type === "twoDeck" ? 3.2 : STAND_WALK, upperDepth = spec.type === "bleacher" ? .2 : spec.type === "marquee" ? 3.6 : spec.type === "twoDeck" ? 7 : 5;
  const depth = walk + rows * STAND_TREAD + upperDepth, seatsTop = wallH + rows * STAND_RISE;
  const deckY = spec.type === "pavilion" ? seatsTop + 1.3 : spec.type === "marquee" ? seatsTop : wallH;
  // A marquee's roofY is its eave; the tent roof rises `ridge` above that (a long ridge, or taller pointed peaks).
  const roofY = spec.type === "pavilion" ? deckY + 2.9 : spec.type === "suite" ? wallH + 3.4 : spec.type === "twoDeck" ? wallH + level * 2 : spec.type === "marquee" ? seatsTop + 2.7 : seatsTop + 3.4;
  const ridge = spec.type !== "marquee" ? 0 : spec.peaks ? 3.4 : Math.min(2.6, Math.max(1.4, depth * .2));
  const hasRoof = spec.type !== "bleacher" || spec.roof;
  const topY = (hasRoof ? roofY + .2 + ridge : seatsTop + 1.1) + (spec.flags ? 3.4 : 0);
  const steps = spec.stairs ? Math.ceil(wallH / .19) : 0;
  return { width, depth, rows, wallH, walk, upperDepth, seatsTop, deckY, roofY, ridge, level, knuckleW, hasRoof, topY, steps, stairRun: steps * .3, frontZ: depth / 2, backZ: -depth / 2 };
}

/**
 * Bends a straight stand around a point in front of it. The middle of the front edge stays put and the front edge
 * keeps its length, so a 40 m stand is still 40 m of front row; rows further back fan out wider.
 */
export function standBend(spec: GrandstandSpec) {
  const d = standDims(spec), theta = spec.curveDeg * Math.PI / 180;
  if (theta < 1e-4) return { curved: false, at: (x: number, z: number) => ({ x, z, angle: 0 }) };
  const radius = d.width / theta, centerZ = d.frontZ + radius;
  return { curved: true, at: (x: number, z: number) => { const angle = x / radius, r = radius + (d.frontZ - z); return { x: r * Math.sin(angle), z: centerZ - r * Math.cos(angle), angle }; } };
}

/** The stand's outline on the ground (its own coordinates, before scale), stairs included. */
export function standOutline(spec: GrandstandSpec): XY[] {
  const d = standDims(spec), bend = standBend(spec), x0 = -d.width / 2 - d.knuckleW, x1 = d.width / 2 + d.stairRun;
  const n = Math.max(2, Math.ceil((x1 - x0) / 2)), front: XY[] = [], back: XY[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, f = bend.at(x, d.frontZ), b = bend.at(x, d.backZ);
    front.push({ x: f.x, z: f.z }); back.unshift({ x: b.x, z: b.z });
  }
  return [...front, ...back];
}

/** How far the stand reaches from its middle, at its real placed size. For keeping it clear of greens and fairways. */
export function standRadius(spec: GrandstandSpec) { return Math.max(...standOutline(spec).map(p => Math.hypot(p.x, p.z))) * spec.scale; }

/**
 * Levels a stand on uneven ground the way real ones are: the floor sits just above the highest ground under it, and
 * the skirt hangs down past the lowest, so the low side simply shows more skirt. Heights are measured from the ground
 * at the stand's middle. "lift" then raises the whole stand (or sinks it, below zero) from where it settled; the skirt
 * still reaches the same depth under the lowest ground, so a raised stand never shows a gap.
 */
export function groundFit(heights: number[], lift = 0) {
  const real = heights.filter(Number.isFinite);
  return { floor: Math.max(0, ...real) + .1 + (Number.isFinite(lift) ? lift : 0), bottom: Math.min(0, ...real) - .5 };
}

/**
 * How far a placed stand's level floor is above the ground at its middle, in meters at its placed size. A stand is
 * levelled on the highest ground under it (groundFit), so on a slope its floor is well above its middle; a seat in it
 * must be counted from here. "yaw" and "heightAt" are the same as placeGrandstand's (components/courseKit/grandstands.ts).
 */
export function standFloorUp(spec: GrandstandSpec, at: { x: number; z: number }, yaw: number, heightAt: (x: number, z: number) => number, lift = 0) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw), here = heightAt(at.x, at.z), s = spec.scale;
  const heights = [...standOutline(spec), { x: 0, z: 0 }].map((p) => (heightAt(at.x + (p.x * cos + p.z * sin) * s, at.z + (-p.x * sin + p.z * cos) * s) - here) / s);
  return groundFit(heights, lift / s).floor * s;
}

/** Where the stair aisles cut through the seat rows: none on a short stand, then about one every 14 m. */
export function standAisles(width: number) {
  if (width < 12) return [];
  const n = Math.max(1, Math.round(width / 14));
  return Array.from({ length: n }, (_, i) => (i + .5) / n * width - width / 2);
}

/** A small repeatable random number maker, so a stand's crowd looks the same every time it is drawn. */
export function standRandom(seed: number) {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Two-deck buildings joined at a knuckle (the round tower on a building's left end). Positions here are meters east
 * and north of any fixed point; `rotationDeg` is the piece's own turn (the builder's, where a building's length runs
 * along (cos, sin) of it). Sizes are the placed ones (scale applied).
 */
const alongOf = (rotationDeg: number) => ({ east: Math.cos(rotationDeg * Math.PI / 180), north: Math.sin(rotationDeg * Math.PI / 180) });
/** How far a two-deck building's middle is from the middle of its own knuckle. */
export function knuckleReach(spec: GrandstandSpec) { const d = standDims(spec); return (d.width / 2 + d.knuckleW / 2) * spec.scale; }
/** Where a new building (`next`, with a knuckle) goes so its knuckle sits on the right end of `first`: the offset of its middle from the middle of `first`. Same turn as `first`. */
export function attachOffset(first: GrandstandSpec, next: GrandstandSpec, rotationDeg: number) {
  const a = alongOf(rotationDeg), far = standDims(first).width / 2 * first.scale + standDims(next).knuckleW / 2 * next.scale + knuckleReach(next);
  return { east: a.east * far, north: a.north * far };
}
/** Turning a building by `byDeg` around its own knuckle: how its middle moves (east, north) and its new turn. */
export function swingOnKnuckle(spec: GrandstandSpec, rotationDeg: number, byDeg: number) {
  const reach = knuckleReach(spec), from = alongOf(rotationDeg), to = alongOf(rotationDeg + byDeg);
  return { east: (to.east - from.east) * reach, north: (to.north - from.north) * reach, rotationDeg: rotationDeg + byDeg };
}

/**
 * Where a spectator's eyes are in a stand, at its placed size: meters above the ground the stand sits on, and meters
 * forward of its middle (toward its front). Always at the front rail (the upper balcony's on a two-deck building).
 */
export function standSeat(spec: GrandstandSpec) {
  // Always the front (owner 2026-12-21): at the front rail of the stand (of the upper deck on a two-deck building),
  // standing eye height, so nothing of the stand and nobody in it is between you and the golf.
  const d = standDims(spec), floor = spec.type === "twoDeck" ? d.wallH + d.level : d.wallH;
  return { up: (floor + 1.6) * spec.scale, forward: (d.frontZ - .45) * spec.scale };
}
