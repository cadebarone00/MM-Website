import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { myActivity } from "@/lib/profile/myActivityServer";

/** GET: Play → menu → Your Activity, newest first (owner 2026-12-02). Signed-in golfer only; theirs only. */
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", message: "Log in first." }, { status: 401, headers });
  try {
    return NextResponse.json({ ok: true, items: await myActivity(current.profile.profileId) }, { headers });
  } catch (error) {
    console.error("Your Activity failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, message: "Couldn't load your activity." }, { status: 500, headers });
  }
}
