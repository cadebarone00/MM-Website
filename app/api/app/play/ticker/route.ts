import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { EMPTY_TICKER_FEED } from "@/lib/platform/boardTicker";
import { boardTickerFeed } from "@/lib/platform/boardTickerServer";

/**
 * Play tab video board ticker (project_specs.md "Board ticker"): my newest round + friends' recent rounds, privacy applied.
 * `?today=YYYY-MM-DD` = the phone's local day (else the server's UTC day). The phone picks + shuffles.
 */
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see your rounds." }, { status: 401 });
  const asked = new URL(request.url).searchParams.get("today") ?? "";
  const today = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(`${asked}T00:00:00Z`)) ? asked : new Date().toISOString().slice(0, 10);
  const headers = { "Cache-Control": "private, no-store" };
  try {
    return NextResponse.json({ ok: true, data: await boardTickerFeed(current.profile.profileId, today) }, { headers });
  } catch {
    return NextResponse.json({ ok: true, data: EMPTY_TICKER_FEED }, { headers });
  }
}
