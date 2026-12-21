/**
 * Walking people (owner 2026-12-20; rules in project_specs.md, "Walking people and momentum"): where people may be on
 * a course and how they are spread there. Two things are drawn in the Tournament Builder: a crowd area (a shape people
 * stand inside) and a walkway (a line people stroll along, a few yards to either side). This file is the rules and
 * the math: no three.js. Flat coordinates are meters, x east and z south, like the 3D course.
 */
export type XZ = { x: number; z: number };

const YARD = 0.9144;
export const CROWD_LIMITS = {
  /** Points in one area or walkway. */
  points: 60,
  /** People in one area or on one walkway. */
  people: 150,
  /** How far people spread to each side of a walkway's line: 3 to 5 yards. */
  widthM: [3 * YARD, 5 * YARD],
  /** People on the ground over the whole course, so a busy layout stays smooth. */
  budget: 600,
} as const;
export const CROWD_DEFAULTS = { areaPeople: 40, walkwayPeople: 30, widthM: 4 * YARD } as const;
export const isCrowdKind = (kind: string): kind is "crowd_area" | "walkway" => kind === "crowd_area" || kind === "walkway";
/** Fewest points that make the thing: a shape needs three, a line two. */
export const minPoints = (kind: "crowd_area" | "walkway") => kind === "crowd_area" ? 3 : 2;

export const tidyPeople = (n: unknown, fallback: number) => typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(CROWD_LIMITS.people, Math.round(n))) : fallback;
export const tidyWidth = (m: unknown) => typeof m === "number" && Number.isFinite(m) ? Math.max(CROWD_LIMITS.widthM[0], Math.min(CROWD_LIMITS.widthM[1], m)) : CROWD_DEFAULTS.widthM;

/** The middle of a set of [lng, lat] points (plain average: these shapes are a few hundred meters at most). */
export function pathMiddle(path: readonly (readonly [number, number])[]): [number, number] {
  const n = Math.max(1, path.length);
  return [path.reduce((s, p) => s + p[0], 0) / n, path.reduce((s, p) => s + p[1], 0) / n];
}

/** A small repeatable random number maker, so a crowd looks the same every time it is drawn. */
export function crowdRandom(seed: number) {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** A number from text (a piece's id), for seeding. */
export function seedOf(text: string) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }

export function insideShape(shape: readonly XZ[], p: XZ): boolean {
  let inside = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const a = shape[i], b = shape[j];
    if ((a.z > p.z) !== (b.z > p.z) && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

/** `count` spots inside a shape, the same every time for the same seed. Fewer when the shape is too thin to hit. */
export function spotsInside(shape: readonly XZ[], count: number, random: () => number): XZ[] {
  if (shape.length < 3 || count <= 0) return [];
  const xs = shape.map((p) => p.x), zs = shape.map((p) => p.z);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), spots: XZ[] = [];
  for (let tries = 0; spots.length < count && tries < count * 40; tries++) {
    const p = { x: x0 + random() * (x1 - x0), z: z0 + random() * (z1 - z0) };
    if (insideShape(shape, p)) spots.push(p);
  }
  return spots;
}

/** A line measured out: its length, and the point `along` meters down it with the way it is heading there. */
export function measureLine(line: readonly XZ[]) {
  const starts: number[] = [0];
  for (let i = 1; i < line.length; i++) starts.push(starts[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
  const length = starts[starts.length - 1] ?? 0;
  return {
    length,
    at(along: number): { x: number; z: number; dx: number; dz: number } {
      if (line.length < 2) return { x: line[0]?.x ?? 0, z: line[0]?.z ?? 0, dx: 0, dz: -1 };
      const s = Math.max(0, Math.min(length, along));
      let i = 1;
      while (i < line.length - 1 && starts[i] < s) i++;
      const a = line[i - 1], b = line[i], seg = starts[i] - starts[i - 1] || 1, f = (s - starts[i - 1]) / seg;
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, dx: (b.x - a.x) / seg, dz: (b.z - a.z) / seg };
    },
  };
}

/** One person strolling a walkway: where along it, how far to the side of the line, which way, how fast. */
export interface Walker { along: number; side: number; way: 1 | -1; speed: number; phase: number }
export function startWalkers(length: number, widthM: number, count: number, random: () => number): Walker[] {
  return Array.from({ length: length > 0 ? count : 0 }, () => ({
    along: random() * length, side: (random() * 2 - 1) * widthM, way: random() < 0.5 ? 1 : -1, speed: 0.85 + random() * 0.5, phase: random() * Math.PI * 2,
  }));
}
/**
 * Moves a walker on by `seconds`. Off either end it comes back in at the other end, still walking the same way (the
 * look is "left the picture here, someone else arrived there"). Returns how visible it is: 0 at an end, 1 from 3 m in.
 */
export function stepWalker(w: Walker, length: number, seconds: number): number {
  if (length <= 0) return 0;
  w.along += w.way * w.speed * seconds;
  if (w.along > length) w.along -= length; else if (w.along < 0) w.along += length;
  return Math.max(0, Math.min(1, Math.min(w.along, length - w.along) / 3));
}

/** How many people each area or walkway may show so the whole course stays inside the budget: asked-for counts, cut in order once the budget runs out. */
export function shareBudget(asked: readonly number[], budget: number = CROWD_LIMITS.budget): number[] {
  let left = Math.max(0, budget);
  return asked.map((n) => { const give = Math.max(0, Math.min(n, left)); left -= give; return give; });
}
