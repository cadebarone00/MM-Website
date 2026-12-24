import type { SavedGolfTrip } from "./golfTripCreate";

/**
 * Penalty Area rules shared by the app and the server (docs/superpowers/specs/2026-12-24-penalty-area-handoff-design.md,
 * supabase/trip_handoff.sql). The database checks all of it again; the app only hides what it would refuse.
 */

/** The name account_deletion.sql gives a deleted account's member row. */
const FORMER_MEMBER = "Former member";

/** A live hand-off request on a trip. */
export type TripHandoff = { fromProfile: string; fromName: string; toProfile: string; toName: string; leave: boolean };

/**
 * Who the organizer can hand the trip to (joined players with an account, not me), and whether Delete is allowed: only
 * when nobody else has joined, so nobody is ever left standing there (owner 2026-12-24).
 */
export function penaltyState(members: SavedGolfTrip["members"], meProfileId: string): { canDelete: boolean; eligible: { memberId: string; name: string }[] } {
  // A deleted account stays as "Former member" (account_deletion.sql step 4): never a player who can take over or block Delete.
  const eligible = members.filter((m) => m.profileId && m.profileId !== meProfileId && m.invitationStatus === "accepted" && m.role !== "organizer" && m.displayName !== FORMER_MEMBER)
    .map((m) => ({ memberId: m.id, name: m.displayName }));
  return { canDelete: eligible.length === 0, eligible };
}

/** A database error as the reply the app shows. */
export function handoffFailure(error: { code?: string; message: string }): { status: number; error: string } {
  if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01") return { status: 503, error: "Handing off trips isn't switched on yet." };
  if (error.code === "42501") return { status: 403, error: error.message };
  if (error.code === "22023") return { status: 400, error: error.message };
  if (error.code === "55000") return { status: 409, error: error.message };
  return { status: 500, error: "That didn't save. Try again." };
}
