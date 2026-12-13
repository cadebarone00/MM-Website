import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { friendsLive } from "@/lib/platform/liveRoundsServer";
import { friendsDrills } from "@/lib/platform/liveDrillsServer";

/** The Playing tab: my friends in a round right now (spec 2026-12-06 friends live rounds, 6d). */
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see who's playing." }, { status: 401 });
  try {
    // ?day=1 (newer app builds): Final stays the rest of the day + "between rounds" (spec 2026-12-07 live final day status).
    const wholeDay = new URL(request.url).searchParams.get("day") === "1";
    // Friends doing a drill ride along (spec 2026-12-12 live drills); older app builds ignore `drills`.
    const [cards, drills] = await Promise.all([
      friendsLive(current.profile.profileId, new Date(), { wholeDay }),
      friendsDrills(current.profile.profileId, new Date()).catch(() => []),
    ]);
    return NextResponse.json({ ok: true, data: { status: "ok", cards, drills } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: true, data: { status: "ok", cards: [], drills: [] } }, { headers: { "Cache-Control": "no-store" } });
  }
}
