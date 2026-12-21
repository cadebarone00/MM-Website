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
  /** People on the ground that may be drawn at once (around the hole being looked at), so a packed course stays smooth. */
  budget: 6000,
} as const;
/**
 * A packed moment has this many times the people of a quiet one (owner 2026-12-20: "like a Ryder Cup"). The number set
 * on an area or a walkway is its QUIET crowd; the Crowd slider runs from that (quiet) up to this many times it (packed).
 */
export const PACKED_TIMES = 10;
/** The Crowd slider's share (0 to 1) as a share of the packed crowd: 0 = nobody, 0.1 = quiet, 1 = packed. */
export const CROWD_QUIET_SHARE = 1 / PACKED_TIMES;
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
export interface Walker { along: number; side: number; way: 1 | -1; speed: number; phase: number; /** Held at a closed crossing right now. */ waiting?: boolean }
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

// ---------------------------------------------------------------------------------------------------------------
// Joined walkways (owner 2026-12-20): walkways whose ends touch are one network. A walker that reaches a joined end
// carries on down the walkway it is joined to; at a loose end it leaves the picture and someone arrives at another
// loose end somewhere on the course.

/** How busy a walkway is: `people` (0 to 150) means that many walkers on every 500 m of it. */
export const walkerCount = (lengthM: number, people: number) => Math.max(0, Math.round((lengthM / 500) * people));
/** The same thing for a person to read: walkers per 100 yards. */
export const perHundredYards = (people: number) => Math.round((people / 500) * 91.44 * 10) / 10;

/** The nearest spot on a line to a point: how far away it is and how far along the line. */
export function nearestOnLine(line: readonly XZ[], p: XZ): { distance: number; along: number } {
  let best = { distance: Infinity, along: 0 }, run = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz, len = Math.sqrt(len2);
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2)) : 0;
    const d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
    if (d < best.distance) best = { distance: d, along: run + len * t };
    run += len;
  }
  if (line.length === 1) best = { distance: Math.hypot(p.x - line[0].x, p.z - line[0].z), along: 0 };
  return best;
}

/** Where a walker goes on from one end of a walkway: onto walkway `line`, `along` meters down it, heading `way` (0 = either way: it joined in the middle). */
export interface WalkwayLink { line: number; along: number; way: 1 | -1 | 0 }
/**
 * For every walkway, what its start (index 0) and its end (index 1) are joined to: any other walkway that passes
 * within `snapM` of that end. Joined at the other one's start = carry on down it; at its end = walk it backwards; in
 * its middle = either way.
 */
export function joinWalkways(lines: readonly (readonly XZ[])[], snapM = 1.5): [WalkwayLink[], WalkwayLink[]][] {
  const lengths = lines.map((l) => measureLine(l).length);
  return lines.map((line, i) => ([0, 1] as const).map((endIndex) => {
    const end = endIndex === 0 ? line[0] : line[line.length - 1], links: WalkwayLink[] = [];
    if (!end) return links;
    lines.forEach((other, j) => {
      if (j === i || other.length < 2) return;
      const near = nearestOnLine(other, end);
      if (near.distance > snapM) return;
      const atStart = near.along <= snapM, atEnd = near.along >= lengths[j] - snapM;
      links.push({ line: j, along: atStart ? 0 : atEnd ? lengths[j] : near.along, way: atStart ? 1 : atEnd ? -1 : 0 });
    });
    return links;
  }) as [WalkwayLink[], WalkwayLink[]]);
}

/** A walker on the network: which walkway it is on, plus everything a walker has. */
export interface NetworkWalker extends Walker { line: number }
/**
 * Moves a network walker on by `seconds`. Past a joined end it carries on down a joined walkway (picked by `random`);
 * past a loose end it arrives at another loose end of the network (any walkway). Returns how visible it is: it shrinks
 * away over the last 3 m before a loose end and grows over the first 3 m after one; joined ends do not fade.
 */
