import { NextResponse } from "next/server";
import { inviteProfileToGolfTrip } from "@/lib/platform/golfTripsServer";

const ERRORS: Record<string, [string, number]> = {
  "signed-out": ["Log in to invite people.", 401],
  "no-profile": ["Finish setting up your profile first.", 409],
  forbidden: ["Only the organizer can invite.", 403],
  "not-found": ["That trip or golfer wasn't found.", 404],
  "already-member": ["Already on this trip.", 409],
  "already-invited": ["Already invited.", 409],
  self: ["You're already on this trip.", 400],
};

/** Invite → Golf trip on someone's profile (owner 2026-11-30): POST { profileId }. Organizer only; sends them the invite. */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const body = await request.json().catch(() => null) as { profileId?: unknown } | null;
  if (typeof body?.profileId !== "string") return NextResponse.json({ ok: false, error: "Pick someone to invite." }, { status: 400 });
  const { tripId } = await params;
  try {
    const { status } = await inviteProfileToGolfTrip(tripId, body.profileId);
    if (status === "ok") return NextResponse.json({ ok: true }, { status: 201 });
    const [error, code] = ERRORS[status];
    return NextResponse.json({ ok: false, error }, { status: code });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "PGRST202" || code === "42883") return NextResponse.json({ ok: false, error: "Trip invitations aren't switched on yet." }, { status: 503 });
    console.error(error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't send the invite. Try again." }, { status: 500 });
  }
}
