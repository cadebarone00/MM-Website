import { inPolygon, type KitModel, type Polygon, type XY } from "./model";

/**
 * Where the flagstick stands on a green: the middle of the putting surface by area. On a bent green whose middle
 * falls off the surface, the spot furthest from any edge instead, so the pin is never in a bunker or the rough.
 * (The day's real hole location is not known; this is the "middle of the green" every GPS distance is measured to.)
 */
export function pinSpot(rings: Polygon): XY | null {
  const outer = rings[0];
  if (!outer || outer.length < 4) return null;
  let area = 0, cx = 0, cz = 0;
  for (let i = 0; i < outer.length - 1; i++) {
    const a = outer[i], b = outer[i + 1], k = a.x * b.z - b.x * a.z;
    area += k; cx += (a.x + b.x) * k; cz += (a.z + b.z) * k;
  }
  if (Math.abs(area) < 1e-9) return null;
  const middle = { x: cx / (3 * area), z: cz / (3 * area) };
  if (inPolygon(middle, rings)) return middle;
  const xs = outer.map(p => p.x), zs = outer.map(p => p.z), minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const step = Math.max(.5, Math.max(maxX - minX, maxZ - minZ) / 60);
  let best: XY | null = null, room = -1;
  for (let x = minX; x <= maxX; x += step) for (let z = minZ; z <= maxZ; z += step) {
    const p = { x, z };
    if (!inPolygon(p, rings)) continue;
    let nearest = Infinity;
    for (const ring of rings) for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      nearest = Math.min(nearest, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
    }
    if (nearest > room) { room = nearest; best = p; }
  }
  return best;
}

/** One pin per mapped green, in kit meters. */
export function greenPins(model: Pick<KitModel, "polygons">): (XY & { featureId: string })[] {
  return model.polygons.flatMap(p => { if (p.feature.kind !== "green") return []; const spot = pinSpot(p.rings); return spot ? [{ ...spot, featureId: p.feature.id }] : []; });
}
