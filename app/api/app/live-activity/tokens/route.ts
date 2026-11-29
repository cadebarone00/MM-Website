import { NextResponse } from "next/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { isBundleId, isIslandToken } from "@/lib/notifications/apnsLiveActivity";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/**
 * Live Activity S4 (project_specs.md "Live Activity S4"): the app hands over Apple's push addresses for the round's
 * Live Activity, so the server can update it (and pop it up) with the app closed.
 * POST { kind: "start", token, bundleId } — this phone's pop-up address, for me.
 * POST { kind: "update", token, bundleId, tripId, round } — one running Live Activity's address (a trip I'm on).
 * DELETE { tokens: [...] } — forget them (signing out). The account always comes from the session, never the body.
 */
const headers = { "Cache-Control": "no-store" };
const reply = (status: number, body: object) => NextResponse.json(body, { status, headers });
const MISSING = new Set(["42P01", "PGRST205"]);
const db = () => createSupabaseServiceRoleClient();

async function me(request: Request) {
  return tripProfileId(await getCurrentProfileForRequest(request));
}
const saved = (error: { code?: string } | null) => !error ? reply(200, { ok: true })
  : MISSING.has(error.code ?? "") ? reply(503, { ok: false, code: "not_installed", message: "Live Activity updates aren't set up on the server yet." })
  : reply(500, { ok: false, code: "failed", message: "That didn't save. Try again." });

export async function POST(request: Request) {
  const profileId = await me(request);
  if (!profileId) return reply(401, { ok: false, code: "signed_out", message: "Log in first." });
  const body = await request.json().catch(() => null) as { kind?: unknown; token?: unknown; bundleId?: unknown; tripId?: unknown; round?: unknown } | null;
  if (!isIslandToken(body?.token) || !isBundleId(body?.bundleId) || (body.kind !== "start" && body.kind !== "update")) {
    return reply(400, { ok: false, code: "invalid", message: "That isn't a Live Activity address." });
  }
  const row = { token: body.token, profile_id: profileId, kind: body.kind, bundle_id: body.bundleId, golf_trip_id: null as string | null, round_number: null as number | null, last_seen_at: new Date().toISOString() };
  if (body.kind === "update") {
    const round = body.round;
    if (typeof body.tripId !== "string" || !isGolfTripId(body.tripId) || typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > 62) {
      return reply(400, { ok: false, code: "invalid", message: "That isn't a Live Activity address." });
    }
    const member = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", body.tripId).eq("profile_id", profileId).limit(1);
    if (member.error) return reply(500, { ok: false, code: "failed", message: "That didn't save. Try again." });
    if (!member.data?.length) return reply(404, { ok: false, code: "not_found", message: "Trip not found." });
    row.golf_trip_id = body.tripId;
    row.round_number = round;
  }
  const { error } = await db().from("live_activity_tokens").upsert(row, { onConflict: "token" });
  return saved(error);
}

export async function DELETE(request: Request) {
  const profileId = await me(request);
  if (!profileId) return reply(401, { ok: false, code: "signed_out", message: "Log in first." });
  const body = await request.json().catch(() => null) as { tokens?: unknown } | null;
  const tokens = Array.isArray(body?.tokens) ? body.tokens.filter(isIslandToken).slice(0, 50) : [];
  if (!tokens.length) return reply(400, { ok: false, code: "invalid", message: "That isn't a Live Activity address." });
  const { error } = await db().from("live_activity_tokens").delete().eq("profile_id", profileId).in("token", tokens);
  return saved(error);
}
