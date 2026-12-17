import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { loadCoCaptains } from "@/lib/platform/golfTripCoCaptainsServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { teamsAreSaved } from "@/lib/platform/teamsSaved";
import { pushTeamRole, pushTeamRoleRemoved } from "@/lib/notifications/eventPushes";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
type Context = { params: Promise<{ tripId: string }> };
export async function GET(_request: Request, { params }: Context) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  const roles = await loadCoCaptains(tripId);
  return roles ? NextResponse.json({ ok: true, roles }) : NextResponse.json({ error: "Co-captains are not available yet." }, { status: 503 });
}
async function savePOST(request: Request, { params }: Context) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  const input = await request.json().catch(() => null);
  if (!input || !Number.isInteger(input.team) || input.team < 0 || input.team > 63 || !(input.profileId === null || typeof input.profileId === "string" && /^[0-9a-f-]{36}$/i.test(input.profileId))) return NextResponse.json({ error: "Invalid selection." }, { status: 400 });
  // Save Teams (owner 2026-12-06): a co-captain can only be chosen once the teams are saved. Removing one always works.
  let values: Record<string, unknown> | null = null;
  if (input.profileId !== null) {
    const setup = await loadSavedTripSetup(view.trip);
    values = setup.values as Record<string, unknown>;
    if (!teamsAreSaved(values)) return NextResponse.json({ error: "Save the teams first (Settings → Teams)." }, { status: 409 });
  }
  // Who had this team's co-captain role before (they hear it if it's removed or given to someone else).
  const before = (await loadCoCaptains(tripId))?.find((r) => r.team === input.team)?.profileId ?? null;
  const { error } = await createSupabaseServiceRoleClient().rpc("set_golf_trip_co_captain", { p_profile: view.viewer.profileId, p_trip: tripId, p_team: input.team, p_target: input.profileId });
  if (error) return NextResponse.json({ error: ["42501", "22023"].includes(error.code ?? "") ? error.message : "Couldn't update co-captain." }, { status: error.code === "42501" ? 403 : 400 });
  if (input.profileId && values) pushTeamRole(tripId, input.profileId, input.team, "co-captain", values); // "You're the co-captain of …"
  if (before && before !== input.profileId) {
    const setup = values ?? (await loadSavedTripSetup(view.trip)).values as Record<string, unknown>;
    pushTeamRoleRemoved(tripId, before, input.team, "co-captain", setup);
  }
  return NextResponse.json({ ok: true });
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
