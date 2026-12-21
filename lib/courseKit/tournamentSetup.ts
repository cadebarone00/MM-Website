import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import type { CourseMapFeature, Position } from "../platform/golfGps/courseMap/features";
import { insideFeature, polygonsOf } from "../platform/golfGps/shots/lie";
import { GRANDSTAND_PRESETS, grandstandSpec, type GrandstandSpec } from "./grandstands";
import { pieceSponsor, tidySponsor, type SponsorChoice } from "./sponsors";
import type { Structure } from "./tournament";
import { savedVideoBoard, videoBoardSpec, type VideoBoardSpec } from "./videoBoard";
import { CROWD_DEFAULTS, CROWD_LIMITS, isCrowdKind, minPoints, pathMiddle, tidyCrossings, tidyPeople, tidyWidth } from "./crowd";

/**
 * A course's saved tournament layout: the grandstands and other pieces placed by hand in the HQ 3D tab
 * (spec: docs/superpowers/specs/2026-12-19-tournament-builder-design.md). One layout per course. Rules only, no drawing.
 */
export const PIECE_KINDS = ["grandstand", "hospitality_tent", "leaderboard", "video_board", "tv_tower", "flags", "tee_backdrop", "crowd_area", "walkway", "tee_spot", "pin_spot"] as const;
export type PieceKind = typeof PIECE_KINDS[number];
export type SetupTheme = "maroonMasters" | "balata";

/** What a grandstand's view is aimed at on a hole. */
export const LOOK_ATS = ["tee", "fairway", "green"] as const;
export type LookAt = typeof LOOK_ATS[number];
/** A hole a grandstand watches, and what it looks at there. */
export interface StandView { hole: number; lookAt: LookAt }
/** Most holes a course layout can name when the course's own hole count isn't known. */
const MOST_HOLES = 36;

export interface SetupPiece {
  id: string;
  kind: PieceKind;
  /** [lng, lat] of the piece's middle. */
  position: Position;
  /** Clockwise seen from above; 0 faces north. Kept in 0 to 360. */
  rotationDeg: number;
  /** Meters up (or down, below zero) from where the piece settles on the ground by itself. */
  lift: number;
  /** A grandstand's own settings. */
  stand?: GrandstandSpec;
  /** Grandstands only: the holes it watches, sorted by hole, absent when none. */
  views?: StandView[];
  /** An electronic leaderboard's own settings: size, side panels and their sponsors, skirted base. */
  board?: VideoBoardSpec;
  /**
   * A tee spot or a pin spot (owner 2026-12-20): the hole it is for. It says where that hole is played from and where
   * its hole is cut, for the graphics, until a real round brings its own. One tee and one pin a hole.
   */
  hole?: number;
  /**
   * Walking people (lib/courseKit/crowd.ts). A crowd area's outline or a walkway's line, [lng, lat] points; `position`
   * is their middle. `people` = how many stand or stroll there; `widthM` = how far a walkway's people spread to each side.
   */
  path?: Position[];
  people?: number;
  widthM?: number;
  /** A walkway's parts that cross a hole (part 0 = point 0 to point 1). People do not step onto them while shots are being hit there. */
  crossings?: number[];
  size?: "small" | "medium" | "large";
  lengthM?: number;
  /**
   * What the piece's sponsor spots show: "none", "balata", "maroonMasters", "both" (grandstands only) or a sponsor's id
   * (lib/courseKit/sponsors.ts). Missing on pieces saved before sponsor spots: they keep their old look (pieceSponsor).
   */
  sponsor?: SponsorChoice;
}
export interface TournamentSetup {
  name: string;
  theme: SetupTheme;
  /** The course's official tournament setup. */
  official: boolean;
  /** Shown by default wherever the 3D course is shown. */
  show: boolean;
  pieces: SetupPiece[];
  /** Goes up on every save. 0 = never saved. */
  version: number;
}
export type SetupInput = Omit<TournamentSetup, "version"> & { expectedVersion: number };

export const SETUP_LIMITS = { lift: [-4, 4], pieces: 200, name: 60, reachM: 300 } as const;
export const EMPTY_SETUP: TournamentSetup = { name: "Maroon Masters", theme: "maroonMasters", official: true, show: true, pieces: [], version: 0 };

/** What was sent is not a layout. The message can be shown as is. */
export class SetupInputError extends Error { constructor(message: string) { super(message); this.name = "SetupInputError"; } }

const SIZES = ["small", "medium", "large"] as const;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round = (v: number, step: number) => Math.round(v / step) * step;

