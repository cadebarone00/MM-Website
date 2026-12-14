import { NextResponse } from "next/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";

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
  // Board video removed from the Play page (owner 2026-12-14: Supabase cached egress over the plan). Older builds
  // still ask, so everyone gets no video and nothing downloads.
  return none();
}
