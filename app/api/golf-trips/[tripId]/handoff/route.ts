import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { answerTripHandoff, askTripHandoff, readTripHandoff, withdrawTripHandoff } from "@/lib/platform/tripHandoffServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * Penalty Area hand-off (supabase/trip_handoff.sql, owner 2026-12-24).
 * GET                       the open request, for the organizer who asked or the player asked
 * POST   { memberId, leave } the organizer asks a joined player (their member row) to take over now
 * DELETE                    the organizer withdraws
 * PATCH  { accept }         the player asked answers; accept = they run the trip now
 */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };

async function golfer(params: Params["params"]) {
  const { tripId } = await params;
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return { error: NextResponse.json({ ok: false, error: "Log in first." }, { status: 401 }) };
  if (current.status !== "ok") return { error: NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 }) };
  if (!isGolfTripId(tripId)) return { error: NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 }) };
  return { tripId, profileId: current.profile.profileId };
}

const reply = (result: Awaited<ReturnType<typeof askTripHandoff>>) => result.ok
  ? NextResponse.json({ ok: true, ...result.body })
  : NextResponse.json({ ok: false, error: result.error }, { status: result.status });

export async function GET(_request: Request, { params }: Params) {
  const who = await golfer(params);
  if ("error" in who) return who.error;
  const handoff = await readTripHandoff(who.tripId);
  // Only the two people in it see it.
  const mine = handoff && (handoff.fromProfile === who.profileId || handoff.toProfile === who.profileId) ? handoff : null;
  return NextResponse.json({ ok: true, handoff: mine }, { headers });
}

async function savePOST(request: Request, { params }: Params) {
  const who = await golfer(params);
  if ("error" in who) return who.error;
  const body = await request.json().catch(() => null) as { memberId?: unknown; leave?: unknown } | null;
  if (typeof body?.memberId !== "string" || !isGolfTripId(body.memberId)) return NextResponse.json({ ok: false, error: "Pick a player who has joined the trip." }, { status: 400 });
  return reply(await askTripHandoff(who.profileId, who.tripId, body.memberId, body.leave === true));
}

async function saveDELETE(_request: Request, { params }: Params) {
  const who = await golfer(params);
  if ("error" in who) return who.error;
  return reply(await withdrawTripHandoff(who.profileId, who.tripId));
}

async function savePATCH(request: Request, { params }: Params) {
  const who = await golfer(params);
  if ("error" in who) return who.error;
  const body = await request.json().catch(() => null) as { accept?: unknown } | null;
  if (typeof body?.accept !== "boolean") return NextResponse.json({ ok: false, error: "Accept or decline." }, { status: 400 });
  return reply(await answerTripHandoff(who.profileId, who.tripId, body.accept));
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
export const DELETE = signalsTrip("trip", saveDELETE);
export const PATCH = signalsTrip("trip", savePATCH);
