import type { GolfCoordinate } from "./golfGps/domain";
import { distanceMeters } from "./golfGps/distance";
import { parseHoleShots } from "./golfGps/shots/parse";
import type { HoleShots } from "./golfGps/shots/model";

/**
 * The website replay's one read (design .superpowers/sdd/gps-replay/design.md, "Replay on the computer"): the signed-in
 * golfer's most recent saved GPS shots for one hole of a Play round, on the course the page names. Pure: the route
 * hands in `deps`, so tests need no server. Whose shots = the login only; nothing in the query chooses that.
 * round_hole_shots has no course column, so "on this course" = the hole's tee lies within NEAR_METERS of `near`.
 */
export interface RoundReplayDeps {
  /** null = signed out. */
  profileId(): Promise<string | null>;
  /** This golfer's saved rows for `hole` on Play rounds, newest first, at most `limit`. "not_set_up" = table missing. */
  latestShots(profileId: string, hole: number, limit: number): Promise<ReplayRow[] | "not_set_up">;
}
/** One saved row, untrusted until checked. */
export type ReplayRow = { roundId: unknown; shots: unknown; updatedAt: unknown };
export type Replay = { hole: HoleShots; updatedAt: string; roundId: string };

export const REPLAY_ROWS = 10;
export const NEAR_METERS = 1500;

type Reply = { status: number; body: unknown };
const fail = (status: number, error: string): Reply => ({ status, body: { ok: false, error } });
const LOAD_FAILED = "Couldn't load your shots. Try again.";

/** "lat,lng" as a real spot on earth. null = not one. */
export function parseNear(raw: string | null): GolfCoordinate | null {
  const parts = (raw ?? "").split(",");
  if (parts.length !== 2 || parts.some((p) => p.trim() === "")) return null;
  const [lat, lng] = parts.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

function parseHole(raw: string | null): number | null {
  if (!raw || !/^\d{1,2}$/.test(raw)) return null;
  const hole = Number(raw);
  return hole >= 1 && hole <= 18 ? hole : null;
}

/** The first row that is a valid save of this hole, with a real id and time, whose tee is near the course. */
export function pickReplay(rows: ReplayRow[], hole: number, near: GolfCoordinate): Replay | null {
  for (const row of rows) {
    if (typeof row.roundId !== "string" || !row.roundId || typeof row.updatedAt !== "string" || !row.updatedAt) continue;
    const shots = parseHoleShots(row.shots);
    if (!shots || shots.hole !== hole) continue;
    if (distanceMeters(shots.tee, near) > NEAR_METERS) continue;
    return { hole: shots, updatedAt: row.updatedAt, roundId: row.roundId };
  }
  return null;
}

/** GET ?hole=<1..18>&near=<lat>,<lng>. Any dep that throws answers JSON 500, never a crash. */
export async function handleReplayGet(deps: RoundReplayDeps, query: URLSearchParams): Promise<Reply> {
  try {
    const profileId = await deps.profileId();
    if (!profileId) return fail(401, "Sign in first.");
    const hole = parseHole(query.get("hole"));
    if (hole === null) return fail(400, "Pick a hole from 1 to 18.");
    const near = parseNear(query.get("near"));
    if (!near) return fail(400, "Send a spot near the course.");
    const rows = await deps.latestShots(profileId, hole, REPLAY_ROWS);
    if (rows === "not_set_up") return fail(503, LOAD_FAILED);
    return { status: 200, body: { ok: true, replay: pickReplay(rows, hole, near) } };
  } catch (error) {
    console.error("Round replay load failed:", error instanceof Error ? error.message : error);
    return fail(500, LOAD_FAILED);
  }
}
