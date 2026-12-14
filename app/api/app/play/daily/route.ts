import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { dailyBoard } from "@/lib/platform/dailyBoardServer";

/**
 * Play tab board Daily Leaderboard (project_specs.md "Home board = Daily Leaderboard + Coming Up"): today's rounds by me +
 * my friends, privacy applied, ranked. `?today=YYYY-MM-DD` = the phone's local day (else the server's UTC day).
 */
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see today's rounds." }, { status: 401 });
  const asked = new URL(request.url).searchParams.get("today") ?? "";
  const today = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(`${asked}T00:00:00Z`)) ? asked : new Date().toISOString().slice(0, 10);
  const headers = { "Cache-Control": "private, no-store" };
  try {
    return NextResponse.json({ ok: true, data: await dailyBoard(current.profile.profileId, today) }, { headers });
  } catch {
    return NextResponse.json({ ok: true, data: [] }, { headers });
  }
}
