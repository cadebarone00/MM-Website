import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { watchPlayer } from "@/lib/platform/liveRoundsServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * One player's live round (spec 2026-12-06 friends live rounds, 6d). "not-live" covers both "not playing" and "not
 * allowed to watch", so a Private profile's round never leaks to someone who isn't their friend.
 */
export async function GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to follow a round." }, { status: 401 });
  const { profileId } = await params;
  const headers = { "Cache-Control": "no-store" };
  if (!UUID.test(profileId)) return NextResponse.json({ ok: true, data: { status: "not-live" } }, { headers });
  try {
    // ?day=1 (newer app builds): a round finished earlier today still opens (spec 2026-12-07 live final day status).
    const wholeDay = new URL(request.url).searchParams.get("day") === "1";
    return NextResponse.json({ ok: true, data: await watchPlayer(current.profile.profileId, profileId, new Date(), { wholeDay }) }, { headers });
  } catch {
    return NextResponse.json({ ok: true, data: { status: "not-live" } }, { headers });
  }
}
