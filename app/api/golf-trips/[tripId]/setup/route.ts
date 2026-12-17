import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { setupForViewer, setupPlan, validSetup } from "@/lib/platform/savedTripSetup";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { teamsAreSaved } from "@/lib/platform/teamsSaved";
import { matchSelectionLockError } from "@/lib/platform/matchSelectionBoxes";
import { stablefordMixError } from "@/lib/platform/countingScores";
import { pushTeamRole, pushTeamsChanged, pushTeamsSet } from "@/lib/notifications/eventPushes";
import { newCaptains, planTeamChange, teamMap, withLockedTeams } from "@/lib/notifications/eventPushPlans";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

async function savePUT(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  // Organizer or co-organizer (owner 2026-12-16: co-organizers run the Golf Schedule too).
  if (!(await canEditTripSetup(tripId, view.viewer))) return NextResponse.json({ error: "Only the organizer or a co-organizer can change trip setup." }, { status: 403 });
  const text = await request.text();
  if (text.length > 300000) return NextResponse.json({ error: "Settings are too large." }, { status: 413 });
  let body;
  try { body = JSON.parse(text); } catch { return NextResponse.json({ error: "Invalid settings." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !validSetup(body.values) || !Number.isInteger(body.revision) || body.revision < 0 || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.writeId ?? "")) return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  // Owner rule 2026-12-16: no Stableford rounds while the trip adds strokes across rounds.
  const mix = stablefordMixError(body.values);
  if (mix) return NextResponse.json({ error: mix }, { status: 400 });
  const snapshot = await loadSavedTripSetup(view.trip);
  // Organizer-only settings a co-organizer's copy may not carry: always kept as saved.
  if (!view.viewer.isOrganizer) for (const key of ["pastTrips", "yardageCorrections"]) {
    const saved = (snapshot.values as Record<string, unknown> | undefined)?.[key];
    if (saved === undefined) delete body.values[key]; else body.values[key] = saved;
  }
  if (!snapshot.available) return NextResponse.json({ error: "Trip setup storage is not installed yet." }, { status: 503 });
  // Started match selections keep their rounds / method / type, and running ones lock the teams (checked against what's saved now).
  const locked = matchSelectionLockError((snapshot.values ?? {}) as Record<string, unknown>, body.values);
  if (locked) return NextResponse.json({ error: locked }, { status: 409 });
  const before = (snapshot.values ?? null) as Record<string, unknown> | null;
  const memberIds = view.trip.members.filter(member => member.invitationStatus === "accepted" && member.profileId).map(member => member.profileId!);
  body.values = withLockedTeams(before, body.values, memberIds);
  try {
    const plan = setupPlan(view.trip, snapshot.basis, body.values);
    const { data, error } = await createSupabaseServiceRoleClient().rpc("save_golf_trip_setup", {
      p_profile: view.viewer.profileId, p_trip: tripId, p_revision: body.revision, p_write: body.writeId, p_settings: body.values,
      p_basis: snapshot.basis, p_arrival: plan.arrival, p_departure: plan.departure, p_capacity: plan.capacity, p_rounds: plan.rounds,
    });
    if (error) return NextResponse.json({ error: ["40001", "42501", "22023"].includes(error.code) ? error.message : "Couldn't save trip settings." }, { status: error.code === "40001" ? 409 : error.code === "42501" ? 403 : 400 });
    notifyTeams(tripId, memberIds, before, body.values, view.viewer.profileId);
    return NextResponse.json({ ok: true, revision: data.revision });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid settings." }, { status: 400 }); }
}

/** Locking the teams: the first time each player hears their team; after an unlock, the trip hears who moved (nothing if
 *  nobody did). "You're the captain" for a new captain of a locked team (owner 2026-12-06). */
function notifyTeams(tripId: string, memberIds: string[], before: Record<string, unknown> | null, after: Record<string, unknown>, actorId: string | null) {
  if (!teamsAreSaved(after)) return;
  if (!teamsAreSaved(before)) {
    const last = before?.lockedTeams as Record<string, number> | undefined;
    if (last && Object.keys(last).length) pushTeamsChanged(tripId, planTeamChange(last, teamMap(after, memberIds)), after, actorId ?? "");
    else pushTeamsSet(tripId, after, memberIds);
  }
  for (const captain of newCaptains(before, after)) pushTeamRole(tripId, captain.profileId, captain.team, "captain", after);
}

export async function GET(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
 const { tripId } = await params; const view = await getGolfTrip(tripId);
 if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
 return NextResponse.json(setupForViewer(await loadSavedTripSetup(view.trip), await canEditTripSetup(tripId, view.viewer)), { headers: { "Cache-Control": "no-store" } });
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const PUT = signalsTrip("trip", savePUT);
