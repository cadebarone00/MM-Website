import { NextResponse } from "next/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { TRIP_MOD_ASSIGNMENTS, tripModForCode } from "@/lib/platform/tripMods";
import { BOARD_VIDEO_BUCKET, BOARD_VIDEO_LINK_SECONDS, boardVideoForMods, boardVideoReply } from "@/lib/platform/boardVideo";

/**
 * The Play tab board video (project_specs.md "Maroon Masters board video", owner 2026-12-08). Signed in only. If you're an
 * accepted member of a trip with a Mod that has a board video, you get a short-lived link to the private file; anyone
 * else gets `video: null`. Any read failure = `video: null` (the board just stays normal).
 */
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  const profileId = tripProfileId(current);
  if (current.status === "signed-out" || !profileId) return NextResponse.json({ ok: false, code: "signed_out", error: "Log in first." }, { status: 401 });
  const none = () => NextResponse.json({ ok: true, data: { video: null } }, { headers: { "Cache-Control": "no-store" } });
  try {
    const db = createSupabaseServiceRoleClient();
    const codes = Object.keys(TRIP_MOD_ASSIGNMENTS);
    if (!codes.length) return none();
    const { data: trips, error: tripsError } = await db.from("golf_trips").select("id, trip_code").in("trip_code", codes);
    if (tripsError || !trips?.length) return none();
    const rows = trips as { id: string; trip_code: string }[];
    const { data: mine, error: memberError } = await db.from("golf_trip_members").select("golf_trip_id")
      .eq("profile_id", profileId).eq("invitation_status", "accepted").in("golf_trip_id", rows.map((t) => t.id));
    if (memberError || !mine?.length) return none();
    const onTrips = new Set((mine as { golf_trip_id: string }[]).map((m) => m.golf_trip_id));
    const video = boardVideoForMods(rows.filter((t) => onTrips.has(t.id)).map((t) => tripModForCode(t.trip_code)));
    if (!video) return none();
    const { data: signed, error: linkError } = await db.storage.from(BOARD_VIDEO_BUCKET).createSignedUrl(video.path, BOARD_VIDEO_LINK_SECONDS);
    if (linkError) return none();
    return NextResponse.json({ ok: true, data: { video: boardVideoReply(video, signed?.signedUrl ?? null, profileId) } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return none();
  }
}