export function stepNetworkWalker(w: NetworkWalker, lengths: readonly number[], links: readonly [WalkwayLink[], WalkwayLink[]][], seconds: number, random: () => number, gates: readonly (readonly Crossing[])[] = []): number {
  const length = lengths[w.line] ?? 0;
  if (length <= 0) return 0;
  // Crossings (owner 2026-12-20): while shots are being hit on a hole its crossings are closed. Nobody steps onto a
  // closed crossing: walkers stop a few meters short of it and wait. Anyone already on it hurries off.
  let step = w.way * w.speed * seconds;
  w.waiting = false;
  for (const gate of gates[w.line] ?? []) {
    if (!gate.closed) continue;
    if (w.along > gate.from && w.along < gate.to) { step *= 1.7; break; }
    const back = 1 + ((w.phase * 7.3) % 1) * 6, stopAt = w.way > 0 ? gate.from - back : gate.to + back;
    const coming = w.way > 0 ? w.along <= gate.from && w.along + step > stopAt : w.along >= gate.to && w.along + step < stopAt;
    if (coming) { step = w.way > 0 ? Math.max(0, stopAt - w.along) : Math.min(0, stopAt - w.along); w.waiting = true; break; }
  }
  w.along += step;
  if (w.along > length || w.along < 0) {
    const over = w.along > length ? w.along - length : -w.along, joined = links[w.line]?.[w.along > length ? 1 : 0] ?? [];
    if (joined.length) {
      const to = joined[Math.floor(random() * joined.length) % joined.length];
      w.line = to.line; w.way = to.way === 0 ? (random() < 0.5 ? 1 : -1) : to.way;
      w.along = Math.max(0, Math.min(lengths[to.line] ?? 0, to.along + w.way * over));
    } else {
      // A loose end: leave here, arrive at some loose end (this one's other end included).
      const loose: { line: number; end: 0 | 1 }[] = [];
      links.forEach((pair, line) => { if ((lengths[line] ?? 0) > 0) for (const end of [0, 1] as const) if (pair[end].length === 0) loose.push({ line, end }); });
      const at = loose.length ? loose[Math.floor(random() * loose.length) % loose.length] : { line: w.line, end: (w.along > length ? 0 : 1) as 0 | 1 };
      w.line = at.line; w.way = at.end === 0 ? 1 : -1; w.along = at.end === 0 ? over : (lengths[at.line] ?? 0) - over;
    }
  }
  const here = lengths[w.line] ?? 0, pair = links[w.line];
  const fromStart = pair && pair[0].length ? Infinity : w.along, fromEnd = pair && pair[1].length ? Infinity : here - w.along;
  return Math.max(0, Math.min(1, Math.min(fromStart, fromEnd) / 3));
}

/** How far a point is from a line of points (a hole's line), for "only the people near the hole being looked at". */
export const distanceToLine = (line: readonly XZ[], p: XZ) => line.length ? nearestOnLine(line, p).distance : Infinity;
/** People further than this from the hole being looked at are not drawn. */
export const FOCUS_REACH_M = 170;

// ---------------------------------------------------------------------------------------------------------------
// Crossings (owner 2026-12-20): a part of a walkway that crosses a hole. People use it to get across, but not while
// shots are being hit on that hole.

/** One crossing on a walkway: from and to in meters along it, and whether it is closed right now. */
export interface Crossing { from: number; to: number; closed: boolean }
/** A walkway's parts are the stretches between its points: part 0 runs from point 0 to point 1. Tidies a list of them. */
export function tidyCrossings(raw: unknown, points: number): number[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < points - 1))].sort((a, b) => a - b);
}
/** The crossings of a line as stretches along it (parts next to each other become one crossing). All open. */
export function crossingSpans(line: readonly XZ[], parts: readonly number[]): Crossing[] {
  const starts: number[] = [0];
  for (let i = 1; i < line.length; i++) starts.push(starts[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
  const spans: Crossing[] = [];
  for (const part of tidyCrossings([...parts], line.length)) {
    const last = spans[spans.length - 1];
    if (last && Math.abs(last.to - starts[part]) < 1e-9) last.to = starts[part + 1];
    else spans.push({ from: starts[part], to: starts[part + 1], closed: false });
  }
  return spans;
}
/** How long each part of a walkway is, in meters, from its [lng, lat] points. */
export function partLengths(path: readonly (readonly [number, number])[]): number[] {
  const meters = (Math.PI * 6371008.8) / 180;
  return path.slice(1).map((p, i) => Math.hypot((p[0] - path[i][0]) * meters * Math.cos((p[1] * Math.PI) / 180), (p[1] - path[i][1]) * meters));
}
/** A crossing belongs to a hole when its middle is within this many meters of that hole's line. */
export const CROSSING_REACH_M = 70;
