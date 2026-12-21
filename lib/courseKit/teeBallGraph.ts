/**
 * Tee Ball Graph (graphic 1 in the HQ Graphics showroom, owner 2026-12-20): every player's tee shot on one hole, all at
 * once, each ball colored by the score that player made on the hole. This file is the math and the sample players:
 * no three.js, no React, so the app can share it later. Scene coordinates match the 3D course
 * (components/dev/scenery/scene.ts): x = east, z = south, y = up, in meters.
 */
import { stockApexFeet, type Club } from "../platform/golfGps/shots/flight";

export type ScoreBand = "eagle" | "birdie" | "par" | "bogey" | "double";
/** The legend, in the order it is shown. Colors are the owner's: yellow, red, white, grey, slate. */
export const SCORE_BANDS: { band: ScoreBand; label: string; color: string }[] = [
  { band: "eagle", label: "Eagle or better", color: "#f4c430" },
  { band: "birdie", label: "Birdie", color: "#d8362f" },
  { band: "par", label: "Par", color: "#ffffff" },
  { band: "bogey", label: "Bogey", color: "#a3a8ad" },
  { band: "double", label: "Double bogey or worse", color: "#4d5964" },
];
export const bandColor = (band: ScoreBand) => SCORE_BANDS.find((b) => b.band === band)!.color;

export function scoreBand(score: number, par: number): ScoreBand {
  const diff = score - par;
  return diff <= -2 ? "eagle" : diff === -1 ? "birdie" : diff === 0 ? "par" : diff === 1 ? "bogey" : "double";
}

/** First-name initial + last-name initial ("Collin Ross" = "CR"). One name gives one letter; no name gives "?". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  const first = words[0][0], last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** One player's tee shot on the hole, as the graphic needs it. Real trip shots take this same shape later. */
export interface TeeShot {
  id: string;
  name: string;
  club: Club;
  /** null = guessed from the length (flight.ts). */
  apexFeet: number | null;
  /** -1 to 1, negative starts left; null = straight (flight.ts). */
  curve: number | null;
  /** Where the ball finished, [lng, lat]. */
  end: [number, number];
  /** Strokes that player made on the hole. */
  score: number;
}

export type Flat = { x: number; z: number };
export type World = { x: number; y: number; z: number };

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b), mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Which balls are the main group (true) and which are strays the camera should not chase (false): a topped shot, a
 * shank. A ball is a stray when it is far from the middle of the group, measured against how spread out the group is:
 * further than 70 m AND further than 3.5 times the usual distance. Three balls or fewer are always all "main".
 * `floorM` is that 70: around a green, where everything is closer together, a smaller one is used.
 */
export function mainGroup(balls: Flat[], floorM = 70): boolean[] {
  if (balls.length <= 3) return balls.map(() => true);
  const mid = { x: median(balls.map((b) => b.x)), z: median(balls.map((b) => b.z)) };
  const away = balls.map((b) => Math.hypot(b.x - mid.x, b.z - mid.z));
  const limit = Math.max(floorM, 3.5 * median(away));
  return away.map((d) => d <= limit);
}

