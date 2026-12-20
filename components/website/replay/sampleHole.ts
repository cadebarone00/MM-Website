import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";

/**
 * Sample shots for the replay's demo mode (?demo=1, coordinator 2026-12-20): a made-up but believable par 4 played on
 * the hole's own line from the hole file, so the page can be seen before any real hole is plotted. Pure.
 */

const EARTH_RADIUS_METERS = 6_371_008.8; // same as distance.ts
const DEG = (Math.PI / 180) * EARTH_RADIUS_METERS;

/**
 * The spot `along` meters down the hole line (walked by distance, segment by segment; past the end it carries on along
 * the last segment) and `side` meters off it: positive = RIGHT, as seen from the tee looking down the hole.
 */
export function pointOnLine(line: [number, number][], along: number, side: number): GolfCoordinate {
  const [lng0, lat0] = line[0];
  const cos = Math.cos((lat0 * Math.PI) / 180);
  const xy = line.map(([lng, lat]) => [(lng - lng0) * cos * DEG, (lat - lat0) * DEG] as const);
  let left = along, at: readonly [number, number] = xy[0], dir: readonly [number, number] = [0, 1];
  for (let i = 1; i < xy.length; i++) {
    const a = xy[i - 1], b = xy[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-9) continue;
    dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const last = i === xy.length - 1;
    if (left <= len || last) { at = [a[0] + dir[0] * left, a[1] + dir[1] * left]; left = 0; break; }
    left -= len;
  }
  // Right of (east, north) direction (dx, dy) is (dy, -dx).
  const x = at[0] + dir[1] * side, y = at[1] - dir[0] * side;
  return { lat: lat0 + y / DEG, lng: lng0 + x / (cos * DEG) };
}

/** Length of the hole line in meters (same flat measure as pointOnLine). */
export function lineLength(line: [number, number][]): number {
  const cos = Math.cos((line[0][1] * Math.PI) / 180);
  let total = 0;
  for (let i = 1; i < line.length; i++) total += Math.hypot((line[i][0] - line[i - 1][0]) * cos * DEG, (line[i][1] - line[i - 1][1]) * DEG);
  return total;
}

/** Five shots, holed: driver, 7 iron, sand wedge onto the green, two putts. Tee = the line's first point, pin = its last. */
export function sampleHole(holeLine: [number, number][], hole: number): HoleShots {
  const length = lineLength(holeLine);
  const [teeLng, teeLat] = holeLine[0], [pinLng, pinLat] = holeLine[holeLine.length - 1];
  const pin = { lat: pinLat, lng: pinLng };
  return {
    hole, tee: { lat: teeLat, lng: teeLng }, pin, ending: "holed",
    shots: [
      { end: pointOnLine(holeLine, length * 0.62, 12), lie: "rough", club: "Driver", apexFeet: 98, curve: -0.6 },
      { end: pointOnLine(holeLine, length - 18, -6), lie: "fairway", club: "7 Iron", apexFeet: 88, curve: 0.35 },
      { end: pointOnLine(holeLine, length + 4, 2), lie: "green", club: "SW", apexFeet: 55, curve: 0 },
      { end: pointOnLine(holeLine, length - 0.6, 0), lie: "green" },
      { end: pin, lie: "green", holed: true },
    ],
  };
}
