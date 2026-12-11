import { NextResponse } from "next/server";
import { loadMyLiveRound } from "@/lib/notifications/myLiveRoundServer";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };

/**
 * GET — the signed-in player's round Live Activity right now (project_specs.md "Live Activity in Swift", S3):
 * `{ ok, data: { activity: { key, activity, nowLocal } | null, prompt: { tripId, round, teeAt } | null } }`. The app asks
 * while it's open: it starts / updates / ends the iPhone's lock screen card + Dynamic Island, and opens the Start round
 * screen when `prompt` is due (spec "Start round").
 */
export async function GET(request: Request) {
  try {
    const result = await loadMyLiveRound(new Date(), request);
    if (result.status === "signed-out") return NextResponse.json({ ok: false, error: "Sign in to see your round." }, { status: 401, headers });
    if (result.status === "failed") return NextResponse.json({ ok: false, error: "Couldn't load your round. Try again." }, { status: 503, headers });
    return NextResponse.json({ ok: true, data: result.now }, { headers });
  } catch (error) {
    console.error("Live Activity round failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't load your round. Try again." }, { status: 503, headers });
  }
}
