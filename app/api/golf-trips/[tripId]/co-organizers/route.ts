import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { coOrganizerIds } from "@/lib/platform/golfTripCoOrganizersServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { pushCoOrganizer } from "@/lib/notifications/eventPushes";

type Context = { params: Promise<{ tripId: string }> };
export async function GET(_request: Request, { params }: Context) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  const ids = await coOrganizerIds(tripId);
  if (!ids) return NextResponse.json({ error: "Co-organizers are not available yet." }, { status: 503 });
  const eligible = new Set(view.trip.members.filter(m => m.profileId && m.invitationStatus === "accepted").map(m => m.id));
  return NextResponse.json({ ok: true, memberIds: ids.filter(id => eligible.has(id)) });
}
async function savePOST(request: Request, { params }: Context) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  if (!view.viewer.isOrganizer) return NextResponse.json({ error: "Only the organizer can manage co-organizers." }, { status: 403 });
  const input = await request.json().catch(() => null);
  if (!input || typeof input.memberId !== "string" || typeof input.enabled !== "boolean" || !view.trip.members.some(m => m.id === input.memberId && m.role === "member" && m.profileId && m.invitationStatus === "accepted")) return NextResponse.json({ error: "Choose an accepted trip member." }, { status: 400 });
  // One co-organizer per trip (owner 2026-12-06).
  if (input.enabled) {
    const current = await coOrganizerIds(tripId);
    if (!current) return NextResponse.json({ error: "Co-organizers are not available yet." }, { status: 503 });
    if (current.some(id => id !== input.memberId)) return NextResponse.json({ error: "This trip already has a co-organizer. Remove them first." }, { status: 409 });
  }
  const was = (await coOrganizerIds(tripId))?.includes(input.memberId) ?? null;
  const { error } = await createSupabaseServiceRoleClient().rpc("set_golf_trip_co_organizer", { p_profile: view.viewer.profileId, p_trip: tripId, p_member: input.memberId, p_enabled: input.enabled });
  if (error) return NextResponse.json({ error: "Couldn't update co-organizer. Try again." }, { status: 500 });
  // Trip roles (owner 2026-12-17): made co-organizer, or that role removed (only when it actually changed).
  const profileId = view.trip.members.find(m => m.id === input.memberId)?.profileId;
  if (profileId && was !== null && was !== input.enabled) pushCoOrganizer(tripId, profileId, input.enabled);
  return NextResponse.json({ ok: true });
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