/** Keeps a turn inside 0 to 360 and a lift inside its limits, both on tidy steps. */
export const tidyRotation = (deg: number) => { const r = round(((deg % 360) + 360) % 360, .1); return r >= 360 ? 0 : Number(r.toFixed(1)); };
export const tidyLift = (m: number) => Number(clamp(round(m, .01), SETUP_LIMITS.lift[0], SETUP_LIMITS.lift[1]).toFixed(2));

/** Checks a grandstand's views: whole hole numbers on this course, a known thing to look at, each hole once. Sorted by hole; empty = none. */
function parseViews(raw: unknown, holeCount: number): StandView[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) throw new SetupInputError("A grandstand's views aren't valid.");
  const seenHoles = new Set<number>();
  const views = raw.map((v): StandView => {
    if (!isObject(v) || !Number.isInteger(v.hole) || (v.hole as number) < 1 || !LOOK_ATS.includes(v.lookAt as LookAt)) throw new SetupInputError("A grandstand's views aren't valid.");
    const hole = v.hole as number;
    if (hole > holeCount) throw new SetupInputError(`Hole ${hole} isn't on this course.`);
    if (seenHoles.has(hole)) throw new SetupInputError(`A grandstand watches hole ${hole} twice.`);
    seenHoles.add(hole);
    return { hole, lookAt: v.lookAt as LookAt };
  });
  return views.length > 0 ? views.sort((a, b) => a.hole - b.hole) : undefined;
}

function parsePiece(raw: unknown, seen: Set<string>, holeCount: number): SetupPiece {
  if (!isObject(raw)) throw new SetupInputError("A piece isn't valid.");
  const { id, kind, position, rotationDeg, lift } = raw;
  if (typeof id !== "string" || !/^[a-z0-9-]{6,40}$/i.test(id) || seen.has(id)) throw new SetupInputError("A piece has a bad or repeated id.");
  seen.add(id);
  if (!PIECE_KINDS.includes(kind as PieceKind)) throw new SetupInputError("Unknown kind of piece.");
  if (!Array.isArray(position) || position.length !== 2 || !finite(position[0]) || !finite(position[1])
    || Math.abs(position[0]) > 180 || Math.abs(position[1]) > 90 || (position[0] === 0 && position[1] === 0)) throw new SetupInputError("A piece isn't on the map.");
  if (!finite(rotationDeg) || !finite(lift)) throw new SetupInputError("A piece's turn or height isn't a number.");
  const piece: SetupPiece = { id, kind: kind as PieceKind, position: [position[0], position[1]], rotationDeg: tidyRotation(rotationDeg), lift: tidyLift(lift) };
  if (piece.kind === "grandstand") {
    piece.stand = grandstandSpec(isObject(raw.stand) ? raw.stand as Partial<GrandstandSpec> : {});
    const views = parseViews(raw.views, holeCount);
    if (views) piece.views = views;
  } else if (piece.kind === "tee_spot" || piece.kind === "pin_spot") {
    if (!Number.isInteger(raw.hole) || (raw.hole as number) < 1 || (raw.hole as number) > holeCount) throw new SetupInputError(piece.kind === "pin_spot" ? "A pin isn't on a hole of this course." : "A tee isn't on a hole of this course.");
    piece.hole = raw.hole as number;
  } else if (piece.kind === "video_board") {
    piece.board = savedVideoBoard(raw.board);
  } else if (isCrowdKind(piece.kind)) {
    const path = raw.path;
    if (!Array.isArray(path) || path.length < minPoints(piece.kind) || path.length > CROWD_LIMITS.points
      || !path.every((p) => Array.isArray(p) && p.length === 2 && finite(p[0]) && finite(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90))
      throw new SetupInputError(piece.kind === "walkway" ? "A walkway needs 2 to 60 points on the map." : "A crowd area needs 3 to 60 points on the map.");
    piece.path = path.map((p) => [p[0], p[1]] as Position);
    piece.position = pathMiddle(piece.path); piece.rotationDeg = 0; piece.lift = 0;
    piece.people = tidyPeople(raw.people, piece.kind === "walkway" ? CROWD_DEFAULTS.walkwayPeople : CROWD_DEFAULTS.areaPeople);
    if (piece.kind === "walkway") {
      piece.widthM = tidyWidth(raw.widthM);
      const crossings = tidyCrossings(raw.crossings, piece.path.length);
      if (crossings.length) piece.crossings = crossings;
    }
  } else {
    if (SIZES.includes(raw.size as typeof SIZES[number])) piece.size = raw.size as SetupPiece["size"];
    if (finite(raw.lengthM)) piece.lengthM = clamp(raw.lengthM, 3, 60);
  }
  // A sponsor that isn't one is dropped, not refused, so a page from before sponsor spots can still save.
  const sponsor = tidySponsor(raw.sponsor, piece.kind);
  if (sponsor !== undefined) piece.sponsor = sponsor;
  return piece;
}

/** Checks a layout sent for saving and tidies its numbers. Throws SetupInputError on anything that isn't one. */
export function parseSetupInput(raw: unknown, holeCount = MOST_HOLES): SetupInput {
  if (!isObject(raw)) throw new SetupInputError("That isn't a layout.");
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length < 1 || name.length > SETUP_LIMITS.name) throw new SetupInputError(`Give the layout a name of 1 to ${SETUP_LIMITS.name} letters.`);
  if (raw.theme !== "maroonMasters" && raw.theme !== "balata") throw new SetupInputError("Pick a look: Maroon Masters or Balata.");
  if (typeof raw.official !== "boolean" || typeof raw.show !== "boolean") throw new SetupInputError("That isn't a layout.");
  if (!Array.isArray(raw.pieces)) throw new SetupInputError("That isn't a layout.");
  if (raw.pieces.length > SETUP_LIMITS.pieces) throw new SetupInputError(`A course can hold ${SETUP_LIMITS.pieces} pieces at most.`);
  if (!Number.isInteger(raw.expectedVersion) || (raw.expectedVersion as number) < 0) throw new SetupInputError("That isn't a layout.");
  const seen = new Set<string>();
  const pieces = raw.pieces.map((p) => parsePiece(p, seen, Math.min(holeCount, MOST_HOLES)));
  // One tee and one pin a hole: a later one replaces an earlier one.
  const lastMark = new Map<string, number>();
  pieces.forEach((p, i) => { if (p.kind === "tee_spot" || p.kind === "pin_spot") lastMark.set(`${p.kind}:${p.hole}`, i); });
  return { name, theme: raw.theme, official: raw.official, show: raw.show, pieces: pieces.filter((p, i) => (p.kind !== "tee_spot" && p.kind !== "pin_spot") || lastMark.get(`${p.kind}:${p.hole}`) === i), expectedVersion: raw.expectedVersion as number };
}

