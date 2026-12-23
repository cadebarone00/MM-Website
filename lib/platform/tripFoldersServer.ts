import "server-only";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { isGolfTripId, type GolfTripSummary } from "./golfTripCreate";
import { getUserGolfTripsForProfile } from "./golfTripsServer";
import { archiveEditions, canAddList } from "./tripFolders";

/**
 * Trip History (docs/superpowers/specs/2026-12-23-trip-folders-editions-design.md): the trip's folder, the editions the
 * viewer is in, and (organizer) the Archive trips they can add. Moves and the edition name go through
 * supabase/trip_folders.sql, which checks every rule again.
 */
export type TripFolderReply = {
  ok: true; folder: { id: string; name: string; organizer: boolean; editions: GolfTripSummary[]; canAdd: GolfTripSummary[] };
};

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status, headers });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
const notInstalled = (code: string | undefined) => code === "PGRST202" || code === "42883";

async function viewer(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status === "signed-out") return { ok: false as const, error: fail(401, "Log in first.") };
  const profileId = tripProfileId(current);
  if (!profileId) return { ok: false as const, error: fail(403, "Set up your profile first.") };
  const list = await getUserGolfTripsForProfile(current);
  if (list.status !== "ok") return { ok: false as const, error: fail(503, "Trips are temporarily unavailable.") };
  return { ok: true as const, profileId, trips: list.trips };
}

export async function tripFolderGet(request: Request, tripId: string): Promise<Response> {
  const v = await viewer(request);
  if (!v.ok) return v.error;
  const trip = v.trips.find((t) => t.id === tripId);
  if (!trip) return fail(404, "Trip not found.");
  const folderId = trip.folderId ?? trip.id;
  const organizer = trip.folderOrganizer ?? false;
  const editions = v.trips.filter((t) => (t.folderId ?? t.id) === folderId).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const reply: TripFolderReply = { ok: true, folder: { id: folderId, name: trip.folderName ?? trip.name, organizer, editions,
    canAdd: organizer && trip.folderId ? canAddList(v.trips, folderId, today()) : [] } };
  return Response.json(reply, { headers });
}

/** POST { tripId } adds an Archive trip to this trip's folder; DELETE { tripId } takes one out. */
export async function tripFolderMove(request: Request, tripId: string, direction: "in" | "out"): Promise<Response> {
  const v = await viewer(request);
  if (!v.ok) return v.error;
  const body = await request.json().catch(() => null) as { tripId?: unknown } | null;
  const other = typeof body?.tripId === "string" && isGolfTripId(body.tripId) ? body.tripId : null;
  const trip = v.trips.find((t) => t.id === tripId);
  if (!other || !trip?.folderId) return fail(404, "You can't change this trip's history.");
  if (direction === "in" && !archiveEditions(v.trips, today()).some((t) => t.id === other)) return fail(404, "You can't change this trip's history.");
  const db = createSupabaseServiceRoleClient();
  const { data, error } = direction === "in"
    ? await db.rpc("move_trip_into_folder", { p_profile: v.profileId, p_trip: other, p_folder: trip.folderId })
    : await db.rpc("move_trip_out_of_folder", { p_profile: v.profileId, p_trip: other });
  if (error) {
    if (notInstalled(error.code)) return fail(503, "Trip History isn't switched on yet.");
    console.error("trip folder move failed:", error.message);
    return fail(500, "Couldn't change the trip's history. Try again.");
  }
  if (data !== true) return fail(404, "You can't change this trip's history.");
  return Response.json({ ok: true }, { headers });
}

/** PATCH { editionName } sets this year's edition name (the trip's organizer). */
export async function tripEditionName(request: Request, tripId: string): Promise<Response> {
  const v = await viewer(request);
  if (!v.ok) return v.error;
  const body = await request.json().catch(() => null) as { editionName?: unknown } | null;
  const name = typeof body?.editionName === "string" ? body.editionName.trim() : "";
  if (name.length < 1 || name.length > 40) return fail(400, "Edition name must be 1 to 40 characters.");
  const { data, error } = await createSupabaseServiceRoleClient().rpc("set_trip_edition_name", { p_profile: v.profileId, p_trip: tripId, p_edition: name });
  if (error) {
    if (notInstalled(error.code)) return fail(503, "Edition names aren't switched on yet.");
    console.error("set_trip_edition_name failed:", error.message);
    return fail(500, "Couldn't save the edition name. Try again.");
  }
  if (data !== true) return fail(403, "Only the organizer can change the edition name.");
  return Response.json({ ok: true }, { headers });
}
