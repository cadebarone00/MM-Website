import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { loadEngagement } from "@/lib/platform/liveRoundEngagementServer";
import { playerCommentSummary, type PlayerCommentSummary } from "@/lib/platform/matchComments";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TRIP = /^[A-Za-z0-9_-]{1,80}$/;
const MAX_PLAYERS = 40;
const headers = { "Cache-Control": "no-store" };

/**
 * The Golf tab match boxes' comments row (project_specs.md "Match boxes — frosted glass look + comments row").
 *   GET ?round=<n>&players=<profile id>,<profile id>,…
 *   → { ok, data: { [profileId]: { on, count, people } } }, each player's round `trip:<tripId>:<n>`
 * Each player goes through loadEngagement, so the same watch rules, blocks and On/Off switches as the player's sheet apply:
 * a player whose comments I may not see comes back { on: false }.
 */
export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see comments." }, { status: 401, headers });
  const viewer = current.profile.profileId;
  const { tripId } = await params;
  const url = new URL(request.url);
  const round = Number(url.searchParams.get("round"));
  const players = [...new Set((url.searchParams.get("players") ?? "").split(",").map((p) => p.trim()).filter(Boolean))];
  if (!TRIP.test(tripId) || !Number.isInteger(round) || round < 1 || round > 99 || !players.length || players.length > MAX_PLAYERS || !players.every((p) => UUID.test(p))) {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400, headers });
  }
  const key = `trip:${tripId}:${round}`;
  const entries = await Promise.all(players.map(async (player): Promise<[string, PlayerCommentSummary | null]> => {
    const result = await loadEngagement(viewer, player, key).catch(() => null);
    // A failed read = unknown (null), so one bad player never hides the rest or switches the match "off".
    return [player, result?.ok ? playerCommentSummary(result.value.on, result.value.comments) : null];
  }));
  return NextResponse.json({ ok: true, data: Object.fromEntries(entries) }, { headers });
}