/** The pieces close enough to a hole to be drawn while looking at it. A hole with no line drawn yet shows them all. */
export function piecesNear(view: CourseView, pieces: SetupPiece[], hole: number): SetupPiece[] {
  const feature = view.holes.find((h) => h.number === hole)?.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
  const line = feature?.geometry.type === "LineString" ? feature.geometry.coordinates : [];
  if (line.length < 2) return pieces;
  const meters = Math.PI * 6371008.8 / 180, c = Math.cos(line[0][1] * Math.PI / 180);
  const flat = ([lng, lat]: Position) => ({ x: (lng - line[0][0]) * meters * c, z: (lat - line[0][1]) * meters });
  const path = line.map(flat);
  return pieces.filter((piece) => {
    const p = flat(piece.position);
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z;
      const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz) <= SETUP_LIMITS.reachM) return true;
    }
    return false;
  });
}

export interface HoleEnds { hole: number; tee: Position; green: Position }

/** Each hole's tee and green, taken as the first and last point of its hole line. Holes without a line of 2+ points are left out. */
export function viewTargets(view: CourseView): HoleEnds[] {
  const ends: HoleEnds[] = [];
  for (const h of view.holes) {
    const feature = h.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
    const line = feature?.geometry.type === "LineString" ? feature.geometry.coordinates : [];
    if (line.length >= 2) ends.push({ hole: h.number, tee: line[0], green: line[line.length - 1] });
  }
  return ends;
}

/** The view a newly dropped grandstand should start with: the tee or green nearest it, by real ground distance. Never "fairway". */
export function suggestView(ends: HoleEnds[], position: Position): { view: StandView; target: Position } | null {
  const meters = Math.PI * 6371008.8 / 180, c = Math.cos(position[1] * Math.PI / 180);
  let best: { view: StandView; target: Position } | null = null, bestDistance = Infinity;
  for (const end of ends) for (const lookAt of ["tee", "green"] as const) {
    const target = end[lookAt], d = Math.hypot((target[0] - position[0]) * meters * c, (target[1] - position[1]) * meters);
    if (d < bestDistance) { bestDistance = d; best = { view: { hole: end.hole, lookAt }, target }; }
  }
  return best;
}

/** True only when the course has a boundary drawn and the spot is inside none of its boundary shapes. */
export function outsideBoundary(view: CourseView, position: Position): boolean {
  const boundaries = new Map<string, CourseMapFeature>();
  for (const h of view.holes) for (const f of h.features) if (f.kind === "course_boundary" && polygonsOf(f).length > 0) boundaries.set(f.id, f);
  if (boundaries.size === 0) return false;
  const point = { lat: position[1], lng: position[0] };
  return ![...boundaries.values()].some((b) => insideFeature(point, b));
}

