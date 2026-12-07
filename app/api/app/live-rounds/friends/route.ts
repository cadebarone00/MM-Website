import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { friendsLive } from "@/lib/platform/liveRoundsServer";

/** The Playing tab: my friends in a round right now (spec 2026-12-06 friends live rounds, 6d). */
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see who's playing." }, { status: 401 });
  try {
    // ?day=1 (newer app builds): Final stays the rest of the day + "between rounds" (spec 2026-12-07 live final day status).
    const wholeDay = new URL(request.url).searchParams.get("day") === "1";
    const cards = await friendsLive(current.profile.profileId, new Date(), { wholeDay });
    return NextResponse.json({ ok: true, data: { status: "ok", cards } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: true, data: { status: "ok", cards: [] } }, { headers: { "Cache-Control": "no-store" } });
  }
}
