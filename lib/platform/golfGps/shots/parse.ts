import type { GolfCoordinate } from "../domain";
import { APEX_MAX_FEET, APEX_MIN_FEET } from "./flight";
import { isWholeScore, type HoleEnding, type HoleShots, type Lie, type Shot } from "./model";

export const MAX_SHOTS_PER_HOLE = 30;
const MAX_CLUB_LENGTH = 20;

const LIES: readonly string[] = ["tee", "fairway", "rough", "fringe", "green", "sand", "water", "penalty_area", "out_of_bounds"];

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isLie = (v: unknown): v is Lie => typeof v === "string" && LIES.includes(v);
const isNumberIn = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

/** A real spot on earth (same rules as a tee or pin marker). null = not one. */
function parseCoordinate(raw: unknown): GolfCoordinate | null {
  if (!isRecord(raw)) return null;
  const { lat, lng } = raw;
  if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90) return null;
  if (typeof lng !== "number" || !Number.isFinite(lng) || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

/** One shot. null = refuse the whole hole. Later-project fields that are invalid are dropped instead. */
function parseShot(raw: unknown): Shot | null {
  if (!isRecord(raw)) return null;
  let end: GolfCoordinate | null = null;
  if (raw.end !== null) {
    end = parseCoordinate(raw.end);
    if (!end) return null;
  }
  const lie = raw.lie;
  if (lie !== null && !isLie(lie)) return null;
  if (end === null && lie !== null) return null;
  const shot: Shot = { end, lie };

  if (raw.surface !== undefined) {
    if (raw.surface !== "trees" && raw.surface !== "bushes") return null;
    shot.surface = raw.surface;
  }
  if (raw.penalty !== undefined) {
    if (raw.penalty !== 1 && raw.penalty !== 2) return null;
    shot.penalty = raw.penalty;
  }
  if (raw.replay !== undefined) {
    if (typeof raw.replay !== "boolean") return null;
    shot.replay = raw.replay;
  }
  if (raw.drop !== undefined) {
    const drop = parseCoordinate(raw.drop);
    if (!drop) return null;
    shot.drop = drop;
  }
  if (raw.dropLie !== undefined) {
    if (!isLie(raw.dropLie)) return null;
    shot.dropLie = raw.dropLie;
  }
  if (raw.holed !== undefined) {
    if (typeof raw.holed !== "boolean") return null;
    shot.holed = raw.holed;
  }

  // Projects 2 and 3: kept when valid, dropped (not refused) when not.
  if (typeof raw.club === "string" && raw.club.length <= MAX_CLUB_LENGTH) shot.club = raw.club;
  // Shot details (flight.ts): the height slider's range and the shape slider's range.
  if (isNumberIn(raw.apexFeet, APEX_MIN_FEET, APEX_MAX_FEET)) shot.apexFeet = raw.apexFeet;
  if (isNumberIn(raw.curve, -1, 1)) shot.curve = raw.curve;
  if (raw.flight === "low" || raw.flight === "stock" || raw.flight === "high") shot.flight = raw.flight;
  if (raw.shape === "straight" || raw.shape === "fade" || raw.shape === "draw") shot.shape = raw.shape;
  if (typeof raw.curveYards === "number" && Number.isFinite(raw.curveYards)) shot.curveYards = raw.curveYards;
  if (raw.miss === "low" || raw.miss === "high") shot.miss = raw.miss;
  return shot;
}

/** A hole's saved shots from untrusted JSON. Built field by field, never spread. null = refuse it. */
export function parseHoleShots(raw: unknown): HoleShots | null {
  if (!isRecord(raw)) return null;
  const { hole, shots } = raw;
  if (typeof hole !== "number" || !Number.isInteger(hole) || hole < 1 || hole > 18) return null;
  const tee = parseCoordinate(raw.tee);
  const pin = parseCoordinate(raw.pin);
  if (!tee || !pin) return null;
  if (!Array.isArray(shots) || shots.length > MAX_SHOTS_PER_HOLE) return null;
  const parsed: Shot[] = [];
  for (const item of shots) {
    const shot = parseShot(item);
    if (!shot) return null;
    parsed.push(shot);
  }
  if (raw.ending !== null && raw.ending !== "holed" && raw.ending !== "picked_up") return null;
  const result: HoleShots = { hole, tee, pin, shots: parsed, ending: raw.ending as HoleEnding | null };
  if (raw.typedStrokes !== undefined) {
    if (typeof raw.typedStrokes !== "number" || !isWholeScore(raw.typedStrokes)) return null;
    result.typedStrokes = raw.typedStrokes;
  }
  if (raw.manual !== undefined) {
    if (typeof raw.manual !== "boolean") return null;
    result.manual = raw.manual;
  }
  return result;
}
