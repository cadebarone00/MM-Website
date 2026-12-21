/**
 * The simulator round (project_specs.md, "Phone simulator → Play a Round", owner 2026-12-20): one pretend round per
 * account, sent hole by hole from the app's GPS Scoring simulator and watched in the 3D course in HQ. Kept apart from
 * real rounds. This file is what the route does, with the database handed in, so it can be tested without one.
 */
import { parseHoleShots } from "./golfGps/shots/parse";
import type { HoleShots } from "./golfGps/shots/model";

export interface SimRound { courseRef: string; holes: HoleShots[]; updatedAt: string }
/** What the database row holds, before it is checked. */
export type SimRow = { courseRef: unknown; holes: unknown; updatedAt: unknown };
export interface GpsSimDeps {
  /** The signed-in person's profile id, or null when nobody is signed in. */
  profileId(): Promise<string | null>;
  read(profileId: string): Promise<SimRow | null | "not_set_up">;
  saveHole(profileId: string, courseRef: string, hole: HoleShots): Promise<"ok" | "not_set_up">;
  clear(profileId: string): Promise<"ok" | "not_set_up">;
}
type Reply = { status: number; body: Record<string, unknown> };

const SIGN_IN: Reply = { status: 401, body: { ok: false, error: "Sign in first." } };
export const SIM_NOT_SET_UP = "The simulator round isn't set up on the server yet. Run supabase/gps_sim_rounds.sql.";
const NOT_SET_UP: Reply = { status: 503, body: { ok: false, code: "not_set_up", error: SIM_NOT_SET_UP } };

/** A stored row as a round: every hole checked again, sorted by hole; anything unreadable is left out. */
export function simRound(row: SimRow): SimRound | null {
  if (typeof row.courseRef !== "string" || !row.courseRef || typeof row.holes !== "object" || row.holes === null || Array.isArray(row.holes)) return null;
  const holes = Object.entries(row.holes as Record<string, unknown>).flatMap(([key, value]) => {
    const hole = parseHoleShots(value);
    return hole && String(hole.hole) === key ? [hole] : [];
  }).sort((a, b) => a.hole - b.hole);
  return { courseRef: row.courseRef, holes, updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : "" };
}

/** My simulator round, or null when I have none. */
export async function handleSimGet(deps: GpsSimDeps): Promise<Reply> {
  const me = await deps.profileId();
  if (!me) return SIGN_IN;
  const row = await deps.read(me);
  if (row === "not_set_up") return NOT_SET_UP;
  return { status: 200, body: { ok: true, round: row ? simRound(row) : null } };
}

/** Saves one hole into my simulator round. Body: { courseRef, hole }. */
export async function handleSimPut(deps: GpsSimDeps, body: unknown): Promise<Reply> {
  const me = await deps.profileId();
  if (!me) return SIGN_IN;
  const input = (typeof body === "object" && body !== null ? body : {}) as { courseRef?: unknown; hole?: unknown };
  const courseRef = typeof input.courseRef === "string" ? input.courseRef.trim() : "";
  if (!courseRef || courseRef.length > 120) return { status: 400, body: { ok: false, error: "Pick a course first." } };
  const hole = parseHoleShots(input.hole ?? null);
  if (!hole) return { status: 400, body: { ok: false, error: "Those shots don't look right." } };
  return (await deps.saveHole(me, courseRef, hole)) === "not_set_up" ? NOT_SET_UP : { status: 200, body: { ok: true } };
}

/** Empties my simulator round. */
export async function handleSimDelete(deps: GpsSimDeps): Promise<Reply> {
  const me = await deps.profileId();
  if (!me) return SIGN_IN;
  return (await deps.clear(me)) === "not_set_up" ? NOT_SET_UP : { status: 200, body: { ok: true } };
}
