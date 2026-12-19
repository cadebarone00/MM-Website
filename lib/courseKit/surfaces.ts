import type { KitModel, XY } from "./model";

/** How a course's grass is kept. Dormant = straw-colored rough and mounds with green only where it is mown (desert courses in season). */
/** Flag: "maroonMasters" is the owner group's own trip flag (maroon, white inset border, "Maroon Masters" in script). Everything else flies plain white. */
export type CourseLook = { rough: "dormant" | "green"; flag: "plain" | "maroonMasters" };

/** Until this is a saved course setting, the courses we have looked at are listed here. Everything else stays green. */
const LOOKS: Record<string, CourseLook> = {
  "8d216375-78d5-4c7a-aaa2-a70a947c7834": { rough: "dormant", flag: "maroonMasters" },   // Mission Hills, Pete Dye Challenge
};
export function courseLook(courseId: string): CourseLook { return LOOKS[courseId] ?? { rough: "green", flag: "plain" }; }

/** Width, in meters, of the mown bands drawn around a shape's outline. */
export const FIRST_CUT_M = 1.75;
export const GREEN_COLLAR_M = 1.2;
/** One light and one dark mower pass, in meters. Three pairs fit the kit's 32 m texture tile exactly. */
export const STRIPE_PAIR_M = 32 / 3;

const JOIN_SIDES = 12;

/** Every hole's tee-to-green line, in kit meters. */
export function holeLines(model: Pick<KitModel, "features" | "project">): XY[][] {
  return model.features.flatMap(f => f.kind === "hole_line" && f.geometry.type === "LineString" ? [f.geometry.coordinates.map(model.project)] : []);
}

/**
 * A band of `halfWidth` meters on both sides of a ring's outline, as flat triangles [x, z, x, z, ...]. Used for the
 * first cut around a fairway and the collar around a green: the inner half is covered by the shape itself.
 * Pieces overlap freely (one quad per edge, one round join per corner), which is fine for a single flat color.
 */
export function bandTriangles(ring: XY[], halfWidth: number): number[] {
  const last = ring.length - 1;
  const points = last > 0 && ring[0].x === ring[last].x && ring[0].z === ring[last].z ? ring.slice(0, -1) : ring;
  if (points.length < 3 || !(halfWidth > 0)) return [];
  const out: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    if (length > 1e-9) {
      const nx = -dz / length * halfWidth, nz = dx / length * halfWidth;
      out.push(a.x + nx, a.z + nz, b.x + nx, b.z + nz, b.x - nx, b.z - nz, a.x + nx, a.z + nz, b.x - nx, b.z - nz, a.x - nx, a.z - nz);
    }
    for (let k = 0; k < JOIN_SIDES; k++) {
      const t0 = k / JOIN_SIDES * Math.PI * 2, t1 = (k + 1) / JOIN_SIDES * Math.PI * 2;
      out.push(a.x, a.z, a.x + Math.cos(t0) * halfWidth, a.z + Math.sin(t0) * halfWidth, a.x + Math.cos(t1) * halfWidth, a.z + Math.sin(t1) * halfWidth);
    }
  }
  return out;
}

/**
 * Which way the mower ran on a fairway: along the nearest stretch of the nearest hole line, in radians from +x toward +z.
 * Position decides, not the fairway's hole label, so a mislabelled fairway still gets stripes that follow its hole.
 */
export function stripeAngle(ring: XY[], holeLines: XY[][]): number {
  if (!ring.length) return 0;
  const cx = ring.reduce((n, p) => n + p.x, 0) / ring.length, cz = ring.reduce((n, p) => n + p.z, 0) / ring.length;
  let best = Infinity, angle = 0;
  for (const line of holeLines) for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], dx = b.x - a.x, dz = b.z - a.z, lengthSq = dx * dx + dz * dz;
    if (lengthSq < 1e-9) continue;
    const t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cz - a.z) * dz) / lengthSq)), distance = Math.hypot(cx - a.x - t * dx, cz - a.z - t * dz);
    if (distance < best) { best = distance; angle = Math.atan2(dz, dx); }
  }
  return angle;
}