/** Holes whose grandstands are full no matter who is playing them (owner 2026-12-20). A setting per layout later; these for now. */
export const ALWAYS_FULL_HOLES: readonly number[] = [1, 16, 17, 18];

const SAMPLE_ROWS = [{ name: "Player A", score: -3 }, { name: "Player B", score: 0 }, { name: "Player C", score: 2 }];

/**
 * A saved piece as the 3D renderer takes it. Hand-placed, so it is never hidden for being close to a green or fairway.
 * `theme` is the layout's look: a piece saved before sponsor spots shows that look's name, as it always did.
 */
export function pieceStructure(piece: SetupPiece, theme: SetupTheme = EMPTY_SETUP.theme): Structure {
  return {
    id: piece.id, type: piece.kind, position: piece.position, rotationDeg: piece.rotationDeg, lift: piece.lift, placed: true,
    ...(piece.stand && { stand: piece.stand }), ...(piece.board && { board: piece.board }), ...(piece.size && { size: piece.size }),
    ...(piece.hole !== undefined && { hole: piece.hole }),
    ...(piece.path && { path: piece.path }), ...(piece.crossings?.length && { crossings: piece.crossings }), ...(piece.people !== undefined && { people: piece.people }), ...(piece.widthM !== undefined && !piece.lengthM && { widthM: piece.widthM }), ...(piece.lengthM !== undefined && { lengthM: piece.lengthM }),
    ...(piece.kind === "leaderboard" && { rows: SAMPLE_ROWS }),
    ...(piece.kind === "grandstand" && piece.views?.some((v) => ALWAYS_FULL_HOLES.includes(v.hole)) && { fullAlways: true }),
    sponsor: pieceSponsor(piece, theme),
  };
}

export type PieceTemplate = Omit<SetupPiece, "id" | "position" | "rotationDeg" | "lift">;
/** Everything that can be placed: the ready-made stands, then the other tournament pieces. Every new piece starts plain. */
export const PIECE_CHOICES: { key: string; label: string; make(): PieceTemplate }[] = [
  ...GRANDSTAND_PRESETS.map((preset) => ({ key: preset.key, label: preset.label, make: (): PieceTemplate => ({ kind: "grandstand", stand: { ...preset.spec }, sponsor: "none" }) })),
  { key: "tent", label: "Hospitality tent", make: () => ({ kind: "hospitality_tent", size: "large", sponsor: "none" }) },
  { key: "tent-small", label: "Small tent", make: () => ({ kind: "hospitality_tent", size: "small", sponsor: "none" }) },
  { key: "video-board", label: "Video leaderboard", make: () => ({ kind: "video_board", board: videoBoardSpec(), sponsor: "none" }) },
  { key: "video-board-base", label: "Big video board on a base", make: () => ({ kind: "video_board", board: videoBoardSpec({ scale: 1.6, base: true }), sponsor: "none" }) },
  { key: "leaderboard", label: "Leaderboard", make: () => ({ kind: "leaderboard", sponsor: "none" }) },
  { key: "tv-tower", label: "TV tower", make: () => ({ kind: "tv_tower", sponsor: "none" }) },
  { key: "flags", label: "Flag row", make: () => ({ kind: "flags", lengthM: 10, sponsor: "none" }) },
  { key: "tee-backdrop", label: "Tee backdrop", make: () => ({ kind: "tee_backdrop", lengthM: 6, sponsor: "none" }) },
];

/** The tee and the pin set for a hole in the layout, [lng, lat] each, when there is one. */
export function holeMarks(pieces: readonly SetupPiece[] | undefined, hole: number): { tee?: Position; pin?: Position } {
  const marks: { tee?: Position; pin?: Position } = {};
  for (const p of pieces ?? []) {
    if (p.hole !== hole) continue;
    if (p.kind === "tee_spot") marks.tee = p.position; else if (p.kind === "pin_spot") marks.pin = p.position;
  }
  return marks;
}
/**
 * A hole's line with the set tee as its first point and the set pin as its last, so everything played along it (the
 * graphics, the sample shots) starts at that tee and finishes at that pin. Without marks it is the line as drawn.
 */
export function markedLine<P extends readonly [number, number] | Position>(line: readonly P[], marks: { tee?: Position; pin?: Position }): [number, number][] {
  const out = line.map((p) => [p[0], p[1]] as [number, number]);
  if (out.length < 2) return out;
  if (marks.tee) out[0] = [marks.tee[0], marks.tee[1]];
  if (marks.pin) out[out.length - 1] = [marks.pin[0], marks.pin[1]];
  return out;
}