/** Where a point lands on the screen: x and y from -1 to 1 (y up), and whether it is in front of the camera. */
export function onScreen(eye: World, target: World, point: World, fovDegrees: number, aspect: number): { x: number; y: number; front: boolean } {
  const f = unit({ x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z });
  const r = unit({ x: -f.z, y: 0, z: f.x }); // right = forward x up, flat
  const u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x };
  const v = { x: point.x - eye.x, y: point.y - eye.y, z: point.z - eye.z };
  const depth = v.x * f.x + v.y * f.y + v.z * f.z, half = Math.tan((fovDegrees * Math.PI) / 360);
  // Behind the camera: only "which side" means anything, so x says left or right and y is 0.
  if (depth <= 0.01) return { x: Math.max(-1, Math.min(1, (v.x * r.x + v.y * r.y + v.z * r.z) / (Math.max(1, -depth) * half * aspect))), y: 0, front: false };
  return { x: (v.x * r.x + v.y * r.y + v.z * r.z) / (depth * half * aspect), y: (v.x * u.x + v.y * u.y + v.z * u.z) / (depth * half), front: true };
}
function unit(v: World): World {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

/**
 * The view at the start, the player's view (owner 2026-12-20): a few steps behind the tee at about head height, looking
 * down the hole and a little up, so every ball is seen leaving from the same spot.
 */
export function teeView(tee: Flat, toward: Flat, heightAt: (x: number, z: number) => number): { eye: World; target: World } {
  const d = heading(tee, toward), ahead = Math.min(220, Math.max(80, d.length * 0.7)), teeGround = heightAt(tee.x, tee.z);
  // Stand far enough back that the spot the balls leave from is about 13 degrees under a level view: then the spot is
  // in the lower part of the picture and there is still sky above for the shots to climb into. On a tee with higher
  // ground behind it (the camera stands on that ground) this means standing further back, up to 45 m.
  const low = Math.tan((13 * Math.PI) / 180);
  let back = 9.5, eyeY = 0;
  for (; back <= 45; back += 1.5) {
    eyeY = Math.max(teeGround, heightAt(tee.x - d.dx * back, tee.z - d.dz * back)) + 2.4;
    if ((eyeY - teeGround) / back <= low) break;
  }
  back = Math.min(back, 45);
  // Whatever the ground did, tilt so the spot sits 13 degrees under the middle of the screen.
  const down = Math.atan2(eyeY - teeGround, back) - (13 * Math.PI) / 180;
  return { eye: { x: tee.x - d.dx * back, y: eyeY, z: tee.z - d.dz * back }, target: { x: tee.x + d.dx * ahead, y: eyeY - Math.tan(down) * (ahead + back), z: tee.z + d.dz * ahead } };
}

/**
 * Where the camera drifts toward first (owner 2026-12-20: "start raising slowly to keep all the tracers in"): up and a
 * little back from the player's view, looking further down the hole and higher, by an amount that grows with the
 * highest shot. The camera never stops here: it is the bend in one slow, smooth move from the tee view to the settled one.
 */
export function riseView(start: { eye: World; target: World }, tee: Flat, toward: Flat, apexMeters: number, heightAt: (x: number, z: number) => number): { eye: World; target: World } {
  const d = heading(tee, toward), apex = Math.max(0, apexMeters), ahead = Math.min(170, Math.max(60, d.length * 0.5));
  return {
    eye: { x: start.eye.x - d.dx * 26, y: start.eye.y + 14 + apex, z: start.eye.z - d.dz * 26 },
    target: { x: tee.x + d.dx * ahead, y: heightAt(tee.x, tee.z) + apex * 0.5, z: tee.z + d.dz * ahead },
  };
}

/**
 * The view the camera settles on: above and behind the main group of balls, looking toward the green, pulled back just
 * far enough that every main ball and the green fit, with the green near the top of the screen. `balls` are the main
 * group only (strays are left out by the caller).
 */
export function settleView(balls: Flat[], tee: Flat, green: Flat, heightAt: (x: number, z: number) => number, fovDegrees: number, aspect: number): { eye: World; target: World } {
  const group = balls.length ? balls : [green];
  const mid = { x: group.reduce((s, b) => s + b.x, 0) / group.length, z: group.reduce((s, b) => s + b.z, 0) / group.length };
  // Look from the group toward the green; when the group is on the green (a par 3), look the way the hole plays.
  const toGreen = heading(mid, green), d = toGreen.length > 25 ? toGreen : heading(tee, green);
  const ground = (p: Flat): World => ({ x: p.x, y: heightAt(p.x, p.z), z: p.z });
  const mustSee = [...group.map(ground), ground(green)];
  // Aim a third of the way from the group to the green, so the balls sit low on the screen and the green high.
  const aim = { x: mid.x + (green.x - mid.x) * 0.35, z: mid.z + (green.z - mid.z) * 0.35 }, target = ground(aim);
  const pitch = (33 * Math.PI) / 180;
  let eye = target;
  for (let back = 50; back <= 1200; back *= 1.1) {
    eye = { x: aim.x - d.dx * Math.cos(pitch) * back, y: target.y + Math.sin(pitch) * back, z: aim.z - d.dz * Math.cos(pitch) * back };
    const fits = mustSee.every((p) => { const s = onScreen(eye, target, p, fovDegrees, aspect); return s.front && Math.abs(s.x) <= 0.82 && s.y <= 0.72 && s.y >= -0.78; });
    if (fits) break;
  }
  return { eye, target };
}

/** The ways the Tee Ball Graph can be watched (owner 2026-12-20). */
export const TEE_BALL_VIEWS = [
  { key: "traditional", label: "Traditional" },
  { key: "green", label: "Green view" },
  { key: "side", label: "Side view" },
  { key: "free", label: "Free roam" },
  { key: "stand", label: "Grandstands" },
] as const;
export type TeeBallView = typeof TEE_BALL_VIEWS[number]["key"];

/**
 * Green view: behind the green, raised, looking back up the hole so the balls fly toward the camera. It starts looking
 * at the middle of the flights (high enough for their tops) and drifts back and up a little while it comes down to
 * look at where the balls end up.
 */
export function greenViews(balls: Flat[], tee: Flat, green: Flat, apexMeters: number, heightAt: (x: number, z: number) => number): { start: { eye: World; target: World }; end: { eye: World; target: World } } {
  const d = heading(tee, green), group = balls.length ? balls : [green];
  const mid = { x: group.reduce((s, b) => s + b.x, 0) / group.length, z: group.reduce((s, b) => s + b.z, 0) / group.length };
  const greenY = heightAt(green.x, green.z), eye = (back: number, up: number): World => ({ x: green.x + d.dx * back, y: greenY + up, z: green.z + d.dz * back });
  const half = { x: (tee.x + mid.x) / 2, z: (tee.z + mid.z) / 2 };
  return {
    start: { eye: eye(34, 11), target: { x: half.x, y: heightAt(half.x, half.z) + Math.max(0, apexMeters) * 0.45, z: half.z } },
    end: { eye: eye(42, 15), target: { x: mid.x, y: heightAt(mid.x, mid.z), z: mid.z } },
  };
}

/**
 * Side view: off to the player's right of the hole, square to it, far enough away that the tee, the tops of the shots
 * and every main ball fit. The camera stays where it is and slowly turns from the tee end toward the balls.
 */
export function sideViews(balls: Flat[], tee: Flat, green: Flat, apexMeters: number, heightAt: (x: number, z: number) => number, fovDegrees: number, aspect: number): { start: { eye: World; target: World }; end: { eye: World; target: World } } {
  const group = balls.length ? balls : [green], apex = Math.max(0, apexMeters);
  const far = { x: group.reduce((s, b) => s + b.x, 0) / group.length, z: group.reduce((s, b) => s + b.z, 0) / group.length };
  const d = heading(tee, far), mid = { x: (tee.x + far.x) / 2, z: (tee.z + far.z) / 2 }, midY = heightAt(mid.x, mid.z);
  const ground = (p: Flat): World => ({ x: p.x, y: heightAt(p.x, p.z), z: p.z });
  const mustSee = [ground(tee), ...group.map(ground), { x: mid.x, y: midY + apex, z: mid.z }];
  const target: World = { x: mid.x, y: midY + apex * 0.35, z: mid.z };
  let eye = target;
  for (let away = Math.max(40, d.length * 0.4); away <= 1500; away *= 1.1) {
    eye = { x: mid.x - d.dz * away, y: midY + 8 + away * 0.1, z: mid.z + d.dx * away }; // right of (dx, dz) is (-dz, dx)
    if (mustSee.every((p) => { const s = onScreen(eye, target, p, fovDegrees, aspect); return s.front && Math.abs(s.x) <= 0.8 && Math.abs(s.y) <= 0.78; })) break;
  }
  const slide = (toward: Flat, part: number): World => ({ x: target.x + (toward.x - mid.x) * part, y: target.y, z: target.z + (toward.z - mid.z) * part });
  return { start: { eye, target: slide(tee, 0.18) }, end: { eye, target: slide(far, 0.14) } };
}

function heading(a: Flat, b: Flat) {
  const x = b.x - a.x, z = b.z - a.z, length = Math.hypot(x, z);
  return length > 1e-9 ? { dx: x / length, dz: z / length, length } : { dx: 0, dz: -1, length: 0 };
}

/**
 * Where an off-screen ball's pointer sits and which way it points. `x`, `y` are the ball's screen spot (-1 to 1, y up;
 * `front` false = behind the camera). Returns null when the ball is on screen. Otherwise a spot on the screen's edge
 * (same units, pulled in by `margin`) and the angle to turn an up-pointing arrow, clockwise in degrees.
 */
export function edgePointer(spot: { x: number; y: number; front: boolean }, margin = 0.1): { x: number; y: number; angle: number } | null {
  const x = spot.x;
  let y = spot.y;
  if (spot.front && Math.abs(x) <= 1 && Math.abs(y) <= 1) return null;
  if (!spot.front) y = -1.5; // behind the camera: it is back toward the bottom of the screen, on its own side
  const limit = 1 - margin, scale = Math.max(Math.abs(x) / limit, Math.abs(y) / limit, 1e-6);
  return { x: x / scale, y: y / scale, angle: (Math.atan2(x, y) * 180) / Math.PI };
}

// ---------------------------------------------------------------------------------------------------------------
// Sample players for the showroom (made up; the page says "Sample data").

const METERS_PER_DEGREE = (Math.PI * 6371008.8) / 180;
const YARD = 0.9144;
const SAMPLE_PLAYERS: { name: string; club: Club; yards: number; side: number; curve: number | null; height: number; diff: number; stray?: "topped" | "slice" }[] = [
  { name: "Wes Calloway", club: "Driver", yards: 278, side: -6, curve: -0.35, height: 1.05, diff: -1 },
  { name: "Dana Whitlock", club: "Driver", yards: 262, side: 9, curve: 0.3, height: 1, diff: 0 },
  { name: "Marcus Bell", club: "Driver", yards: 291, side: 2, curve: null, height: 1.1, diff: -2 },
  { name: "Theo Ramsey", club: "3 Wood", yards: 244, side: -14, curve: -0.5, height: 0.95, diff: 0 },
  { name: "Jonah Pruitt", club: "Driver", yards: 255, side: 21, curve: 0.6, height: 1.15, diff: 1 },
  { name: "Eli Navarro", club: "Driver", yards: 270, side: -3, curve: 0.15, height: 0.9, diff: 0 },
  { name: "Grant Okafor", club: "Hybrid", yards: 221, side: 5, curve: null, height: 1, diff: 1 },
  { name: "Reid Sandoval", club: "Driver", yards: 248, side: -24, curve: -0.7, height: 1.2, diff: 2 },
  { name: "Cole Brennan", club: "Driver", yards: 266, side: 13, curve: 0.4, height: 1, diff: -1 },
  { name: "Nate Fairbanks", club: "3 Wood", yards: 236, side: -9, curve: -0.2, height: 0.85, diff: 0 },
  { name: "Owen Tillery", club: "Driver", yards: 78, side: -7, curve: null, height: 0.08, diff: 3, stray: "topped" },
  { name: "Brooks Halloran", club: "Driver", yards: 232, side: 62, curve: 1, height: 1.25, diff: 2, stray: "slice" },
];
const PAR3_CLUBS: Club[] = ["7 Iron", "8 Iron", "6 Iron", "7 Iron", "9 Iron", "8 Iron", "6 Iron", "7 Iron", "8 Iron", "5 Iron", "7 Iron", "6 Iron"];

/**
 * Twelve made-up players' tee shots on one hole, the same every time for the same hole. `line` is the hole's line,
 * [lng, lat], tee first. Par 4s and 5s: drives land down the line (following a dogleg) with a spread left and right;
 * par 3s: shots land around the green. Two are strays on purpose (a topped shot and a big slice).
 */
export function sampleTeeShots(line: [number, number][], par: number, hole: number): TeeShot[] {
  if (line.length < 2) return [];
  const [lng0, lat0] = line[0], east = METERS_PER_DEGREE * Math.cos((lat0 * Math.PI) / 180);
  const flat = line.map(([lng, lat]) => ({ x: (lng - lng0) * east, y: (lat - lat0) * METERS_PER_DEGREE }));
  let total = 0;
  for (let i = 1; i < flat.length; i++) total += Math.hypot(flat[i].x - flat[i - 1].x, flat[i].y - flat[i - 1].y);
  /** The point `meters` down the line and the direction of the line there. */
  const along = (meters: number) => {
    let left = Math.max(0, Math.min(total, meters));
    for (let i = 1; i < flat.length; i++) {
      const a = flat[i - 1], b = flat[i], length = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= length || i === flat.length - 1) {
        const f = length > 0 ? Math.min(1, left / length) : 0, dx = length > 0 ? (b.x - a.x) / length : 0, dy = length > 0 ? (b.y - a.y) / length : 1;
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx, dy };
      }
      left -= length;
    }
    return { ...flat[0], dx: 0, dy: 1 };
  };
  // A small, repeatable wobble per hole so every hole does not look the same.
  const wobble = (i: number, salt: number) => { const n = Math.sin((hole * 131 + i * 17 + salt) * 12.9898) * 43758.5453; return n - Math.floor(n) - 0.5; };
  return SAMPLE_PLAYERS.map((p, i): TeeShot => {
    let meters: number, side: number, club = p.club, diff = p.diff;
    if (par <= 3) {
      // Around the green: most within about 12 m of the middle, the strays short or wide.
      meters = p.stray === "topped" ? total * 0.35 : total + wobble(i, 1) * 18;
      side = p.stray === "slice" ? 30 : p.side * 0.45 + wobble(i, 2) * 6;
      club = p.stray ? "6 Iron" : PAR3_CLUBS[i];
      if (diff < -1) diff = -1; // no holes-in-one in the sample
    } else {
      // Drives never run past about three quarters of the hole (a short par 4 would otherwise fly the green).
      meters = Math.min(p.yards * YARD * (1 + wobble(i, 1) * 0.06), total * (p.stray === "topped" ? 0.3 : 0.76));
      side = p.side + wobble(i, 2) * 6;
    }
    const at = along(meters), x = at.x + at.dy * side, y = at.y - at.dx * side; // right of (dx, dy) is (dy, -dx)
    return {
      id: `sample-${i + 1}`, name: p.name, club,
      apexFeet: Math.max(5, Math.round(stockApexFeet(club) * p.height)),
      curve: p.curve,
      end: [lng0 + x / east, lat0 + y / METERS_PER_DEGREE],
      score: Math.max(1, par + diff),
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Green Dispersion Graph (graphic 2, owner 2026-12-20): where every player's approach shot finished on and around the
// green. Balls only, no tracers, seen from the green view.

/**
 * The view for the Green Dispersion Graph: behind the green and well above it, looking down at it and back up the
 * hole, just far enough away that the green's middle and every main ball fit. It starts a little higher and further
 * out and eases in, so the picture is never still.
 */
export function dispersionViews(balls: Flat[], tee: Flat, green: Flat, heightAt: (x: number, z: number) => number, fovDegrees: number, aspect: number): { start: { eye: World; target: World }; end: { eye: World; target: World } } {
  const d = heading(tee, green), group = balls.length ? balls : [green];
  const xs = [green.x, ...group.map((b) => b.x)], zs = [green.z, ...group.map((b) => b.z)];
  const mid = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 }, target: World = { x: mid.x, y: heightAt(mid.x, mid.z), z: mid.z };
  const mustSee = [green, ...group].map((p): World => ({ x: p.x, y: heightAt(p.x, p.z), z: p.z }));
  const pitch = (50 * Math.PI) / 180, at = (back: number): World => ({ x: mid.x + d.dx * Math.cos(pitch) * back, y: target.y + Math.sin(pitch) * back, z: mid.z + d.dz * Math.cos(pitch) * back });
  let back = 25;
  for (; back <= 600; back *= 1.08) {
    const eye = at(back);
    if (mustSee.every((p) => { const s = onScreen(eye, target, p, fovDegrees, aspect); return s.front && Math.abs(s.x) <= 0.78 && Math.abs(s.y) <= 0.72; })) break;
  }
  return { start: { eye: at(back * 1.35), target }, end: { eye: at(back), target } };
}

/** Where the sample players' approach shots finish, in meters from the middle of the green: `long` = past it (the way the hole plays), `right` = to the player's right. */
const SAMPLE_APPROACHES: { long: number; right: number; club: Club }[] = [
  { long: -2, right: 3, club: "8 Iron" }, { long: 4, right: -5, club: "7 Iron" }, { long: 1, right: 1, club: "9 Iron" }, { long: -6, right: -3, club: "8 Iron" },
  { long: 9, right: 6, club: "6 Iron" }, { long: -4, right: 7, club: "PW" }, { long: -17, right: -8, club: "7 Iron" }, { long: 14, right: -12, club: "5 Iron" },
  { long: 3, right: -1, club: "9 Iron" }, { long: -8, right: 4, club: "8 Iron" }, { long: -31, right: 6, club: "7 Iron" }, { long: 6, right: 34, club: "6 Iron" },
];

/**
 * Twelve made-up players' approach shots on one hole (the same players and scores as the tee shots), the same every
 * time for the same hole: most on the green, a few short, long or wide, one well short and one well right.
 */
export function sampleApproachShots(line: [number, number][], par: number, hole: number): TeeShot[] {
  if (line.length < 2) return [];
  const [glng, glat] = line[line.length - 1], [plng, plat] = line[line.length - 2], east = METERS_PER_DEGREE * Math.cos((glat * Math.PI) / 180);
  const dx = (glng - plng) * east, dy = (glat - plat) * METERS_PER_DEGREE, length = Math.hypot(dx, dy) || 1, ux = dx / length, uy = dy / length;
  const wobble = (i: number, salt: number) => { const n = Math.sin((hole * 97 + i * 29 + salt) * 12.9898) * 43758.5453; return n - Math.floor(n) - 0.5; };
  return SAMPLE_PLAYERS.map((p, i): TeeShot => {
    const a = SAMPLE_APPROACHES[i], long = a.long + wobble(i, 3) * 4, right = a.right + wobble(i, 4) * 4;
    const x = ux * long + uy * right, y = uy * long - ux * right; // right of (ux, uy) is (uy, -ux)
    return { id: `sample-${i + 1}`, name: p.name, club: a.club, apexFeet: null, curve: null, end: [glng + x / east, glat + y / METERS_PER_DEGREE], score: Math.max(1, par + (par <= 3 && p.diff < -1 ? -1 : p.diff)) };
  });
}
